import { Body, Controller, Get, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { getUserMess, TCurrentUser } from '../utils/GetUserMessTool';
import { UserService } from './user.service';
import { GetUserAgent, GetUserIp } from '../utils/GetUserMessTool';
import { SecretTool } from '../utils/SecretTool';
import { registerDto } from './dto/register.dto';
import { PasswordLoginDto } from './dto/login.dto';
import { avatarFileLimit } from './avatar-file';

@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly secretTool: SecretTool,
  ) {}

  /**
   * 获取图形验证码
   * @param ip 用户ip
   * @param agent 用户代理
   */
  @Post('captcha')
  getCaptcha(
    @GetUserIp() ip: string,
    @GetUserAgent() agent: string,
  ) {
    // 用户的 ip + 设备加密
    const _key = this.secretTool.getSecret(ip + agent);
    return this.userService.getCaptcha(_key);
  }

  /**
   * 用户注册
   * @param body
   */
  @Post('register')
  register(
    @Body() body: registerDto,
    @GetUserIp() ip: string,
    @GetUserAgent() agent: string,
  ) {
    const { username, password, confirm, captcha } = body;
    const _key = this.secretTool.getSecret(ip + agent);
    return this.userService.register(
      username,
      password,
      confirm,
      captcha,
      _key,
    );
  }

  /**
   * 用户登录 - 使用手机号码或者用户名进行密码登录
   * @param body
   */
  @Post('password_login')
  passwordLogin(@Body() body: PasswordLoginDto) {
    const { nameOrPhone, password } = body;
    return this.userService.passwordLogin(nameOrPhone, password);
  }

  @Get('profile')
  @UseGuards(AuthGuard('jwt'))
  getProfile(@getUserMess() user: TCurrentUser) {
    return this.userService.getProfile(user.id);
  }

  @Post('profile/avatar')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('file', { limits: avatarFileLimit }))
  updateAvatar(
    @UploadedFile() file: Express.Multer.File,
    @getUserMess() user: TCurrentUser,
  ) {
    return this.userService.updateAvatar(user.id, file);
  }

}
