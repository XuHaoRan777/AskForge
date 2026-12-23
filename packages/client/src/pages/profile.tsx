import { Alert, App, Avatar, Button, Spin, Upload } from 'antd';
import { ArrowLeftOutlined, CameraOutlined, UserOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfile, updateAvatar } from '../api/user';
import { authStore } from '../hooks/useStoreAuth';
import ManagementHeader from '../components/ManagementHeader';
import { observer } from 'mobx-react-lite';
import PageShell, { PageContent } from '../components/PageShell';
import './profile.css';

const allowed = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 2 * 1024 * 1024;

export default observer(function Profile() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const token = authStore.token;
    let active = true;
    void getProfile()
      .then(profile => { if (active && authStore.token === token) { authStore.setDetails(profile); setError(''); } })
      .catch(() => { if (active) setError('个人资料加载失败，请重试'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <PageShell>
    <ManagementHeader title="个人资料" />
    <PageContent className="profile-content">
      <div className="profile-heading">
        <div>
          <div className="profile-eyebrow">账户设置</div>
          <h1>个人资料</h1>
          <p>管理你的头像和登录身份</p>
        </div>
        <Button type="default" icon={<ArrowLeftOutlined />} onClick={() => navigate('/questionnaires')}>返回问卷列表</Button>
      </div>
      <section className="profile-card" aria-label="账户信息">
        <div className="profile-card__header">
          <div className="profile-card__eyebrow">个人资料</div>
          <h2>账户信息</h2>
        </div>
        <div className="profile-card__body">
          {uploadError && <Alert type="error" title={uploadError} className="profile-error profile-upload-error" />}
          {error && <Alert type="error" title={error} className="profile-error" />}
          <div className="profile-avatar-section">
            <Upload showUploadList={false} accept=".jpg,.jpeg,.png,.webp" disabled={saving} beforeUpload={async file => {
              if (!allowed.includes(file.type)) { message.error('头像仅支持 JPG、PNG 或 WebP'); return Upload.LIST_IGNORE; }
              if (file.size > maxSize) { message.error('头像不能超过 2 MB'); return Upload.LIST_IGNORE; }
              setUploadError('');
              setSaving(true);
              try { const profile = await updateAvatar(file); if (authStore.details) authStore.setDetails({ ...authStore.details, ...profile }); message.success('头像保存成功'); }
              catch (reason) {
                const response = (reason as { response?: { data?: { msg?: string } } }).response;
                if (!response?.data?.msg) {
                  setUploadError('头像保存失败，请重试');
                  message.error('头像保存失败，请重试');
                }
              }
              finally { setSaving(false); }
              return false;
            }}>
              <button
                type="button"
                aria-label="修改头像"
                aria-busy={saving}
                disabled={saving}
                className={`profile-avatar${saving ? ' is-saving' : ''}`}
              >
                <Avatar size={120} src={authStore.details?.head_img || undefined} icon={<UserOutlined />} />
                {!saving && <span className="profile-avatar__hover">
                  <CameraOutlined />
                  修改头像
                </span>}
                {saving && <span className="profile-avatar__busy" role="status"><Spin size="small" />正在上传</span>}
              </button>
            </Upload>
            <p className="profile-avatar-hint">点击头像修改 · JPG、PNG 或 WebP · 最大 2 MB</p>
          </div>
          <div className="profile-username">
            <span>用户名</span>
            <strong>{authStore.details?.username ?? (loading ? '加载中…' : '-')}</strong>
          </div>
        </div>
      </section>
    </PageContent>
  </PageShell>;
});
