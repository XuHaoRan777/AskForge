import { getRequest, postRequest, postMultipartFileRequest } from "../utils/request";
import { PasswordLoginRequest, RegisterRequest, UserProfile } from "@lowcode/share";

/** 获取注册所需的图形验证码 */
export async function getCaptcha() {
    return await postRequest('/user/captcha');
}

/**
 * 注册接口
 * @param data 用户名、密码、确认密码和图形验证码
 */
export async function register(data: RegisterRequest) {
    return await postRequest('/user/register', data);
}

/**
 * 密码登录接口
 * @param data 用户名或手机号、密码
 */
export async function passWordLogin(data: PasswordLoginRequest) {
    return await postRequest('/user/password_login', data);
}

// 后端 service 返回 { data }，拦截器再包一层 { code, data }，所以资料在 data.data 里（和 updateAvatar 一致）
export async function getProfile(): Promise<UserProfile> {
    const response = await getRequest('/user/profile');
    return response.data.data;
}

export async function updateAvatar(file: File): Promise<Pick<UserProfile, 'head_img'>> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await postMultipartFileRequest('/user/profile/avatar', formData);
    return response.data.data;
}


