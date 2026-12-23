import { App as AntdApp } from 'antd';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Profile from './profile';
import { authStore } from '../hooks/useStoreAuth';

const api = vi.hoisted(() => ({ getProfile: vi.fn(), updateAvatar: vi.fn() }));

vi.mock('../api/user', () => api);

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
});

beforeEach(() => {
  authStore.setDetails(null);
  api.getProfile.mockResolvedValue({ username: '林知夏', head_img: '' });
  api.updateAvatar.mockReset();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderProfile() {
  const router = createMemoryRouter([
    { path: '/profile', element: <AntdApp><Profile /></AntdApp> },
    { path: '/questionnaires', element: <p>我的问卷</p> },
  ], { initialEntries: ['/profile'] });
  return { ...render(<RouterProvider router={router} />), router };
}

function selectAvatar(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('Avatar upload input is missing');
  fireEvent.change(input, { target: { files: [new File(['avatar'], 'avatar.png', { type: 'image/png' })] } });
}

describe('个人资料页头像', () => {
  it('显示无头像账户，并保留返回问卷列表导航', async () => {
    const { router } = renderProfile();

    const account = await screen.findByRole('region', { name: '账户信息' });
    await within(account).findByText('林知夏');
    expect(document.querySelector('.profile-avatar .ant-avatar-icon')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /返回问卷列表/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/questionnaires'));
  });

  it('等待上传返回时给出进行中状态', async () => {
    let resolveUpload!: (value: { head_img: string }) => void;
    api.updateAvatar.mockReturnValue(new Promise(resolve => { resolveUpload = resolve; }));
    const { container } = renderProfile();
    const account = await screen.findByRole('region', { name: '账户信息' });
    await within(account).findByText('林知夏');

    selectAvatar(container);

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('正在上传');
    expect(screen.getByRole('button', { name: '修改头像' }).getAttribute('aria-busy')).toBe('true');
    await act(async () => { resolveUpload({ head_img: 'https://example.test/avatar.png' }); });
    await waitFor(() => expect(screen.getByRole('button', { name: '修改头像' }).getAttribute('aria-busy')).toBe('false'));
  });

  it('显示头像上传失败反馈', async () => {
    api.updateAvatar.mockRejectedValue(new Error('upload failed'));
    const { container } = renderProfile();
    const account = await screen.findByRole('region', { name: '账户信息' });
    await within(account).findByText('林知夏');

    selectAvatar(container);

    await waitFor(() => expect(container.querySelector('.profile-upload-error')).not.toBeNull());
    await waitFor(() => expect(screen.getByRole('button', { name: '修改头像' }).getAttribute('aria-busy')).toBe('false'));
  });
});
