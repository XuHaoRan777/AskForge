import {TStorePage} from "../store";
import {action} from "mobx";
import {editorPage as storePage} from "../store/editorSession";




export function useStorePage() {

    /**
     * 设置页面标题
     * @param title 页面标题
     */
    const setPageTitle = action((title: string) => {
        storePage.title = title;
    });

    /**
     * 更新页面信息
     * @param description 部分页面信息
     */
    const updatePage = action((page: Partial<TStorePage>) => {
        if(!page){
            return;
        }

        Object.assign(storePage, page);

    });

    return {
        updatePage,
        setPageTitle,
        store: storePage,
    }
}





