import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Drawer, Menu } from 'antd';
import { FileTextOutlined, UserOutlined } from '@ant-design/icons';
import { PRODUCT_NAME } from '../brand';
import { useEffect, useState } from 'react';

const navigationItems = [
  { key: '/questionnaires', icon: <FileTextOutlined />, label: '我的问卷' },
  { key: '/profile', icon: <UserOutlined />, label: '个人资料' },
];

export default function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const selectedKey = location.pathname === '/profile' ? '/profile' : '/questionnaires';
  const menu = <Menu
    className="workspace-navigation__menu"
    mode="inline"
    selectedKeys={[selectedKey]}
    items={navigationItems}
    onClick={({ key }) => {
      navigate(key);
      setMobileNavigationOpen(false);
    }}
  />;

  useEffect(() => {
    const openNavigation = () => setMobileNavigationOpen(true);
    window.addEventListener('workspace:open-navigation', openNavigation);
    return () => window.removeEventListener('workspace:open-navigation', openNavigation);
  }, []);

  return <div className="page-shell">
    <aside className="workspace-navigation" aria-label="主导航">
      <div className="workspace-navigation__brand">{PRODUCT_NAME}</div>
      <div className="workspace-navigation__section-label">工作区</div>
      {menu}
    </aside>
    <div className={`workspace-frame ${className}`}>
      {children}
    </div>
    <Drawer
      title={PRODUCT_NAME}
      placement="left"
      open={mobileNavigationOpen}
      onClose={() => setMobileNavigationOpen(false)}
      size={280}
      className="workspace-navigation-drawer"
    >
      <div className="workspace-navigation__section-label">工作区</div>
      {menu}
    </Drawer>
  </div>;
}

export function PageContent({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`page-content ${className}`}>{children}</main>;
}
