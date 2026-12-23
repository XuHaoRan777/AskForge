import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig, redisConfig, jwtConfig } from '../config';
import { UserModule } from './user/user.module';
import { RedisModule } from './utils/modules/redis.module';
import { JwtModule } from '@nestjs/jwt';
import { User } from './user/entities/user.entity';
import { LowCodeModule } from './low-code/low-code.module';
import { JwtStrategy } from './utils/JwtStrategyTool';
import { ResourcesModule } from './resources/resources.module';

@Module({
  // 导入 TypeOrm配置
  imports: [
    TypeOrmModule.forRoot(typeOrmConfig),
    UserModule,
    RedisModule.forRoot(redisConfig),
    JwtModule.register(jwtConfig),
    { ...TypeOrmModule.forFeature([User]), global: true },
    LowCodeModule,
    ResourcesModule,
  ],
  controllers: [],
  providers: [JwtStrategy],
})
export class AppModule {}
