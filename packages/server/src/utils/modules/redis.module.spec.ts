import Redis from 'ioredis';
import { RedisModule } from './redis.module';

describe('RedisModule.consumeIfMatches', () => {
  it('uses one Lua operation to compare and consume the captcha', async () => {
    const evalMock = jest.fn().mockResolvedValue(1);
    const module = Object.create(RedisModule.prototype) as RedisModule;
    Object.defineProperty(module, 'redis', {
      value: { eval: evalMock } as unknown as Redis,
    });

    await expect(module.consumeIfMatches('captcha:key', ' abCD ')).resolves.toBe(1);

    const [script, keyCount, key, submittedValue] = evalMock.mock.calls[0];
    expect(keyCount).toBe(1);
    expect(key).toBe('captcha:key');
    expect(submittedValue).toBe(' abCD ');
    expect(script).toContain("redis.call('GET', KEYS[1])");
    expect(script).toContain("redis.call('DEL', KEYS[1])");
  });
});

describe('RedisModule.set', () => {
  it('returns the underlying Redis write promise', () => {
    const writePromise = Promise.resolve('OK');
    const setMock = jest.fn().mockReturnValue(writePromise);
    const module = Object.create(RedisModule.prototype) as RedisModule;
    Object.defineProperty(module, 'redis', {
      value: { set: setMock } as unknown as Redis,
    });

    expect(module.set('captcha:key', 'ABCD', 60)).toBe(writePromise);
    expect(setMock).toHaveBeenCalledWith('captcha:key', 'ABCD', 'EX', 60);
  });
});
