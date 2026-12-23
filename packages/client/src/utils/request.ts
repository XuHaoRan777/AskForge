import axios from "axios";
import type { AxiosRequestConfig } from "axios";
import { authStore } from '../hooks';
import type { MessageInstance } from "antd/es/message/interface";

let message: Pick<MessageInstance, 'success' | 'error'> | undefined;

export function bindRequestMessage(instance: Pick<MessageInstance, 'success' | 'error'>) {
    message = instance;
    return () => {
        if (message === instance) message = undefined;
    };
}

// export const BASE_URL = "baseApi";
export const BASE_URL = import.meta.env.VITE_API_BASE_SERVICE_URL;

export const request = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
});

// 请求拦截器
request.interceptors.request.use(
    (config) => {
        if (authStore.token) {
            config.headers.Authorization = authStore.token;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 响应拦截器
request.interceptors.response.use(
  (response) => {
      const data  = response.data;
      if (data.code === 0 && data.msg !== undefined) {
          message?.success(data.msg);
      }
      return response;
  },
  (error) => {
      console.log(error.response);
      if(error?.response?.data?.msg){
          message?.error(error.response.data.msg);
      }
      if(error?.response?.status === 401){
          // 清空 token
          authStore.logout();
      }
      return Promise.reject(error);
  }
);

/**
 * 请求封装
 * @param url 请求地址
 * @param config 请求配置
 */
export default async function requestApi(url: string ,config?: AxiosRequestConfig) {
    try {
        const response = await request({url, ...config});
        return response.data;
    } catch (error) {
        return Promise.reject(error);
    }
}

/**
 * POST请求
 * @param url 请求地址
 * @param data 请求数据
 */
export async function postRequest(url: string, data?: AxiosRequestConfig["data"]) {
    return await requestApi(url, {method: 'POST', data});
}

/**
 * POST请求，上传文件
 * @param url 请求地址
 * @param data 请求数据
 */
export async function postMultipartFileRequest(url: string, data?: AxiosRequestConfig["data"]) {
    return await requestApi(
        url,
        {
            method: 'POST',
            data,
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        }
    );
}

/**
 * GET请求
 * @param url 请求地址
 * @param params 请求参数
 */
export async function getRequest(url: string, params?: AxiosRequestConfig["params"]) {
    return await requestApi(url, {method: 'GET', params: params});
}

/**
 * DELETE 请求
 * @param url 请求地址
 * @param params 请求参数
 */
export async function deleteRequest(url: string, params?: AxiosRequestConfig["params"]) {
    return await requestApi(url, {method: 'DELETE', params: params});
}
