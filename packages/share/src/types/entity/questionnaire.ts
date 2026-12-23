import type { TComponentTypes } from '../../components/type';
import type { QuestionnaireFillMode } from '../../utils/questionnaireFilling';
import type { QuestionnaireTheme } from '../../utils/questionnaireTheme';
import type { QuestionnaireResultConfig } from '../../utils/questionnaireResults';
import type { QuestionnaireBranching, QuestionnaireBranchingComponent } from '../../utils/questionnaireBranching';

// AC-02/03/07: ordered cloud draft, with identities independent of published rows.
export interface QuestionnaireContent {
  page_name: string;
  desc: string;
  tdk: string;
  theme?: QuestionnaireTheme;
  fillMode?: QuestionnaireFillMode;
  resultConfig?: QuestionnaireResultConfig;
  branching?: QuestionnaireBranching;
  components: { id: string; type: TComponentTypes; options: QuestionnaireBranchingComponent['options'] }[];
}

// AC-09: milliseconds since epoch; both endpoints must be present or both null.
export interface CollectionRange {
  starts_at: number | null;
  ends_at: number | null;
}

export type CollectionStatus = 'unpublished' | 'open' | 'not_started' | 'expired' | 'stopped';

// AC-02/04/08/09/10: management projection never used by the public endpoint.
export interface QuestionnaireSummary extends CollectionRange {
  id: number;
  page_name: string;
  published: boolean;
  stopped: boolean;
  collection_status: CollectionStatus;
  created_at: number;
  updated_at: number;
}

export interface QuestionnaireDetail extends QuestionnaireSummary {
  draft: QuestionnaireContent;
}

// AC-09: public projection excludes account data, drafts, answers, and result rules.
export interface PublishedQuestionnaire extends CollectionRange {
  id: number;
  page_name: string;
  desc: string;
  tdk: string;
  theme?: QuestionnaireTheme | null;
  fillMode?: QuestionnaireFillMode;
  branching?: QuestionnaireBranching | null;
  componentIds: string[];
  components: { id: number; type: TComponentTypes; options: QuestionnaireBranchingComponent['options'] }[];
  collection_status: CollectionStatus;
}

export interface QuestionnaireStatistics {
  id: number;
  page_name: string;
  resultConfig?: QuestionnaireResultConfig | null;
  branching?: QuestionnaireBranching | null;
  components: (Omit<PublishedQuestionnaire['components'][number], 'reachedCount'> & { reachedCount: number })[];
  submissions: { id: number; props: { id: number; value: string | string[] }[] }[];
}

export interface QuestionnaireAiDraftRequest {
  prompt: string;
  questionCount: number;
  enhanceLayout?: boolean;
  generateWelcomePage?: boolean;
  generateEndPage?: boolean;
  generateResults?: boolean;
  resultCount?: number;
}

export interface QuestionnaireAiDraftPageCopy {
  welcomeText?: string;
  welcomeButtonText?: string;
  thankYouText?: string;
}

export interface QuestionnaireAiResultQuestion {
  id: string;
  type: 'radio' | 'checkbox' | 'select';
  title: string;
  multiple: boolean;
  options: { id: string; value: string }[];
}

export type QuestionnaireAiDraft = Pick<QuestionnaireContent, 'page_name' | 'desc' | 'tdk' | 'components'> & {
  pageCopy?: QuestionnaireAiDraftPageCopy;
  resultConfig?: QuestionnaireResultConfig;
};
