import { IsNotEmpty, IsString } from 'class-validator';

export class PasswordLoginDto {
  @IsNotEmpty({ message: '登录用户名或手机号不能为空!' })
  @IsString({ message: '登录用户名或手机号限制为string类型!' })
  nameOrPhone: string;

  @IsNotEmpty({ message: 'password不能为空!' })
  @IsString({ message: 'password限制为string类型!' })
  password: string;
}
