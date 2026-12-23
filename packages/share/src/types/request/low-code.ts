import {IComponent, IComponentData, ILowCode} from "../entity";

// 发布接口请求参数
export type PostReleaseRequest = Omit<
    ILowCode,
    'id' | 'account_id' | "components"
> & {components: Omit<IComponent, "account_id" | "page_id">[]}

// 提交问卷数据接口请求参数
export type PostQuestionDataRequest = Pick<IComponentData, "page_id" | "props"> & { visitorId: string };

// 用户提交问卷页面获取文件组件信息接口返回数据
export type GetReleaseDataResponse = Omit<ILowCode, "components"> & {
    componentIds: string[];
    components: IComponent[];
};
