import { Avatar, Button, Dropdown } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { getProfile } from '../api/user';
import { authStore } from '../hooks/useStoreAuth';

export default observer(function UserMenu() {
  const navigate = useNavigate();
  useEffect(() => {
    const token = authStore.token;
    if (!token || authStore.details) return;
    let active = true;
    void getProfile()
      .then(profile => { if (active && authStore.token === token) authStore.setDetails(profile); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const logout = () => { authStore.logout(); navigate('/login_or_register', { replace: true }); };
  return <Dropdown menu={{ items: [
    { key: 'profile', label: '个人资料', onClick: () => navigate('/profile') },
    { key: 'logout', label: '退出登录', onClick: logout },
  ] }} trigger={['click']}>
    <Button type="text" aria-label="打开个人资料菜单" className="!flex !items-center !gap-2 !px-1 sm:!px-3"><Avatar size={32} src={authStore.details?.head_img || undefined} icon={<UserOutlined />} /><span className="hidden max-w-28 truncate sm:inline">{authStore.details?.username ?? '用户'}</span></Button>
  </Dropdown>;
});
