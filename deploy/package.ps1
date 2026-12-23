# 构建 lowcode 三端 Docker 镜像并导出到 deploy/。
# 在仓库根目录执行：
#   .\deploy\package.ps1   # 三个都打
#   .\deploy\package.ps1 api      # 只打 lowcode-api
#   .\deploy\package.ps1 web release     # 只打管理端和发布端
#   .\deploy\package.ps1 api -SkipBuild  # 只导出本机已有镜像
# web / release 构建时从 deploy\.env 读取 VITE_LOWCODE_PREVIEW_URL、NEXT_PUBLIC_API_BASE_SERVICE_URL；其余键只在服务器运行时使用。

param(
    [Parameter(Position = 0)]
    [ValidateSet("api", "web", "release")]
    [string[]]$Targets = @("api", "web", "release"),
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
Set-Location $RootDir

$Dockerfiles = @{
    api = "packages/server/Dockerfile"
    web = "packages/client/Dockerfile"
    release = "packages/release/Dockerfile"
}

$Images = @{
    api = "lowcode-api"
    web = "lowcode-web"
    release = "lowcode-release"
}

# 只有这些构建时键会从 deploy\.env 传进镜像，其余键（含凭据）不参与构建。
$BuildArgKeys = @{
    web = @("VITE_LOWCODE_PREVIEW_URL")
    release = @("NEXT_PUBLIC_API_BASE_SERVICE_URL")
}

$MirrorNodeImage = "docker.m.daocloud.io/library/node:24.19.0-bookworm-slim"
$MirrorNginxImage = "docker.m.daocloud.io/library/nginx:1.29-alpine"
$UseMirror = $false

# 只读取指定键，不输出其他键的值。
function Read-EnvValue([string]$Key) {
    $envPath = Join-Path $ScriptDir ".env"
    if (-not (Test-Path -LiteralPath $envPath)) {
        throw "deploy\.env 不存在。先复制 deploy\.env.example 为 deploy\.env 并填写 $Key。"
    }
    foreach ($line in [System.IO.File]::ReadAllLines($envPath)) {
        if ($line -match "^\s*$Key\s*=(.*)$") {
            $value = $Matches[1].Trim()
            if ($value) { return $value }
        }
    }
    throw "deploy\.env 中 $Key 为空。该值在打包时写入镜像，必须先填写。"
}

function Test-LocalImage([string]$Name) {
    $imageId = docker image inspect "$Name`:latest" --format "{{.Id}}" 2>$null
    return -not [string]::IsNullOrWhiteSpace(($imageId -join ""))
}

# 新包完整生成后才替换旧包。
function Publish-Artifact([string]$TemporaryPath, [string]$DestinationPath) {
    if (Test-Path -LiteralPath $DestinationPath) {
        $backupPath = "$DestinationPath.$([guid]::NewGuid().ToString('N')).bak"
        try {
            [System.IO.File]::Replace($TemporaryPath, $DestinationPath, $backupPath)
        }
        finally {
            if (Test-Path -LiteralPath $backupPath) {
                Remove-Item -LiteralPath $backupPath -Force
            }
        }
    }
    else {
        [System.IO.File]::Move($TemporaryPath, $DestinationPath)
    }
}

function Invoke-DockerBuild([string]$Target, [string]$NodeImage, [string]$NginxImage) {
    $imageName = $Images[$Target]
    $buildArgs = @(
        "build",
        "--progress=plain",
        "-f", $Dockerfiles[$Target],
        "-t", "$imageName`:latest"
    )

    if ($NodeImage) {
        $buildArgs += @("--build-arg", "NODE_IMAGE=$NodeImage")
    }
    if ($Target -eq "web" -and $NginxImage) {
        $buildArgs += @("--build-arg", "NGINX_IMAGE=$NginxImage")
    }
    if ($env:LOWCODE_NPM_REGISTRY) {
        $buildArgs += @("--build-arg", "NPM_REGISTRY=$($env:LOWCODE_NPM_REGISTRY)")
    }
    foreach ($key in $BuildArgKeys[$Target]) {
        $buildArgs += @("--build-arg", "$key=$(Read-EnvValue $key)")
    }

    $buildArgs += $RootDir
    Write-Host "Building $imageName Docker image (Node: $(if ($NodeImage) { $NodeImage } else { 'Docker Hub' }))..." -ForegroundColor Yellow

    # Docker/BuildKit 输出 UTF-8；Windows PowerShell 5.1 默认按控制台代码页解码，会把中文搞乱。
    $previousPreference = $ErrorActionPreference
    $previousOutputEncoding = $OutputEncoding
    $previousConsoleEncoding = [Console]::OutputEncoding
    $utf8Encoding = New-Object System.Text.UTF8Encoding($false)
    $buildOutput = @()
    try {
        $ErrorActionPreference = "Continue"
        $OutputEncoding = $utf8Encoding
        [Console]::OutputEncoding = $utf8Encoding
        & docker @buildArgs 2>&1 | ForEach-Object {
            $line = if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { [string]$_ }
            if (-not [string]::IsNullOrWhiteSpace($line)) { $line }
        } | Tee-Object -Variable buildOutput | Out-Host
        $exitCode = $LASTEXITCODE
    }
    finally {
        $OutputEncoding = $previousOutputEncoding
        [Console]::OutputEncoding = $previousConsoleEncoding
        $ErrorActionPreference = $previousPreference
    }

    return [pscustomobject]@{
        ExitCode = $exitCode
        Output = ($buildOutput -join "`n")
    }
}

function Build-Image([string]$Target) {
    $nodeImage = $env:LOWCODE_NODE_IMAGE
    $nginxImage = $env:LOWCODE_NGINX_IMAGE
    if ($script:UseMirror) {
        if (-not $nodeImage) { $nodeImage = $MirrorNodeImage }
        if (-not $nginxImage) { $nginxImage = $MirrorNginxImage }
    }

    $result = Invoke-DockerBuild $Target $nodeImage $nginxImage
    if ($result.ExitCode -eq 0) { return }

    $hubMetadataFailure =
        $result.Output -match '(?i)(failed to resolve source metadata|failed to authorize|failed to fetch anonymous token|load metadata for docker\.io)' -and
        $result.Output -match '(?i)(docker\.io|registry-1\.docker\.io|auth\.docker\.io)'
    $retryNodeImage = if ($env:LOWCODE_NODE_IMAGE) { $env:LOWCODE_NODE_IMAGE } else { $MirrorNodeImage }
    $retryNginxImage = if ($env:LOWCODE_NGINX_IMAGE) { $env:LOWCODE_NGINX_IMAGE } else { $MirrorNginxImage }
    $canSwitchSource = $nodeImage -ne $retryNodeImage -or
        ($Target -eq "web" -and $nginxImage -ne $retryNginxImage)

    if ($hubMetadataFailure -and $canSwitchSource) {
        Write-Warning "Docker Hub metadata request failed. Retrying with the configured mirror images."
        $retry = Invoke-DockerBuild $Target $retryNodeImage $retryNginxImage
        if ($retry.ExitCode -eq 0) {
            $script:UseMirror = $true
            return
        }
    }

    throw "Docker image build failed for $Target. Existing package was kept. See the Docker error above."
}

function Export-Image([string]$Target) {
    $imageName = $Images[$Target]
    $archivePath = Join-Path $ScriptDir "$imageName.tar"
    $temporaryPath = Join-Path $ScriptDir ("{0}.{1}.tmp.tar" -f $imageName, [guid]::NewGuid().ToString("N"))

    if (-not (Test-LocalImage $imageName)) {
        throw "Local image $imageName`:latest does not exist. Run the script without -SkipBuild."
    }

    Write-Host "Exporting $imageName to $archivePath..." -ForegroundColor Yellow
    try {
        & docker save -o $temporaryPath "$imageName`:latest"
        if ($LASTEXITCODE -ne 0) {
            throw "Docker image export failed for $Target."
        }
        Publish-Artifact $temporaryPath $archivePath
    }
    finally {
        if (Test-Path -LiteralPath $temporaryPath) {
            Remove-Item -LiteralPath $temporaryPath -Force
        }
    }

    return $archivePath
}

Write-Host "========== lowcode Docker build ==========" -ForegroundColor Cyan
Write-Host "Targets: $($Targets -join ', ')" -ForegroundColor Cyan

$artifacts = @()
foreach ($target in $Targets) {
    if (-not $SkipBuild) {
        Build-Image $target
    }

    $artifacts += Export-Image $target
}

Write-Host "`nBuild complete. Packages:" -ForegroundColor Green
foreach ($artifact in $artifacts) {
    $size = [math]::Round((Get-Item -LiteralPath $artifact).Length / 1MB, 1)
    Write-Host "  $artifact ($size MB)"
}
