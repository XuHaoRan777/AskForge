import Register from '../components/loginOrRegister/register/Register';
import {useState} from "react";
import type {KeyboardEvent} from "react";
import Login from "../components/loginOrRegister/login/Login";
import { Button, Modal } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';

function LoginOrRegister(){
    const navigate = useNavigate();
    const location = useLocation();
    const close = () => {
        const focusReturn = (location.state as { focusReturn?: string } | null)?.focusReturn ?? 'header';
        navigate('/', { replace: true, state: { focusReturn } });
    };
    const [loginOrRegister, setLoginOrRegister] = useState(false);
    const isRegister = loginOrRegister;
    const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (['ArrowRight', 'ArrowDown', 'End'].includes(event.key)) {
            event.preventDefault();
            setLoginOrRegister(true);
        }
        if (['ArrowLeft', 'ArrowUp', 'Home'].includes(event.key)) {
            event.preventDefault();
            setLoginOrRegister(false);
        }
    };

    return (
        <Modal
            className="auth-modal"
            open={location.pathname === '/login_or_register'}
            onCancel={close}
            footer={null}
            width={420}
            centered
            closable={false}
            destroyOnHidden
            title={null}
            maskClosable
            keyboard
        >
                <section className="auth-card" aria-labelledby="auth-title">
                    <Button className="auth-modal__close" type="text" aria-label="关闭" icon={<CloseOutlined />} onClick={close} />
                    <div className="auth-card__header">
                        {!isRegister && <p className="auth-eyebrow">欢迎回来</p>}
                        <h1 id="auth-title">{isRegister ? '注册' : '登录后继续管理问卷'}</h1>
                    </div>
                    <div className="auth-switch" role="tablist" aria-label="登录方式">
                        <button
                            type="button"
                            role="tab"
                            id="auth-login-tab"
                            aria-controls="auth-login-panel"
                            aria-selected={!isRegister}
                            className={!isRegister ? 'is-active' : ''}
                            onKeyDown={handleTabKeyDown}
                            onClick={() => setLoginOrRegister(false)}
                        >登录</button>
                        <button
                            type="button"
                            role="tab"
                            id="auth-register-tab"
                            aria-controls="auth-register-panel"
                            aria-selected={isRegister}
                            className={isRegister ? 'is-active' : ''}
                            onKeyDown={handleTabKeyDown}
                            onClick={() => setLoginOrRegister(true)}
                        >注册</button>
                    </div>
                    <div
                        id={isRegister ? 'auth-register-panel' : 'auth-login-panel'}
                        role="tabpanel"
                        aria-labelledby={isRegister ? 'auth-register-tab' : 'auth-login-tab'}
                        className="auth-form-wrap"
                    >
                        {isRegister ? <Register/> : <Login/>}
                    </div>
                </section>
        </Modal>
    );
}

export default LoginOrRegister;
