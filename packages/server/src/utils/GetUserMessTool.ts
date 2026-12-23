import type { ExecutionContext } from '@nestjs/common'; // 执行上下文的类型
import { createParamDecorator } from '@nestjs/common'; // 用于创建自定义参数装饰器
import { IUser } from '@lowcode/share';

/**
 * 自定义参数装饰器
 */

// 用户数据剔除password
export type TCurrentUser = Omit<IUser, 'password'>;

// 定义当前用户的类型
const GetUserIp = createParamDecorator((data, ctx: ExecutionContext) => {
  // 获取当前 http 的请求对象
  const request = ctx.switchToHttp().getRequest();

  // 拿到用户的 ip 地址，使用正则匹配 IPv4 地址，转成字符串形式
  return request.ip.match(/\d+\.\d+\.\d+\.\d+/)?.join('.');
});

// 获取用户设备的参数装饰器
const GetUserAgent = createParamDecorator((data, ctx: ExecutionContext) => {
  // 获取当前 http 的请求对象
  const request = ctx.switchToHttp().getRequest();

  // 获取用户的设备信息
  return request.headers['user-agent'];
});

// 获取⽤户的所有信息参数装饰器
const getUserMess = createParamDecorator(
  (data, ctx: ExecutionContext): TCurrentUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user as IUser;
  },
);

export { GetUserIp, GetUserAgent, getUserMess };
