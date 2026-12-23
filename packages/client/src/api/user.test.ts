import { beforeEach, describe, expect, it, vi } from 'vitest';

// 请求层返回的是后端原始响应：service 的 { data } 被拦截器再包成 { code, data }
const request = vi.hoisted(() => ({ getRequest: vi.fn(), postRequest: vi.fn(), postMultipartFileRequest: vi.fn() }));
vi.mock('../utils/request', () => request);

import { getProfile, updateAvatar } from './user';

describe('用户接口解包', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getProfile 取出两层 data 里的资料，刷新后头像地址不丢', async () => {
    request.getRequest.mockResolvedValue({ code: 0, data: { data: { username: 'codexu', head_img: 'https://oss/avatar/a.png' } } });
    await expect(getProfile()).resolves.toEqual({ username: 'codexu', head_img: 'https://oss/avatar/a.png' });
    expect(request.getRequest).toHaveBeenCalledWith('/user/profile');
  });

  it('updateAvatar 和 getProfile 用同一种解包', async () => {
    request.postMultipartFileRequest.mockResolvedValue({ code: 0, data: { data: { head_img: 'https://oss/avatar/b.png' }, msg: '头像保存成功' } });
    await expect(updateAvatar(new File(['x'], 'a.png', { type: 'image/png' }))).resolves.toEqual({ head_img: 'https://oss/avatar/b.png' });
  });
});
