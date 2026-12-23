import {makeAutoObservable} from "mobx";
import type { QuestionnaireTheme, QuestionnaireFillMode, QuestionnaireResultConfig, QuestionnaireBranching } from '@lowcode/share';

interface IStorePage {
    title: string; // 页面标题
    description: string; // 页面描述
    tdk: string; // 页面tdk
    theme: QuestionnaireTheme;
    fillMode: QuestionnaireFillMode;
    resultConfig?: QuestionnaireResultConfig;
    branching?: QuestionnaireBranching;
    activeLineId: string;
    activeEditorPage: 'welcome' | 'fill' | 'end';
}

export function createStorePage() {
    return makeAutoObservable<IStorePage>({
        title: '问卷调查低代码开发页面',
        description: '问卷调查低代码开发页面详情',
        tdk: 'lowcode,问卷调查,低代码',
        theme: { preset: 'ocean' },
        fillMode: 'all',
        resultConfig: undefined,
        branching: undefined,
        activeLineId: 'main',
        activeEditorPage: 'fill',
    });
}

export type TStorePage = ReturnType<typeof createStorePage>;
