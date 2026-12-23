import {
  Module,
  Global,
  DynamicModule,
  Provider,
  BadRequestException,
} from '@nestjs/common';
import { aliOssConfig, aliOssDomain } from '../../../config';
import { resolve } from 'node:path';
import { unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import AliOss = require('ali-oss');
import type { Options as AliOssOptions } from 'ali-oss';

// 处理OSS取出的域名不是自定义域名的问题
const regex = new RegExp(
  `http[s]?:\/\/(?:${aliOssConfig.bucket})\.(?:${aliOssConfig.region})(?:\.aliyuncs\.com)`,
);

@Global()
@Module({})
export class AliOssModule {
  // 定义一个私有的阿里云 OSS 实例
  private aliOss: AliOss;

  // 接收 ali-oss 链接配置类型，并创建一个 ali-oss实例
  constructor(options: AliOssOptions) {
    this.aliOss = new AliOss(options);
  }

  // 创建包含 AliOss 模块提供者的动态模块
  static forRoot(options: AliOssOptions): DynamicModule {
    // 创建一个提供者数组，其中包含一个 AliOssModule 实例
    const providers: Provider[] = [
      {
        provide: AliOssModule,
        useValue: new AliOssModule(options),
      },
    ];
    return {
      providers,
      global: true,
      exports: providers,
      module: AliOssModule,
    };
  }

  // 上传资源，接收中间件Multer处理的上传文件对象参数
  async upLoadToAliOss(file: Express.Multer.File) {
    // 使⽤Buffer将⽂件名从latin1编码转换为utf8编码，为了确保⽂件名是正确的Unicode格式
    const name = Buffer.from(file.originalname, 'latin1').toString('utf8');
    // const name = file.originalname;

    // 生成上传到阿里云 oss 的文件路径，原文件名 + 时间戳 + 源文件拓展名
    const toUploadPath = `/upload_files/${name.split('.').shift()}-${Date.now()}.${name.split('.').pop()}`;
    // 生成本地临时文件路径
    const localPath = file.path || resolve(`./__temps__/${file.filename}`);

    // 调用阿里云oss的上传api将本地临时文件上传到阿里云oss
    const { url, res } = await this.aliOss
      .put(toUploadPath, localPath)
      .finally(() => {
        // 不管是否成功都删除掉本地临时文件
        unlinkSync(localPath);
      });

    // 响应状态为200且URL存在，如果条件满足，则使用正则表达式替换URL中的某些部分，并返回最终的URL
    if (res.status === 200 && url) {
      return url.replace(regex, aliOssDomain);
    }

    throw new BadRequestException('上传失败，请重试');
  }

  // 删除资源，接收资源URL参数
  async deleteFromAliOss(url: string) {
    // 调用阿里云oss删除api，拿到前端的url，处理成名字 + 后缀
    const deCodeUrl = decodeURI(url.replace(aliOssDomain, ''));
    // const deCodeUrl = url.replace(aliOssDomain, '');

    const { res } = await this.aliOss.delete(deCodeUrl);
    // 需注意，不管是否删除成功，阿里云oss都会返回204状态码，需在开发时校验删除是否成功
    if (res.status === 204) {
      return;
    }

    throw new BadRequestException('删除失败，请重试');
  }

  async uploadAvatar(file: Express.Multer.File) {
    const extension = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `avatar/${randomUUID()}.${extension}`;
    if (!file.buffer) throw new BadRequestException('头像文件内容无效');
    const { url, res } = await this.aliOss.put(objectPath, file.buffer);
    if (res.status !== 200 || !url) {
      throw new BadRequestException('头像上传失败，请重试');
    }
    return url.replace(regex, aliOssDomain);
  }

  async deleteAvatar(url: string) {
    return this.deleteFromAliOss(url);
  }
}
