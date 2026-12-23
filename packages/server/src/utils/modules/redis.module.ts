import type { DynamicModule, Provider } from '@nestjs/common';
import { Module } from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';

@Module({})
export class RedisModule {
  // 定义一个私有的 Redis 实例
  private redis: Redis;

  // 接收 Redis 连接配置类型，并创建一个 Redis 实例
  constructor(options: RedisOptions) {
    this.redis = new Redis(options);
  }

  // 定义一个静态方法，用于创建包含 Redis 模块提供者的动态模块
  static forRoot(options: RedisOptions): DynamicModule {
    // 创建一个提供者数组，其中包含一个 RedisModule 实例
    const providers: Provider[] = [
      {
        provide: RedisModule,
        useValue: new RedisModule(options),
      },
    ];

    return {
      providers,
      global: true, // 将模块设置为全局可用
      exports: providers, // 导出提供者，使其可在其他模块中使用
      module: RedisModule, // 指定模块类
    };
  }

  /**
   * 设置 Redis 键值对，可选参数 time 为过期时间，单位为秒
   * @param key 键
   * @param value 值
   * @param time 过期时间（秒）
   */
  set(key: string, value: string, time?: number) {
    return time
      ? this.redis.set(key, value, 'EX', time)
      : this.redis.set(key, value);
  }

  /**
   * 删除 Redis 中指定键
   * @param key 键
   */
  del(key: string) {
    this.redis.del(key);
  }

  /**
   * 异步方法从 Redis 中获取指定键的值
   * @param key 键
   * @returns {Promise<string | null>}
   */
  async get(key: string) {
    const value = await this.redis.get(key);
    return value ? value.toString() : null;
  }

  /**
   * 仅当存储值与提交值相同时，原子校验并删除键。
   * 返回 1 表示匹配并删除，0 表示键不存在，-1 表示值不匹配。
   */
  async consumeIfMatches(key: string, expectedValue: string): Promise<number> {
    const result = await this.redis.eval(
      `local value = redis.call('GET', KEYS[1])
       if not value then return 0 end
       if string.lower(value) ~= string.lower(ARGV[1]) then return -1 end
       redis.call('DEL', KEYS[1])
       return 1`,
      1,
      key,
      expectedValue,
    );
    return Number(result);
  }

  /**
   * 异步方法检查 Redis 中是否存在指定键
   * @param key 键
   * @returns {Promise<number>} 1 存在，0 不存在
   */
  async exists(key: string) {
    const result = await this.redis.exists(key);
    return result;
  }

  /**
   * 异步方法获取 Redis 中指定键的剩余过期时间（秒）
   * 未设置过期时间的键返回 -1，不存在返回 -2
   * @param key 键
   * @returns {Promise<number>} 剩余过期时间（秒）
   */
  async ttl(key: string) {
    const result = await this.redis.ttl(key);
    return result;
  }
}
