import {deleteRequest, getRequest, postMultipartFileRequest} from "../utils/request";
import {UploadType} from "@lowcode/share";

/**
 * 上传单个资源
 * @param formData
 */
export async function uploadFile(formData: FormData) {
    return await postMultipartFileRequest('/resources/upload', formData);
}

/**
 * 获取资源
 * @param type 资源类型, UploadType
 */
export async function getResources(type: UploadType) {
    return await getRequest('/resources', {type});
}

/**
 * 删除单个资源
 * @param id 资源id
 */
export async function deleteResource(id: string) {
    return await deleteRequest('/resources/delete', {id});
}