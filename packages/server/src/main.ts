import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ResponseIntercept } from './common/ResponseIntercept';
import { AbnormalFilter } from './common/AbnormalFilter';
import { ValidationPipe } from '@nestjs/common';
import { SERVER_PORT } from '../config';
import { enableResponseCompression } from './responseCompression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  enableResponseCompression(app);
  // 配置跨域
  app.enableCors();
  // 全局注册拦截器
  app.useGlobalInterceptors(new ResponseIntercept());
  // 全局注册异常过滤器
  app.useGlobalFilters(new AbnormalFilter());
  // 全局注册管道
  app.useGlobalPipes(new ValidationPipe());
  // 全局路由前缀
  app.setGlobalPrefix('api');
  await app.listen(SERVER_PORT);
}
bootstrap();
