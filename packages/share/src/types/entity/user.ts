export interface IUser {
    id: number,
    username: string,
    head_img: string,
    phone: string,
    password: string,
    open_id: string,
    email: string
}

/** 当前登录用户资料接口只暴露这两个可观察字段。 */
export interface UserProfile {
    username: string,
    head_img: string,
}
