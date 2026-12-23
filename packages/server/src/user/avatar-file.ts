import { BadRequestException } from '@nestjs/common';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function matchesDeclaredType(mimetype: string, buffer: Buffer) {
  if (mimetype === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return buffer.subarray(0, 4).toString() === 'RIFF'
    && buffer.subarray(8, 12).toString() === 'WEBP';
}

export function validateAvatarFile(file?: Express.Multer.File): Buffer {
  if (!file) throw new BadRequestException('请选择头像文件');
  if (file.size > MAX_AVATAR_BYTES) throw new BadRequestException('头像不能超过 2 MB');
  if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
    throw new BadRequestException('头像仅支持 JPG、PNG 或 WebP');
  }
  if (!file.buffer || !matchesDeclaredType(file.mimetype, file.buffer)) {
    throw new BadRequestException('头像文件内容无效');
  }
  return file.buffer;
}

export const avatarFileLimit = { fileSize: MAX_AVATAR_BYTES };
