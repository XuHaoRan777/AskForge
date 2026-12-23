import { Button } from 'antd';
import { MenuOutlined } from '@ant-design/icons';
import HeaderBar from './HeaderBar';

export default function ManagementHeader({ title }: { title: string }) {
  return <>
    <HeaderBar leading={<>
        <Button type="text" icon={<MenuOutlined />} className="workspace-mobile-menu" aria-label="打开导航" onClick={() => window.dispatchEvent(new Event('workspace:open-navigation'))} />
        <span className="workspace-header-title">{title}</span>
    </>} />
  </>;
}
