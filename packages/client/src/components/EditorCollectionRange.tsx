import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { QuestionnaireSummary } from '@lowcode/share';
import { questionnaires } from '../api/questionnaires';
import CollectionRangeFields from './CollectionRangeFields';

export default function EditorCollectionRange() {
  const id = Number(useParams().id);
  const [range, setRange] = useState<QuestionnaireSummary | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void questionnaires.detail(id).then(data => { if (active) setRange(data); }).catch(() => { if (active) setError('收集时间加载失败，请从列表重试'); });
    return () => { active = false; };
  }, [id]);
  return <section className="mt-6 border-t border-slate-200 pt-4"><h2 className="!text-base mb-3">收集时间</h2>{error || (range && <CollectionRangeFields key={id} id={id} range={range} onSaved={setRange} />)}</section>;
}
