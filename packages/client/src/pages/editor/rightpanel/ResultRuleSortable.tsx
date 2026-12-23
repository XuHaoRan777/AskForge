import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export default function ResultRuleSortable({ id, children }: {
  id: string;
  children: (handleProps: ButtonHTMLAttributes<HTMLButtonElement>) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
    className={`editor-result-rule${isDragging ? ' is-dragging' : ''}`}>
    {children({ ...attributes, ...listeners } as ButtonHTMLAttributes<HTMLButtonElement>)}
  </div>;
}
