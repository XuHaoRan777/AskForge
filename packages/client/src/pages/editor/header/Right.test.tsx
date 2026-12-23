import { App } from 'antd';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Right from './Right';

const { remove } = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock('../../../api/questionnaires', () => ({ questionnaires: { remove } }));

function Location() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
}

function Editor() {
  useParams();
  return <><Right /><Location /></>;
}

function renderEditor(state: unknown) {
  return render(<App><MemoryRouter initialEntries={[{ pathname: '/editor/42', state }]}>
    <Routes><Route path="/editor/:id" element={<Editor />} /><Route path="/questionnaires" element={<Location />} /></Routes>
  </MemoryRouter></App>);
}

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('new questionnaire return behavior', () => {
  it('removes a newly created questionnaire when returning without saving', async () => {
    remove.mockResolvedValue({ id: 42 });
    renderEditor({ newlyCreated: true });

    fireEvent.click(screen.getByRole('button', { name: '返回列表' }));

    await waitFor(() => expect(remove).toHaveBeenCalledWith(42));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/questionnaires'));
  });

  it('keeps a questionnaire after it has been saved', async () => {
    renderEditor({ newlyCreated: false });

    fireEvent.click(screen.getByRole('button', { name: '返回列表' }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/questionnaires'));
    expect(remove).not.toHaveBeenCalled();
  });
});
