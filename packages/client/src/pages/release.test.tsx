import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import Release from './release';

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

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('发布结果页公开问卷链接', () => {
  it('把问卷 ID 拼到预览 URL 后并在新标签页打开', () => {
    vi.stubEnv('VITE_LOWCODE_PREVIEW_URL', 'https://forms.example.test/submit/');
    const router = createMemoryRouter([
      { path: '/release/:id', element: <Release /> },
    ], { initialEntries: ['/release/42'] });

    render(<RouterProvider router={router} />);

    const openLink = screen.getByRole('link', { name: /打开公开问卷/ });
    expect(openLink.getAttribute('href')).toBe('https://forms.example.test/submit/42');
    expect(openLink.getAttribute('target')).toBe('_blank');
  });
});
