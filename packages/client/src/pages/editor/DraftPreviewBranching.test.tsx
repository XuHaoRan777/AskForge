import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { QuestionnaireContent } from '@lowcode/share';
import DraftPreview from './DraftPreview';

vi.mock('@lowcode/share', async importOriginal => {
  const share = await importOriginal<typeof import('@lowcode/share')>();
  const Control = ({ title, text, defaultRadio, onUpdate }: {
    title: string; text?: string; defaultRadio?: string; onUpdate?: (value: string) => void;
  }) => <section><h2>{title}</h2><span>{text || defaultRadio}</span>
    {title === '路径' ? <>
      <button onClick={() => onUpdate?.('a')}>选择 A</button>
      <button onClick={() => onUpdate?.('b')}>选择 B</button>
    </> : <button onClick={() => onUpdate?.('已填写')}>填写</button>}
  </section>;
  return { ...share, getComponentByType: () => Control,
    QuestionnaireThemeFrame: ({ children }: { children: ReactNode }) => <main>{children}</main>,
    QuestionnaireEndPage: () => <p>完成页</p> };
});

function content(fillMode: 'all' | 'step' = 'all'): QuestionnaireContent {
  return { page_name: '分支预览', desc: '', tdk: '', fillMode,
    branching: { lines: [
      { id: 'main', name: '主线', onFinish: 'end' },
      { id: 'a', name: '支线 A', onFinish: 'return' },
      { id: 'b', name: '支线 B', onFinish: 'return' },
    ] },
    components: [
      { id: 'route', type: 'radio', options: { title: '路径', options: [
        { id: 'a', value: '选择 A', nextLine: 'a' }, { id: 'b', value: '选择 B', nextLine: 'b' },
      ] } },
      { id: 'main-question', type: 'input', options: { title: '主线题' } },
      { id: 'a-question', type: 'input', options: { lineId: 'a', title: 'A题' } },
      { id: 'b-question', type: 'input', options: { lineId: 'b', title: 'B题' } },
    ] };
}

afterEach(() => cleanup());

describe('LC-011 branching draft preview', () => {
  it('replays changed choices, preserves hidden answers, and reveals the retained answer when restored', () => {
    render(<DraftPreview content={content()} />);
    expect(screen.queryByText('A题')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '选择 A' }));
    fireEvent.click(screen.getAllByRole('button', { name: '填写' })[0]);
    expect(screen.getByText('已填写')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '选择 B' }));
    expect(screen.queryByText('A题')).toBeNull();
    expect(screen.getByText('B题')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '选择 A' })[0]);
    expect(screen.getByText('A题')).toBeTruthy();
    expect(screen.getByText('已填写')).toBeTruthy();
  });

  it('advances one question at a time along the calculated branch path', () => {
    render(<DraftPreview content={content('step')} />);
    expect(screen.getByText('第 1 题')).toBeTruthy();
    expect(screen.queryByText(/\/\d+ 题/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '选择 B' }));
    fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('B题')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '填写' }));
    fireEvent.click(screen.getByRole('button', { name: '下一题' }));
    expect(screen.getByText('主线题')).toBeTruthy();
  });
});
