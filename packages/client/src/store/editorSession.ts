import { makeAutoObservable, runInAction, toJS } from 'mobx';
import { trackUndo } from 'mobx-shallow-undo';
import { createStoreComponents } from './components';
import { createStorePage } from './page';
import type { QuestionnaireContent, TComponentPropsUnion } from '@lowcode/share';

export const editorComponents = createStoreComponents();
export const editorPage = createStorePage();
export const editorSession = makeAutoObservable({ id: 0, revision: 0 });

function tracking() {
  return trackUndo(() => ({ components: toJS(editorComponents), branching: toJS(editorPage.branching), activeLineId: editorPage.activeLineId }),
    value => runInAction(() => {
      Object.assign(editorComponents, value.components);
      Object.assign(editorPage, { branching: value.branching, activeLineId: value.activeLineId });
    }));
}
export let editorUndo = tracking();

export function resetEditor(id = 0, content?: QuestionnaireContent) {
  editorUndo.dispose();
  runInAction(() => {
    editorSession.id = id;
    editorSession.revision += 1;
    Object.assign(editorComponents, { compConfigs: {}, sortableCompConfig: [], currentCompConfig: null, copiedCompConfig: null, itemsExpandIndex: 0 });
    Object.assign(editorPage, { title: content?.page_name ?? '', description: content?.desc ?? '', tdk: content?.tdk ?? '',
      theme: structuredClone(content?.theme ?? { preset: 'ocean' }), fillMode: content?.fillMode ?? 'all',
      resultConfig: content?.resultConfig ? structuredClone(content.resultConfig) : undefined,
      branching: content?.branching ? structuredClone(content.branching) : undefined,
      activeLineId: content?.branching?.lines[0]?.id ?? 'main', activeEditorPage: 'fill' });
    if (content) {
      for (const comp of content.components) {
        editorComponents.compConfigs[comp.id] = { id: comp.id, type: comp.type, props: structuredClone(comp.options) } as TComponentPropsUnion;
        editorComponents.sortableCompConfig.push(comp.id);
      }
    }
  });
  editorUndo = tracking();
}

export function currentDraft(): QuestionnaireContent {
  return { page_name: editorPage.title, desc: editorPage.description, tdk: editorPage.tdk,
    theme: toJS(editorPage.theme), fillMode: editorPage.fillMode,
    ...(editorPage.resultConfig === undefined ? {} : { resultConfig: toJS(editorPage.resultConfig) }),
    ...(editorPage.branching === undefined ? {} : { branching: toJS(editorPage.branching) }),
    components: editorComponents.sortableCompConfig.map(id => {
      const comp = editorComponents.compConfigs[id];
      return { id: comp.id, type: comp.type, options: toJS(comp.props) };
    }) };
}
