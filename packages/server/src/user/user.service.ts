import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { CaptchaTool } from '../utils/CaptchaTool';
import { RedisModule } from '../utils/modules/redis.module';
import { RandomTool } from '../utils/RandomTool';
import { SecretTool } from '../utils/SecretTool';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { USERNAME_UNIQUE_INDEX } from './user.constants';
import { AVATAR_STORAGE, AvatarStorage } from './avatar-storage';
import { validateAvatarFile } from './avatar-file';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly captchaTool: CaptchaTool,
    private readonly randomTool: RandomTool,
    private readonly secretTool: SecretTool,
    private readonly redis: RedisModule,
    private readonly jwtService: JwtService,
    @Inject(AVATAR_STORAGE) private readonly aliOss: AvatarStorage,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  /**
   * 获取图形验证码服务（有效期60秒）
   * @param _key redis key
   */
  async getCaptcha(_key: string) {
    const svgCaptcha = await this.captchaTool.captcha();
    await this.redis.set(`register:captcha:${_key}`, svgCaptcha.text, 60);
    return { data: svgCaptcha.data };
  }

  /**
   * 用户注册服务
   * @param username 用户名
   * @param password 密码
   * @param confirm 确认密码
   * @param captcha 图形验证码
   * @param key 当前客户端标识
   */
  async register(
    username: string,
    password: string,
    confirm: string,
    captcha: string,
    key: string,
  ) {
    username = username.trim();
    if (!username) {
      throw new BadRequestException('用户名不能为空');
    }
    const existUser = await this.userRepository.findOne({
      where: [{ username }, { phone: username }],
    });
    if (existUser) {
      throw new BadRequestException('该用户名已被占用');
    }

    // 判断两次密码是否一致
    if (password !== confirm) {
      throw new BadRequestException('两次密码不一致');
    }

    const captchaKey = `register:captcha:${key}`;
    const captchaResult = await this.redis.consumeIfMatches(
      captchaKey,
      captcha.trim(),
    );
    if (captchaResult === 0) {
      throw new BadRequestException('图形验证码已过期，请重新获取');
    }
    if (captchaResult !== 1) {
      throw new BadRequestException('图形验证码错误');
    }

    // 随机生成头像和名称
    const avatar = this.randomTool.randomAvatarFormMultiAvatarAPI('');

    // 密码加密
    const passwordHash = this.secretTool.getSecret(password);

    // 保存用户
    let user: User;
    try {
      user = await this.userRepository.save({
        username,
        head_img: avatar,
        phone: '',
        password: passwordHash,
        open_id: '',
      });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          message?: string;
          sqlMessage?: string;
        };
        const duplicateMessage =
          driverError?.sqlMessage ?? driverError?.message ?? '';
        if (
          driverError?.code === 'ER_DUP_ENTRY' &&
          duplicateMessage
            .toLowerCase()
            .includes(USERNAME_UNIQUE_INDEX.toLowerCase())
        ) {
          throw new BadRequestException('该用户名已注册');
        }
      }
      throw error;
    }

    // 生成 7 天过期的用户 token
    const token = this.jwtService.sign({ id: user.id });

    return {
      data: token,
      msg: '注册成功',
    };
  }

  /**
   * 用户登录 - 优先按用户名查找，再兼容已有账号手机号
   * @param nameOrPhone 用户名或者手机号
   * @param password 密码
   */
  async passwordLogin(nameOrPhone: string, password: string) {
    const usernameUser = await this.userRepository.findOne({
      where: { username: nameOrPhone },
    });
    const phoneUsers = await this.userRepository.find({
      where: { phone: nameOrPhone },
    });
    const candidates = [usernameUser, ...phoneUsers].filter(
      (user, index, users): user is User =>
        user !== null &&
        user !== undefined &&
        users.findIndex((candidate) => candidate?.id === user.id) === index,
    );
    if (candidates.length === 0) {
      throw new BadRequestException('用户不存在');
    }
    const passwordHash = this.secretTool.getSecret(password);
    const matchingUsers = candidates.filter(
      (user) => user.password === passwordHash,
    );
    if (matchingUsers.length === 0) {
      throw new BadRequestException('密码错误');
    }
    if (matchingUsers.length > 1) {
      throw new BadRequestException(
        '登录标识对应多个账号，请使用其他登录标识',
      );
    }
    const user = matchingUsers[0];

    // 生成token
    const token = this.jwtService.sign({ id: user.id });
    return {
      data: token,
      msg: '登录成功',
    };
  }

  async getProfile(userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['username', 'head_img'],
    });
    if (!user) {
      throw new BadRequestException('用户不存在');
    }
    return { data: { username: user.username, head_img: user.head_img } };
  }

  async updateAvatar(userId: number, file?: Express.Multer.File) {
    validateAvatarFile(file);
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('用户不存在');
    let url: string;
    try {
      url = await this.aliOss.uploadAvatar(file);
    } catch {
      throw new BadRequestException('头像上传失败，请重试');
    }

    let result: { affected?: number };
    try {
      result = await this.userRepository.update({ id: userId }, { head_img: url });
    } catch (error) {
      try {
        const current = await this.userRepository.findOne({
          where: { id: userId },
          select: ['head_img'],
        });
        if (current?.head_img !== url) await this.cleanupAvatar(url);
      } catch {
        // 状态未知时不删除对象，避免误删数据库已引用的新头像。
      }
      throw new BadRequestException('头像保存失败，请重试');
    }
    if (result.affected !== 1) {
      await this.cleanupAvatar(url);
      throw new BadRequestException('用户资料保存失败');
    }
    return { data: { head_img: url }, msg: '头像保存成功' };
  }

  private async cleanupAvatar(url: string) {
    try {
      await this.aliOss.deleteAvatar(url);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`头像对象清理失败: ${message}`);
    }
  }

}
