import { useParams } from 'react-router-dom';
import { Button, QRCode } from 'antd';
import { ExportOutlined, QrcodeOutlined } from '@ant-design/icons';
import ManagementHeader from '../components/ManagementHeader';
import PageShell, { PageContent } from '../components/PageShell';
import './release.css';

export default function Release() {
  const { id } = useParams();
  const url = import.meta.env.VITE_LOWCODE_PREVIEW_URL.replace(/\/$/, '') + '/' + id;

  return <PageShell>
    <ManagementHeader title={'发布结果 #' + id} />
    <PageContent className="release-content">
      <div className="release-heading">
        <div>
          <div className="release-eyebrow">问卷发布</div>
          <h1>发布结果</h1>
          <p>分享专属链接或二维码，查看当前公开问卷。</p>
        </div>
      </div>

      <section className="release-layout" aria-label="发布内容">
        <div className="release-preview-panel">
          <div className="release-panel-heading">
            <div>
              <span className="release-panel-kicker">公开问卷</span>
              <h2>问卷预览</h2>
            </div>
            <span className="release-preview-label">实时页面</span>
          </div>
          <div className="release-iframe-frame">
            <iframe title="已发布问卷" src={url} />
          </div>
        </div>

        <aside className="release-share-panel" aria-label="分享问卷">
          <div className="release-share-heading">
            <span className="release-share-icon"><QrcodeOutlined /></span>
            <div>
              <span className="release-panel-kicker">分享问卷</span>
              <h2>邀请填写</h2>
            </div>
          </div>

          <div className="release-qr-frame"><QRCode value={url} size={176} bordered={false} /></div>
          <p className="release-share-hint">扫码即可打开这份问卷</p>

          <div className="release-link-block">
            <span>公开链接</span>
            <a href={url} target="_blank" rel="noreferrer" aria-label={`公开问卷链接 ${url}`}>{url}</a>
          </div>
          <Button href={url} target="_blank" rel="noreferrer" type="primary" size="large" className="release-open-button">
            打开公开问卷 <ExportOutlined />
          </Button>
          <div className="release-external-note"><ExportOutlined />将在新标签页打开</div>
        </aside>
      </section>
    </PageContent>
  </PageShell>;
}
