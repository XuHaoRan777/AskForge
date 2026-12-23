import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Home from '../pages';
import { authStore, resolveLoginDestination, useAuthStore } from './useStoreAuth';

vi.mock('../pages/loginOrRegister', () => ({ default: () => <LoginHarness /> }));

function LoginHarness() {
  const { login } = useAuthStore();
  const location = useLocation();
  return <>
    <output data-testid="login-location-state">{JSON.stringify(location.state)}</output>
    <button type="button" onClick={() => void login('demo-token')}>完成登录</button>
  </>;
}

function DeepLinkHarness() {
  const location = useLocation();
  return <div>已到达问卷编辑器 {location.pathname}{location.search}</div>;
}

function LocationStateHarness() {
  const location = useLocation();
  return <output data-testid="router-location-state">{JSON.stringify(location.state)}</output>;
}

afterEach(() => {
  authStore.logout();
  vi.restoreAllMocks();
});

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

describe('resolveLoginDestination', () => {
  it('keeps supported application deep links after authentication', () => {
    expect(resolveLoginDestination('/editor/42')).toBe('/editor/42');
    expect(resolveLoginDestination('/statistics/42')).toBe('/statistics/42');
    expect(resolveLoginDestination('/questionnaires')).toBe('/questionnaires');
    expect(resolveLoginDestination('/editor/42?panel=theme')).toBe('/editor/42?panel=theme');
  });

  it('rejects external URLs and unsupported application paths', () => {
    expect(resolveLoginDestination('https://example.com')).toBe('/questionnaires');
    expect(resolveLoginDestination('//example.com/path')).toBe('/questionnaires');
    expect(resolveLoginDestination('/unknown')).toBe('/questionnaires');
  });

  it('returns to a protected deep link after the login state changes', async () => {
    render(<MemoryRouter initialEntries={['/editor/42?panel=theme']}>
      <LocationStateHarness />
      <Routes>
        <Route path="/" element={<Home />}>
          <Route path="login_or_register" element={null} />
          <Route path="editor/:id" element={<DeepLinkHarness />} />
        </Route>
      </Routes>
    </MemoryRouter>);

    expect(await screen.findByRole('button', { name: '完成登录' })).toBeTruthy();
    expect(screen.getByTestId('router-location-state').textContent).toContain('/editor/42?panel=theme');
    expect(screen.getByTestId('login-location-state').textContent).toContain('/editor/42?panel=theme');
    fireEvent.click(screen.getByRole('button', { name: '完成登录' }));
    expect(await screen.findByText('已到达问卷编辑器 /editor/42?panel=theme')).toBeTruthy();
  });
});
