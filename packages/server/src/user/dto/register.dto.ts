import { IsNotEmpty, IsString } from 'class-validator';

export class registerDto {
  @IsNotEmpty({ message: 'username不能为空!' })
  @IsString({ message: 'username限制为string类型!' })
  username: string;

  @IsNotEmpty({ message: 'password不能为空!' })
  @IsString({ message: 'password限制为string类型!' })
  password: string;

  @IsNotEmpty({ message: 'confirm不能为空!' })
  @IsString({ message: 'confirm限制为string类型!' })
  confirm: string;

  @IsNotEmpty({ message: 'captcha不能为空!' })
  @IsString({ message: 'captcha限制为string类型!' })
  captcha: string;
}
