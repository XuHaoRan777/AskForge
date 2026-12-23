import type { Express } from 'express';

export const AVATAR_STORAGE = Symbol('AVATAR_STORAGE');

export interface AvatarStorage {
  uploadAvatar(file: Express.Multer.File): Promise<string>;
  deleteAvatar(url: string): Promise<void>;
}
