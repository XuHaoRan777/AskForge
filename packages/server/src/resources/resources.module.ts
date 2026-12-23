import { Module } from '@nestjs/common';
import { ResourcesService } from './resources.service';
import { ResourcesController } from './resources.controller';
import { MulterModule } from '@nestjs/platform-express';
import { AliOssModule } from '../utils/modules/ali-oss.module';
import { aliOssConfig } from '../../config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Resource } from './entities/resource.entity';

@Module({
  imports: [
    MulterModule.register({ dest: '__temps__' }),
    AliOssModule.forRoot(aliOssConfig),
    TypeOrmModule.forFeature([Resource]),
  ],
  controllers: [ResourcesController],
  providers: [ResourcesService],
})
export class ResourcesModule {}
