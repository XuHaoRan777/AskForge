import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, App, Button, Dropdown, Empty, Input, Modal, Space, Spin, Table } from 'antd';
import type { MenuProps } from 'antd';
import { MoreOutlined, PlusOutlined } from '@ant-design/icons';
import type { QuestionnaireSummary } from '@lowcode/share';
import { questionnaires } from '../api/questionnaires';
import ManagementHeader from '../components/ManagementHeader';
import CollectionRangeFields from '../components/CollectionRangeFields';
import { resetEditor } from '../store/editorSession';
import PageShell, { PageContent } from '../components/PageShell';
import QuestionnaireStatus from '../components/QuestionnaireStatus';

function formatDateTime(value: number) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}

export default function Questionnaires() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState<QuestionnaireSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [renaming, setRenaming] = useState<QuestionnaireSummary | null>(null);
  const [title, setTitle] = useState('');
  const [timing, setTiming] = useState<QuestionnaireSummary | null>(null);
  const [changingCollectionId, setChangingCollectionId] = useState<number | null>(null);
  const [modal, contextHolder] = Modal.useModal();
  async function refresh() {
    setLoading(true);
    try { setItems(await questionnaires.list()); setError(''); }
    catch { setError('问卷列表加载失败，请重试'); }
    finally { setLoading(false); }
  }
  useEffect(() => { resetEditor(); void refresh(); }, []);
  const act = async (operation: () => Promise<unknown>) => {
    try { await operation(); await refresh(); }
    catch { /* 请求层显示具体业务错误。 */ }
  };
  async function edit(item: QuestionnaireSummary) {
    try {
      const { count } = await questionnaires.editCheck(item.id);
      if (!count) { navigate(`/editor/${item.id}`); return; }
      modal.confirm({ title: `已有 ${count} 份答卷，是否复制为新问卷草稿继续编辑`, okText: '复制并编辑', cancelText: '取消',
        onOk: async () => { const copy = await questionnaires.copy(item.id); navigate(`/editor/${copy.id}`); } });
    } catch { /* 请求层显示错误。 */ }
  }

  async function changeCollection(item: QuestionnaireSummary, stopped: boolean) {
    if (changingCollectionId !== null) return;
    setChangingCollectionId(item.id);
    try {
      const updated = await questionnaires.collection(item.id, stopped);
      if (stopped) message.success('已暂停收集');
      else if (updated.collection_status === 'not_started') message.success('已恢复，问卷将在设定时间开始收集');
      else if (updated.collection_status === 'expired') {
        message.info('问卷已到期，请调整收集时间');
        setTiming(updated);
      } else message.success('已恢复收集');
      await refresh();
    } catch { /* 请求层显示具体业务错误。 */ }
    finally { setChangingCollectionId(null); }
  }

  function resume(item: QuestionnaireSummary) {
    const now = Date.now();
    if (item.ends_at !== null && now >= item.ends_at) {
      setTiming(item);
      return;
    }
    if (item.starts_at !== null && now < item.starts_at) {
      const startsAt = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short',
      }).format(new Date(item.starts_at));
      modal.confirm({ title: '恢复后将等待开始', content: `问卷将在北京时间 ${startsAt} 开始收集，恢复后仍处于待开始状态。`,
        okText: '恢复收集', cancelText: '取消', onOk: () => changeCollection(item, false) });
      return;
    }
    void changeCollection(item, false);
  }

  function actions(item: QuestionnaireSummary) {
    const state = item.collection_status;
    const expiredWhileStopped = state === 'stopped' && item.ends_at !== null && Date.now() >= item.ends_at;
    const more: MenuProps['items'] = [];
    if (item.published) more.push({ key: 'edit', label: '编辑', onClick: () => void edit(item) });
    if (state !== 'expired' && !expiredWhileStopped) more.push({ key: 'range', label: '收集时间', onClick: () => setTiming(item) });
    if (state === 'stopped' || state === 'expired') more.push({ key: 'link', label: '发布链接', onClick: () => navigate(`/release/${item.id}`) });
    if (state === 'open' || state === 'not_started') more.push({
      key: 'stop', label: '停止收集', disabled: changingCollectionId !== null,
      onClick: () => void changeCollection(item, true),
    });
    more.push(
      { type: 'divider' },
      { key: 'rename', label: '重命名', onClick: () => { setRenaming(item); setTitle(item.page_name); } },
      { key: 'copy', label: '复制', onClick: () => void act(async () => { await questionnaires.copy(item.id); message.success('已复制为未发布草稿'); }) },
      { type: 'divider' },
      { key: 'delete', label: '删除', danger: true, onClick: () => modal.confirm({
        title: `永久删除“${item.page_name}”？`, content: '将删除该问卷的草稿、发布内容和全部答卷，无法恢复。',
        okText: '永久删除', okButtonProps: { danger: true }, cancelText: '取消', onOk: () => act(() => questionnaires.remove(item.id)),
      }) },
    );
    return <Space size={4} className="whitespace-nowrap">
      {state === 'unpublished' ? <Button type="link" size="small" onClick={() => void edit(item)}>编辑</Button> : <>
        <Button type="link" size="small" onClick={() => navigate(`/statistics/${item.id}`)}>统计</Button>
        {state === 'open' || state === 'not_started' ?
          <Button type="link" size="small" onClick={() => navigate(`/release/${item.id}`)}>发布链接</Button> :
          state === 'expired' || expiredWhileStopped ?
            <Button type="link" size="small" onClick={() => setTiming(item)}>调整时间</Button> :
            <Button type="link" size="small" loading={changingCollectionId === item.id} disabled={changingCollectionId !== null && changingCollectionId !== item.id}
              onClick={() => resume(item)}>恢复收集</Button>}
      </>}
      <Dropdown menu={{ items: more }} trigger={['click']} placement="bottomRight">
      <Button type="text" size="small" aria-label={`“${item.page_name}”的更多操作`}>更多<MoreOutlined /></Button>
      </Dropdown>
    </Space>;
  }
  return <PageShell>
    <ManagementHeader title="我的问卷" />{contextHolder}
    <PageContent>
      <div className="questionnaires-page">
        <div className="questionnaires-page__heading"><div><div className="questionnaires-page__eyebrow">工作区</div><h1>我的问卷</h1><p>保存、发布并跟踪每一份问卷。</p></div>
          <Button type="primary" icon={<PlusOutlined />} className="questionnaires-page__create" onClick={() => void act(async () => { const item = await questionnaires.create(); navigate(`/editor/${item.id}`, { state: { newlyCreated: true } }); })}>新建问卷</Button>
        </div>
      </div>
      {error && <Alert type="error" title={error} action={<Button onClick={() => void refresh()}>重试</Button>} />}
      <section className="questionnaires-table" aria-label="问卷列表">
      <div className="questionnaires-table__topline"><strong>全部问卷</strong><span className="questionnaires-table__count">{items.length} 份</span></div>
      <div className="questionnaires-card-list" aria-label="问卷卡片列表">
        {loading && <div className="questionnaires-card-list__state"><Spin size="small" aria-label="正在加载问卷" /></div>}
        {!loading && !error && items.length === 0 && <Empty description="还没有问卷，点击右上角新建问卷开始" />}
        {items.map((item, index) => <article className="questionnaire-card" key={item.id}>
          <div className="questionnaire-card__heading">
            <span className="questionnaire-card__index">{index + 1}</span>
            <Button type="link" className="questionnaires-table__name" title={item.page_name} onClick={() => void edit(item)}>{item.page_name}</Button>
            <QuestionnaireStatus status={item.collection_status} />
          </div>
          <div className="questionnaire-card__dates">
            <span>创建时间 <strong>{formatDateTime(item.created_at)}</strong></span>
            <span>修改时间 <strong>{formatDateTime(item.updated_at)}</strong></span>
          </div>
          <div className="questionnaire-card__actions">{actions(item)}</div>
        </article>)}
      </div>
      <div className="questionnaires-desktop-table">
      <Table<QuestionnaireSummary> rowKey="id" loading={loading} dataSource={items} pagination={false} scroll={{ x: 1100 }}
        locale={{ emptyText: <Empty description="还没有问卷，点击右上角新建问卷开始" /> }}
        columns={[
          { title: '序号', key: 'index', width: 64, responsive: ['md'], render: (_: unknown, __: QuestionnaireSummary, index: number) => index + 1 },
          { title: '问卷名称', dataIndex: 'page_name', width: 300, render: (_: string, item: QuestionnaireSummary) => <Button type="link" className="questionnaires-table__name" title={item.page_name} onClick={() => void edit(item)}>{item.page_name}</Button> },
          { title: '创建时间', dataIndex: 'created_at', width: 154, responsive: ['md'], render: (value: number) => formatDateTime(value) },
          { title: '修改时间', dataIndex: 'updated_at', width: 154, responsive: ['md'], render: (value: number) => formatDateTime(value) },
          { title: '状态', width: 126, render: (_, item) => <QuestionnaireStatus status={item.collection_status} /> },
          { title: '操作', width: 302, render: (_, item) => actions(item) },
        ]} />
      </div>
      </section>
    </PageContent>
    <Modal title="重命名问卷" open={!!renaming} okText="保存名称" cancelText="取消" onCancel={() => setRenaming(null)} onOk={async () => {
      if (!title.trim()) { message.error('请输入问卷名称'); return; }
      if (renaming) { try { await questionnaires.rename(renaming.id, title); setRenaming(null); await refresh(); } catch { /* 已提示 */ } }
    }}><Input aria-label="问卷名称" maxLength={255} value={title} onChange={event => setTitle(event.target.value)} /></Modal>
    <Modal title="收集时间" open={!!timing} footer={null} onCancel={() => setTiming(null)} destroyOnHidden>
      {timing && <CollectionRangeFields key={timing.id} id={timing.id} range={timing} onCancel={() => setTiming(null)} onSaved={() => { setTiming(null); void refresh(); }} />}
    </Modal>
  </PageShell>;
}
