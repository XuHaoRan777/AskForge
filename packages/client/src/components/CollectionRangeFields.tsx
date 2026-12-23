import { Alert, App, Button, DatePicker, Form, Segmented } from 'antd';
import zhCN from 'antd/es/date-picker/locale/zh_CN';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/zh-cn';
import type { QuestionnaireSummary } from '@lowcode/share';
import { questionnaires } from '../api/questionnaires';
import { useState } from 'react';

dayjs.extend(utc);

type CollectionMode = 'unlimited' | 'scheduled';

function beijingTime(value: number | null) {
  return value === null ? null : dayjs(value).utcOffset(480).startOf('minute');
}

export default function CollectionRangeFields({ id, range, onSaved, onCancel }: {
  id: number;
  range: QuestionnaireSummary;
  onSaved?: (range: QuestionnaireSummary) => void;
  onCancel?: () => void;
}) {
  const { message } = App.useApp();
  const [mode, setMode] = useState<CollectionMode>(range.starts_at === null ? 'unlimited' : 'scheduled');
  const [start, setStart] = useState<Dayjs | null>(beijingTime(range.starts_at));
  const [end, setEnd] = useState<Dayjs | null>(beijingTime(range.ends_at));
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ start?: string; end?: string }>({});
  const [error, setError] = useState('');

  function cancel() {
    setMode(range.starts_at === null ? 'unlimited' : 'scheduled');
    setStart(beijingTime(range.starts_at));
    setEnd(beijingTime(range.ends_at));
    setFieldErrors({});
    setError('');
    onCancel?.();
  }

  async function save() {
    if (busy) return;
    const unlimited = mode === 'unlimited';
    const next = unlimited ? { starts_at: null, ends_at: null } : {
      starts_at: start?.isValid() ? start.utcOffset(480, true).startOf('minute').valueOf() : null,
      ends_at: end?.isValid() ? end.utcOffset(480, true).startOf('minute').valueOf() : null,
    };
    setFieldErrors({});
    setError('');
    if (!unlimited) {
      if (next.starts_at === null || next.ends_at === null) {
        setFieldErrors({
          start: next.starts_at === null ? '请选择开始时间' : undefined,
          end: next.ends_at === null ? '请选择结束时间' : undefined,
        });
        return;
      }
      if (next.starts_at >= next.ends_at) {
        setFieldErrors({ end: '结束时间必须晚于开始时间' });
        return;
      }
    }
    setBusy(true);
    try {
      const saved = await questionnaires.range(id, next);
      setStart(beijingTime(saved.starts_at));
      setEnd(beijingTime(saved.ends_at));
      message.success(unlimited ? '已设为不限时' : '收集时间已更新');
      onSaved?.(saved);
    } catch {
      setError('收集时间未保存，请重试');
    } finally {
      setBusy(false);
    }
  }

  return <Form layout="vertical" disabled={busy} onFinish={() => void save()}>
    <Form.Item label="收集方式">
      <Segmented<CollectionMode> block value={mode} options={[
        { label: '不限时', value: 'unlimited' },
        { label: '指定时间', value: 'scheduled' },
      ]} onChange={value => { setMode(value); setFieldErrors({}); setError(''); }} />
    </Form.Item>
    {mode === 'unlimited' ? <div className="mb-5 rounded-lg bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
      发布后可持续收集，直到手动停止。
    </div> : <>
      <p className="mb-4 text-xs leading-5 text-slate-500">北京时间（UTC+8），精确到分钟。开始时刻开放，结束时刻关闭。</p>
      <Form.Item label="开始时间" required validateStatus={fieldErrors.start ? 'error' : undefined} help={fieldErrors.start}>
        <DatePicker className="w-full" aria-label="开始时间（北京时间）" locale={zhCN} value={start}
          defaultPickerValue={dayjs().utcOffset(480)} showTime={{ format: 'HH:mm' }} showNow={false}
          format="YYYY-MM-DD HH:mm" placeholder="选择开始时间" onChange={value => {
            setStart(value?.utcOffset(480, true).startOf('minute') ?? null); setFieldErrors({}); setError('');
          }} />
      </Form.Item>
      <Form.Item label="结束时间" required validateStatus={fieldErrors.end ? 'error' : undefined} help={fieldErrors.end}>
        <DatePicker className="w-full" aria-label="结束时间（北京时间）" locale={zhCN} value={end}
          defaultPickerValue={dayjs().utcOffset(480)} showTime={{ format: 'HH:mm' }} showNow={false}
          format="YYYY-MM-DD HH:mm" placeholder="选择结束时间" onChange={value => {
            setEnd(value?.utcOffset(480, true).startOf('minute') ?? null); setFieldErrors({}); setError('');
          }} />
      </Form.Item>
    </>}
    <p className="mb-4 text-xs leading-5 text-slate-500">
      {range.published ? '保存后立即对已发布问卷生效。' : '保存后将在问卷发布时生效。'}
      {range.stopped && '当前已暂停，修改时间不会自动恢复收集。'}
    </p>
    {error && <Alert className="mb-4" type="error" showIcon title={error} />}
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
      <Button onClick={cancel}>{onCancel ? '取消' : '取消修改'}</Button>
      <Button type="primary" htmlType="submit" loading={busy}>保存设置</Button>
    </div>
  </Form>;
}
