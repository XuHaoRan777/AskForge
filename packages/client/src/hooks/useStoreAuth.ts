import {createAuthStore} from '../store'
import {action, computed} from "mobx";
import {useLocation, useNavigate} from "react-router-dom";
import {resetEditor} from '../store/editorSession';

export const authStore = createAuthStore();

export function resolveLoginDestination(value: unknown) {
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/questionnaires';
    const queryIndex = value.indexOf('?');
    const pathname = queryIndex === -1 ? value : value.slice(0, queryIndex);
    const search = queryIndex === -1 ? '' : value.slice(queryIndex);
    if (pathname === '/questionnaires' || pathname === '/profile') return `${pathname}${search}`;
    if (/^\/(editor|preview|release|statistics)\/[^/?#]+$/.test(pathname)) return `${pathname}${search}`;
    return '/questionnaires';
}

export function useAuthStore() {
    const nav = useNavigate();
    const location = useLocation();
    // 判断是否登录，创建可相应计算属性的函数
    const isLogin = computed(() => !!authStore.token);

    // 登录
    const login = action(async  (token: string) => {
        resetEditor();
        authStore.setDetails(null);
        token = `Bearer ${token}`;
        authStore.token = token;
        localStorage.setItem('token', token);
        const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
        nav(resolveLoginDestination(returnTo), { replace: true });
    });

    return { login, isLogin, logout: authStore.logout };
}
