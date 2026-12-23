import { Injectable } from '@nestjs/common';
import * as svgCaptcha from 'svg-captcha';

/**
 * 验证码工具
 */
@Injectable()
export class CaptchaTool {
  async captcha() {
    return svgCaptcha.create({
      size: 4, // 验证码长度
      ignoreChars: '0o1i', // 验证码字符中排除 0o1i
      noise: 2, // 干扰线条的数量
      // color: true, // 验证码的字符是否有颜色，默认没有，如果设定了背景，则默认有
      // background: '#f0f0f0', // 验证码图片背景颜色
      // height: 60, // 高度
      // fontSize: 75 // 字体大小
    });
  }
}
