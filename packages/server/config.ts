import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { RedisOptions } from 'ioredis';
import { JwtModuleOptions } from '@nestjs/jwt';

const env = process.env;

function requiredEnv(name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function requiredPort(name: string): number {
  const value = Number(requiredEnv(name));
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Invalid port in environment variable: ${name}`);
  }
  return value;
}

const MYSQL_HOST = requiredEnv('MYSQL_HOST');
const MYSQL_PORT = requiredPort('MYSQL_PORT');
const MYSQL_USER = requiredEnv('MYSQL_USER');
const MYSQL_PASSWORD = requiredEnv('MYSQL_PASSWORD');
const MYSQL_DATABASE = requiredEnv('MYSQL_DATABASE');
const REDIS_HOST = requiredEnv('REDIS_HOST');
const REDIS_PORT = requiredPort('REDIS_PORT');
const REDIS_PASSWORD = requiredEnv('REDIS_PASSWORD');
const ALI_OSS_REGION = requiredEnv('ALI_OSS_REGION');
const ALI_OSS_ACCESSKEY_ID = requiredEnv('ALI_OSS_ACCESSKEY_ID');
const ALI_OSS_ACCESSKEY_SECRET = requiredEnv('ALI_OSS_ACCESSKEY_SECRET');
const ALI_OSS_BUCKET = requiredEnv('ALI_OSS_BUCKET');
const ALI_OSS_DOMAIN = requiredEnv('ALI_OSS_DOMAIN');
const JWT_SECRET = requiredEnv('JWT_SECRET');
export const SERVER_PORT = requiredPort('SERVER_PORT');

// typeORM 连接数据库配置
export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'mysql',
  host: MYSQL_HOST,
  port: MYSQL_PORT,
  username: MYSQL_USER,
  password: MYSQL_PASSWORD,
  database: MYSQL_DATABASE,
  entities: ['dist/**/*.entity{.ts,.js}'], // 一个或多个实体类或路径。TypeORM 使用这些实体来创建数据库表。
  autoLoadEntities: true, // 开发环境使用， 项目启动时自动加载模块中的实体。
  synchronize: false, // 项目启动时自动去同步数据库的表和字段（根据项目中的实体类配置去更改数据库）
  retryDelay: 500, // 重试连接数据库间隔s
  retryAttempts: 10, // 允许重连次数
  extra: {
    connectionLimit: 10, // 最大连接数
    waitForConnections: true, // 等待空闲连接
    queueLimit: 0, // 连接池队列最大长度
    connectTimeout: 10000, // 连接超时时间，单位为毫秒
    timezone: 'Z', // 时区设置（可选）
    idleTimeout: 60000, // 连接池空闲超时，单位为毫秒
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    maxIdle: 10,
  },
};

// redis 配置
export const redisConfig: RedisOptions = {
  port: REDIS_PORT,
  host: REDIS_HOST,
  password: REDIS_PASSWORD,
};

// 阿里云OSS配置
export const aliOssConfig = {
  region: ALI_OSS_REGION,
  accessKeyId: ALI_OSS_ACCESSKEY_ID,
  accessKeySecret: ALI_OSS_ACCESSKEY_SECRET,
  bucket: ALI_OSS_BUCKET,
};
export const aliOssDomain = ALI_OSS_DOMAIN;

// jwt token配置
export const jwtConfig: JwtModuleOptions = {
  secret: JWT_SECRET,
  signOptions: { expiresIn: '7d' },
  global: true,
};
