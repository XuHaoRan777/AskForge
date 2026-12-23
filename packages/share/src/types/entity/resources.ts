import {UploadType} from "../request";

export interface IResources {
    id: number;
    url: string;
    account_id: number;
    type: UploadType;
    name: string;
}