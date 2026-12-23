import { Injectable } from '@nestjs/common';

/**
 * 随机生成工具类
 */
@Injectable()
export class RandomTool {
  /**
   * 从 multiavatar API 随机获取头像
   * @param randVal 随机值
   */
  randomAvatarFormMultiAvatarAPI(randVal: string) {
    if (!randVal) {
      // 传空的话随机生成一个
      return `https://api.multiavatar.com/${Math.floor(Math.random() * 1000)}.png`;
    }
    return `https://api.multiavatar.com/${randVal}.png`;
  }

  /**
   * 生成指定长度的 UUID（由数字和大写英文字母组成）
   * @param {number} length - 需要生成的字符串长度
   * @returns {string} - 生成的字符串
   */
  generateUUID(length: number) {
    if (length <= 0) {
      return '';
    }
    // 可用字符集合：0-9, A-Z
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';

    for (let i = 0; i < length; i++) {
      // 在 chars 中随机取一个字符并拼接
      const randomIndex = Math.floor(Math.random() * chars.length);
      result += chars[randomIndex];
    }
    return result;
  }
}
