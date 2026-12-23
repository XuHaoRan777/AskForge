import { BadRequestException, Injectable } from '@nestjs/common';
import { UploadType } from '@lowcode/share';
import { AliOssModule } from '../utils/modules/ali-oss.module';
import { Resource } from './entities/resource.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class ResourcesService {
  constructor(
    private readonly aliOss: AliOssModule,
    @InjectRepository(Resource)
    private readonly resourceRepository: Repository<Resource>,
  ) {}

  /**
   * 上传资源
   * @param file 文件
   * @param id 用户id
   * @param type 资源类型
   */
  async uploadSingle(file: Express.Multer.File, id: any, type: UploadType) {
    let url = '';
    try {
      url = await this.aliOss.upLoadToAliOss(file);
    } catch (error) {
      return error;
    }
    await this.resourceRepository.save({
      url,
      account_id: id,
      type,
      name: Buffer.from(file.originalname, 'latin1').toString('utf8'), // 解决中⽂名乱码问题
      // name: file.originalname,
    });

    return { msg: '上传成功' };
  }

  /**
   * 删除单个资源
   * @param resourceId 资源id
   * @param userId 用户id
   */
  async deleteSingle(resourceId: number, userId: number) {
    try {
      // 获取数数据库资源记录
      const resource = await this.resourceRepository.findOneBy({
        id: resourceId,
        account_id: userId,
      });
      if (!resource) {
        throw new BadRequestException('资源不存在');
      }

      // 调用阿里云oss删除api
      await this.aliOss.deleteFromAliOss(resource.url);

      // 删除数据库资源记录
      await this.resourceRepository.delete(resourceId);

      return { msg: '删除成功' };
    } catch (error) {
      throw new BadRequestException('删除失败');
    }
  }

  /**
   * 后去用户资源信息
   * @param userId 用户id
   * @param type 资源类型
   */
  async findUserResources(userId: number, type: UploadType) {
    return this.resourceRepository.findBy({
      account_id: userId,
      type,
    });
  }
}
