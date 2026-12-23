import { BadRequestException } from '@nestjs/common';
import { QueryFailedError, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { CaptchaTool } from '../utils/CaptchaTool';
import { RandomTool } from '../utils/RandomTool';
import { SecretTool } from '../utils/SecretTool';
import { RedisModule } from '../utils/modules/redis.module';
import { User } from './entities/user.entity';
import { UserService } from './user.service';

describe('UserService authentication conflict handling', () => {
  const secretTool = new SecretTool();
  const captchaToolMock = { captcha: jest.fn() };
  const captchaTool = captchaToolMock as unknown as CaptchaTool;
  const randomTool = {
    randomAvatarFormMultiAvatarAPI: jest.fn().mockReturnValue('avatar'),
  } as unknown as RandomTool;
  const jwtService = { sign: jest.fn().mockReturnValue('token') } as unknown as JwtService;

  let redis: { set: jest.Mock; consumeIfMatches: jest.Mock };
  let userRepository: {
    findOne: jest.Mock;
    find: jest.Mock;
    save: jest.Mock;
  };
  let service: UserService;

  beforeEach(() => {
    redis = { set: jest.fn().mockResolvedValue(1), consumeIfMatches: jest.fn() };
    userRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
    };
    service = new UserService(
      captchaTool,
      randomTool,
      secretTool,
      redis as unknown as RedisModule,
      jwtService,
      {} as any,
      userRepository as unknown as Repository<User>,
    );
    jest.clearAllMocks();
  });

  it('returns a captcha only after Redis stores its answer', async () => {
    captchaToolMock.captcha.mockResolvedValue({ text: 'ABCD', data: '<svg />' });
    let finishRedisWrite!: () => void;
    const redisClient = {
      set: jest.fn().mockImplementation(
      () => new Promise<void>((resolve) => (finishRedisWrite = resolve)),
      ),
    };
    const redisModule = Object.create(RedisModule.prototype) as RedisModule;
    Object.defineProperty(redisModule, 'redis', { value: redisClient });
    const captchaService = new UserService(
      captchaTool,
      randomTool,
      secretTool,
      redisModule,
      jwtService,
      {} as any,
      userRepository as unknown as Repository<User>,
    );

    const response = captchaService.getCaptcha('client');
    await Promise.resolve();
    expect(redisClient.set).toHaveBeenCalledWith(
      'register:captcha:client',
      'ABCD',
      'EX',
      60,
    );

    let responseResolved = false;
    void response.then(() => {
      responseResolved = true;
    });
    await Promise.resolve();
    expect(responseResolved).toBe(false);

    finishRedisWrite();
    await expect(response).resolves.toEqual({ data: '<svg />' });
  });

  it('rejects a new username that collides with an existing legacy phone', async () => {
    userRepository.findOne.mockResolvedValue({ id: 7 } as User);

    await expect(
      service.register('13800000000', 'password', 'password', 'ABCD', 'client'),
    ).rejects.toThrow('该用户名已被占用');

    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: [{ username: '13800000000' }, { phone: '13800000000' }],
    });
    expect(redis.consumeIfMatches).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('authenticates the matching account when username and legacy phone collide', async () => {
    const usernameAccount = {
      id: 1,
      password: secretTool.getSecret('username-password'),
    } as User;
    const phoneAccount = {
      id: 2,
      password: secretTool.getSecret('phone-password'),
    } as User;
    userRepository.findOne
      .mockResolvedValueOnce(usernameAccount);
    userRepository.find.mockResolvedValue([phoneAccount]);

    await expect(
      service.passwordLogin('shared-identifier', 'phone-password'),
    ).resolves.toEqual({ data: 'token', msg: '登录成功' });
    expect(jwtService.sign).toHaveBeenCalledWith({ id: 2 });
  });

  it('rejects an identifier when the same password matches two accounts', async () => {
    const sharedPassword = secretTool.getSecret('same-password');
    userRepository.findOne.mockResolvedValue(null);
    userRepository.find.mockResolvedValue([
      { id: 1, password: sharedPassword } as User,
      { id: 2, password: sharedPassword } as User,
    ]);

    await expect(
      service.passwordLogin('shared-identifier', 'same-password'),
    ).rejects.toThrow('登录标识对应多个账号');
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('checks every legacy account sharing the same phone before issuing a token', async () => {
    const matchingAccount = {
      id: 2,
      password: secretTool.getSecret('phone-password'),
    } as User;
    userRepository.findOne.mockResolvedValue(null);
    userRepository.find.mockResolvedValue([
      { id: 1, password: secretTool.getSecret('other-password') } as User,
      matchingAccount,
    ]);

    await expect(
      service.passwordLogin('13800000000', 'phone-password'),
    ).resolves.toEqual({ data: 'token', msg: '登录成功' });
    expect(userRepository.find).toHaveBeenCalledWith({
      where: { phone: '13800000000' },
    });
    expect(jwtService.sign).toHaveBeenCalledWith({ id: 2 });
  });

  it('maps a database username uniqueness conflict to a registration error', async () => {
    userRepository.findOne.mockResolvedValue(null);
    redis.consumeIfMatches.mockResolvedValue(1);
    const driverError = Object.assign(new Error('Duplicate entry for username'), {
      code: 'ER_DUP_ENTRY',
      sqlMessage: "Duplicate entry for key 'UQ_user_username'",
    });
    userRepository.save.mockRejectedValue(
      new QueryFailedError('INSERT INTO user', [], driverError),
    );

    await expect(
      service.register('new-user', 'password', 'password', 'ABCD', 'client'),
    ).rejects.toThrow('该用户名已注册');
  });
});

describe('UserService profile projection', () => {
  it('returns only username and avatar for the JWT subject', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue({ username: 'alice', head_img: 'https://avatar' }),
    } as any;
    const service = new UserService(
      {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, repository,
    );

    await expect(service.getProfile(7)).resolves.toEqual({
      data: { username: 'alice', head_img: 'https://avatar' },
    });
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { id: 7 },
      select: ['username', 'head_img'],
    });
  });

  it('rejects a missing JWT subject record', async () => {
    const repository = { findOne: jest.fn().mockResolvedValue(null) } as any;
    const service = new UserService(
      {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, repository,
    );

    await expect(service.getProfile(999)).rejects.toThrow('用户不存在');
  });
});

