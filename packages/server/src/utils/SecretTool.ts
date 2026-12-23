import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SecretTool {
  /**
   * 加密
   * @param data
   * @returns
   */
  getSecret(data: string): string {
    // 创建一个 md5 哈希对象，更新哈希对象的内容为指定的数据，返回哈希对象的十六进制编码
    return createHash('md5').update(data).digest('hex');
  }
}
