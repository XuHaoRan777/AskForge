import type { ReactNode } from 'react';
import UserMenu from './UserMenu';

export default function HeaderBar({ leading, actions, trailing }: {
  leading: ReactNode;
  actions?: ReactNode;
  trailing?: ReactNode;
}) {
  return <header className="workspace-header sticky top-0 shrink-0">
    <div className={`workspace-header-inner ${actions ? 'workspace-header-with-actions' : ''}`}>
      <div className="workspace-header-leading flex min-w-0 items-center gap-2 sm:gap-4">{leading}</div>
      {actions && <div className="workspace-header-actions">{actions}</div>}
      <div className="workspace-header-trailing flex min-w-0 items-center justify-end gap-2">{trailing}<UserMenu /></div>
    </div>
  </header>;
}
