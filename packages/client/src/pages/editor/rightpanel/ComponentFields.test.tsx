import { App } from 'antd';
import { runInAction } from 'mobx';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { editorComponents, resetEditor } from '../../../store/editorSession';
import ComponentFields from './ComponentFields';

vi.mock('../../../components/lowCodeComponents', async () => {
  const { default: InputComponentProps } = await import('../../../components/lowCodeComponents/lowCodeInput/InputComponentProps');
  return { getComponentPropsByType: () => InputComponentProps };
});

beforeAll(() => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation(element => getComputedStyle(element));
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({ matches: false, media: query, onchange: null,
      addListener: () => undefined, removeListener: () => undefined,
      addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false }),
  });
});
afterEach(() => cleanup());

describe('组件属性选择切换', () => {
  it('从未选中切换到选中、清空及再次选中时保持 Hook 顺序与属性编辑可用', () => {
    resetEditor(40, { page_name: '测试问卷', desc: '', tdk: '', components: [
      { id: 'question', type: 'input', options: { id: 'question', title: '原始标题', text: '' } },
    ] });
    const errors = vi.spyOn(console, 'error');
    try {
      render(<App><ComponentFields store={editorComponents} /></App>);
      expect(screen.getByText('未选中组件')).toBeTruthy();

      act(() => runInAction(() => { editorComponents.currentCompConfig = 'question'; }));
      expect((screen.getByLabelText('标题') as HTMLInputElement).value).toBe('原始标题');
      fireEvent.change(screen.getByLabelText('标题'), { target: { value: '修改后的标题' } });
      expect(editorComponents.compConfigs.question.props).toMatchObject({ title: '修改后的标题' });

      act(() => runInAction(() => { editorComponents.currentCompConfig = null; }));
      expect(screen.getByText('未选中组件')).toBeTruthy();
      act(() => runInAction(() => { editorComponents.currentCompConfig = 'question'; }));
      expect((screen.getByLabelText('标题') as HTMLInputElement).value).toBe('修改后的标题');
      expect(errors.mock.calls.flat().join(' ')).not.toMatch(/order of Hooks|Rendered (?:more|fewer) hooks/i);
    } finally {
      errors.mockRestore();
    }
  });
});
