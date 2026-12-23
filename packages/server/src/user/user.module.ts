import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { CaptchaTool } from '../utils/CaptchaTool';
import { SecretTool } from '../utils/SecretTool';
import { RandomTool } from '../utils/RandomTool';
import { AVATAR_STORAGE } from './avatar-storage';
import { AliOssModule } from '../utils/modules/ali-oss.module';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [UserService, CaptchaTool, SecretTool, RandomTool, {
    provide: AVATAR_STORAGE,
    useExisting: AliOssModule,
  }],
})
export class UserModule {}
