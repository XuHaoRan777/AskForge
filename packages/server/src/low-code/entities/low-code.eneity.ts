import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import {
  IComponent,
  IComponentData,
  ILowCode,
  TComponentTypes,
  QuestionnaireContent,
  QuestionnaireTheme,
  QuestionnaireFillMode,
  QuestionnaireResultConfig,
  QuestionnaireBranching,
} from '@lowcode/share';

@Entity({ name: 'page' })
export class Page implements ILowCode {
  @PrimaryGeneratedColumn()
  id: number = 0;

  @Column({ type: 'bigint', default: 0, transformer: {
    to: (value: number) => value,
    from: (value: string | null) => value === null ? 0 : Number(value),
  } })
  created_at: number = 0;

  @Column({ type: 'bigint', default: 0, transformer: {
    to: (value: number) => value,
    from: (value: string | null) => value === null ? 0 : Number(value),
  } })
  updated_at: number = 0;

  @Column()
  account_id: number = 0;

  @Column()
  page_name: string = '';

  @Column({ type: 'simple-array' })
  components: string[] = [];

  @Column()
  tdk: string = '';

  @Column()
  desc: string = '';

  // AC-02/07: saved cloud draft is independent from the published columns.
  @Column({ type: 'simple-json', nullable: true })
  draft: QuestionnaireContent | null = null;

  @Column({ type: 'json', nullable: true })
  theme: QuestionnaireTheme | null = null;

  @Column({ type: 'varchar', length: 4, default: 'all' })
  fill_mode: QuestionnaireFillMode = 'all';

  @Column({ type: 'json', nullable: true })
  result_config: QuestionnaireResultConfig | null = null;

  @Column({ type: 'json', nullable: true })
  branching: QuestionnaireBranching | null = null;

  @Column({ default: false })
  published: boolean = false;

  // AC-09: epoch milliseconds avoid connection/session timezone conversion.
  @Column({ type: 'bigint', nullable: true, transformer: {
    to: (value: number | null) => value,
    from: (value: string | null) => value === null ? null : Number(value),
  } })
  starts_at: number | null = null;

  @Column({ type: 'bigint', nullable: true, transformer: {
    to: (value: number | null) => value,
    from: (value: string | null) => value === null ? null : Number(value),
  } })
  ends_at: number | null = null;

  @Column({ default: false })
  stopped: boolean = false;
}

@Entity({ name: 'component' })
export class Component implements IComponent {
  @PrimaryGeneratedColumn()
  id: number = 0;

  @Column()
  page_id: number = 0;

  @Column()
  account_id: number = 0;

  @Column()
  type: TComponentTypes = 'titleText';

  @Column({ type: 'simple-json' })
  options: Record<string, any> = {};
}

@Entity({ name: 'component_data' })
@Index('uq_answer_page_user', ['page_id', 'user'], { unique: true })
export class ComponentData implements IComponentData {
  @PrimaryGeneratedColumn()
  id: number = 0;

  @Column()
  user: string = '';

  @Column()
  page_id: number = 0;

  @Column({ type: 'simple-json' })
  props: {
    id: number;
    value: string | string[];
  }[] = [];
}
