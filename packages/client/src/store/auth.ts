import {makeAutoObservable} from "mobx";
import type { UserProfile } from '@lowcode/share';
import {resetEditor} from './editorSession';

export function createAuthStore() {
    // mobx 导出 makeAutoObservable 接收一个对象返回可观察的对象，该对象是响应式的
    return makeAutoObservable({
        token: localStorage.getItem('token') ?? '',
        details: null as UserProfile | null,
        setDetails(details: UserProfile | null) {
            this.details = details;
        },
        // 登出
        logout() {
            resetEditor();
            this.token = "";
            this.details = null;
            localStorage.removeItem("token");
        }
    })
}
