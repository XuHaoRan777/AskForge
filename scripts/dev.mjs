import { spawn } from 'node:child_process';

const targets = { server: 'start:dev', client: 'dev', release: 'dev' };
const [target, ...args] = process.argv.slice(2);

if (!Object.hasOwn(targets, target ?? '') || args.length > 0) {
    console.error('用法：pnpm dev <server|client|release>');
    process.exit(1);
}

const pnpmPath = process.env.npm_execpath;
const pnpmArgs = ['--filter', `@lowcode/${target}`, 'run', targets[target]];
const isNodeScript = /\.(?:c?js|mjs)$/i.test(pnpmPath);
const child = spawn(isNodeScript ? process.execPath : pnpmPath, isNodeScript ? [pnpmPath, ...pnpmArgs] : pnpmArgs, {
    stdio: 'inherit',
});
child.on('error', error => {
    console.error(`启动 ${target} 失败：${error.message}`);
    process.exitCode = 1;
});
child.on('exit', code => { process.exitCode = code ?? 1; });
