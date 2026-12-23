import type { IUser } from "..";

// 用户名、密码和图形验证码注册
export type RegisterRequest = Pick<IUser, "username" | "password"> & {
    confirm: string;
    captcha: string;
}

// 账号密码登录（兼容已有手机号账号）
export type PasswordLoginRequest = Pick<IUser, "password"> & {
    nameOrPhone: string;
}
