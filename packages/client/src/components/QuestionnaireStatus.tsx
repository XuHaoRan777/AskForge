import type { QuestionnaireSummary } from '@lowcode/share';

const labels: Record<QuestionnaireSummary['collection_status'], string> = {
  unpublished: '草稿',
  open: '收集中',
  stopped: '已暂停',
  not_started: '待开始',
  expired: '已到期',
};

export default function QuestionnaireStatus({ status }: { status: QuestionnaireSummary['collection_status'] }) {
  return <span className={`questionnaire-status questionnaire-status--${status}`}>{labels[status]}</span>;
}
