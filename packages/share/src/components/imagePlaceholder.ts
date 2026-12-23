// 随共享包内嵌，管理端与发布端均无需请求外部图片服务。
function createImagePlaceholder(width: number, height: number): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="${width}" height="${height}" fill="#f1f5f9"/>
<g transform="translate(${width / 2 - 24} 58)" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round">
<rect width="48" height="40" rx="4"/>
<circle cx="34" cy="12" r="4"/>
<path d="m2 33 13-14 13 14 7-8 11 13"/>
</g>
<text x="${width / 2}" y="132" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#64748b">${width} × ${height}</text>
</svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_IMAGE_PLACEHOLDER = createImagePlaceholder(380, 200);
export const DEFAULT_CARD_PLACEHOLDER = createImagePlaceholder(600, 200);

// 兼容已保存的旧默认图地址，无需修改草稿或已发布数据。
export function resolveImagePlaceholder(url: string): string {
    switch (url) {
        case "https://sdfsdf.dev/380x200.png":
            return DEFAULT_IMAGE_PLACEHOLDER;
        case "https://sdfsdf.dev/600x200.png":
            return DEFAULT_CARD_PLACEHOLDER;
        default:
            return url;
    }
}