describe('UserService avatar upload', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const jpeg = Buffer.from('/9j/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCfADKS/9k=', 'base64');
  const webp = Buffer.from('UklGRjwAAABXRUJQVlA4IDAAAAAQAgCdASoCAAIAAoBCJaACdLoB+AH4AAPIAP7hR3/6nBg58/KI/9uzTGP39yYAAAA=', 'base64');
  const makeFile = (mimetype = 'image/png', buffer = png) => ({
    buffer,
    mimetype,
    size: buffer.length,
  } as Express.Multer.File);

  it.each([
    ['image/png', png],
    ['image/jpeg', jpeg],
    ['image/webp', webp],
  ])('accepts %s content and updates only the JWT user', async (mimetype, bytes) => {
    const storage = { uploadAvatar: jest.fn().mockResolvedValue('https://oss/avatar/id.webp'), deleteAvatar: jest.fn() };
    const repository = {
      findOne: jest.fn().mockResolvedValue({ id: 7 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);

    await expect(service.updateAvatar(7, makeFile(mimetype, bytes))).resolves.toEqual({
      data: { head_img: 'https://oss/avatar/id.webp' }, msg: '头像保存成功',
    });
    expect(repository.update).toHaveBeenCalledWith({ id: 7 }, { head_img: 'https://oss/avatar/id.webp' });
    expect(storage.uploadAvatar).toHaveBeenCalled();
  });

  it('rejects unsupported, oversized, and missing files before OSS', async () => {
    const storage = { uploadAvatar: jest.fn(), deleteAvatar: jest.fn() };
    const repository = { findOne: jest.fn(), update: jest.fn() };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);
    await expect(service.updateAvatar(7)).rejects.toThrow('请选择头像文件');
    await expect(service.updateAvatar(7, makeFile('image/gif'))).rejects.toThrow('仅支持');
    const oversized = Buffer.alloc(2 * 1024 * 1024 + 1);
    png.copy(oversized);
    await expect(service.updateAvatar(7, makeFile('image/png', oversized))).rejects.toThrow('2 MB');
    expect(storage.uploadAvatar).not.toHaveBeenCalled();
  });

  it('rejects a file whose content does not match its declared image type', async () => {
    const storage = { uploadAvatar: jest.fn(), deleteAvatar: jest.fn() };
    const repository = { findOne: jest.fn(), update: jest.fn() };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);

    await expect(service.updateAvatar(7, makeFile('image/png', Buffer.from('474946383961', 'hex')))).rejects.toThrow('头像文件内容无效');
    await expect(service.updateAvatar(7, makeFile('image/jpeg', Buffer.from([0x00, 0x00, 0x00])))).rejects.toThrow('头像文件内容无效');
    expect(storage.uploadAvatar).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('deletes the new OSS object when persistence fails', async () => {
    const storage = { uploadAvatar: jest.fn().mockResolvedValue('https://oss/avatar/orphan'), deleteAvatar: jest.fn().mockResolvedValue(undefined) };
    const repository = {
      findOne: jest.fn()
        .mockResolvedValueOnce({ id: 7 })
        .mockResolvedValueOnce({ head_img: 'https://oss/avatar/old' }),
      update: jest.fn().mockRejectedValue(new Error('db down')),
    };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);
    await expect(service.updateAvatar(7, makeFile())).rejects.toThrow('头像保存失败');
    expect(storage.deleteAvatar).toHaveBeenCalledWith('https://oss/avatar/orphan');
  });

  it('deletes the new OSS object when no user row is updated', async () => {
    const storage = { uploadAvatar: jest.fn().mockResolvedValue('https://oss/avatar/no-row'), deleteAvatar: jest.fn().mockResolvedValue(undefined) };
    const repository = {
      findOne: jest.fn()
        .mockResolvedValueOnce({ id: 7 })
        .mockResolvedValueOnce({ head_img: 'https://oss/avatar/old' }),
      update: jest.fn().mockResolvedValue({ affected: 0 }),
    };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);
    await expect(service.updateAvatar(7, makeFile())).rejects.toThrow('资料保存失败');
    expect(storage.deleteAvatar).toHaveBeenCalledWith('https://oss/avatar/no-row');
  });

  it('keeps the uploaded object when persistence committed but the response failed', async () => {
    const storage = { uploadAvatar: jest.fn().mockResolvedValue('https://oss/avatar/committed'), deleteAvatar: jest.fn() };
    const repository = {
      findOne: jest.fn()
        .mockResolvedValueOnce({ id: 7 })
        .mockResolvedValueOnce({ head_img: 'https://oss/avatar/committed' }),
      update: jest.fn().mockRejectedValue(new Error('connection lost')),
    };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);

    await expect(service.updateAvatar(7, makeFile())).rejects.toThrow('头像保存失败');
    expect(storage.deleteAvatar).not.toHaveBeenCalled();
  });

  it('rejects a user that disappeared before upload', async () => {
    const storage = { uploadAvatar: jest.fn(), deleteAvatar: jest.fn() };
    const repository = { findOne: jest.fn().mockResolvedValue(null), update: jest.fn() };
    const service = new UserService({} as any, {} as any, {} as any, {} as any, {} as any, storage, repository as any);

    await expect(service.updateAvatar(7, makeFile())).rejects.toThrow('用户不存在');
    expect(storage.uploadAvatar).not.toHaveBeenCalled();
  });
});
