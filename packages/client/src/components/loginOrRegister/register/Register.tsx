import { Button, Form, FormProps, Input } from 'antd';
import { RegisterRequest } from "@lowcode/share";
import {useAuthStore} from "../../../hooks";
import {getCaptcha, register} from "../../../api/user";
import {useRequest, useTitle} from "ahooks";
import {useState} from "react";

function Register() {

    useTitle("注册");

    const [form] = Form.useForm();

    const [captchaImage, setCaptchaImage] = useState('');

    const {loading: captchaLoading, run: refreshCaptcha} = useRequest(getCaptcha, {
        onSuccess: (result) => setCaptchaImage(result.data.data),
    });

    const { login } = useAuthStore();

    // 校验确认密码是否一致
    const validatePasswordConfirm = async (_: unknown, value: string): Promise<void> => {
        const passwordValue = form.getFieldValue('password');
        if (value !== passwordValue) {
            return Promise.reject('两次密码输入不一致');
        }
        return Promise.resolve();
    };

    // 当填写用户名时，校验不能少于3位
    const validateUserName = async (_: unknown, value: string): Promise<void> => {
        if(value && value.length < 3){
            return Promise.reject('用户名不能小于3位');
        }
        return Promise.resolve();
    };

    // 统一设置表单规则校验
    const rules = {
        username: [
            { required: true, message: '请输入用户名' },
            { max: 16, message: '用户名长度不能大于16位' },
            { validator: validateUserName }
        ],
        captcha: [{ required: true, message: '请输入图形验证码' }],
        password: [
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码长度不能小于6位' },
            { max: 18, message: '密码长度不能大于18位' }
        ],
        confirm: [
            { required: true, message: '请确认密码' },
            { validator: validatePasswordConfirm }
        ]
    };

    const {loading: registerWithLoading, run: registerRequest} = useRequest(
        async (params: RegisterRequest) => register(params),
        {
            manual: true,
            onSuccess: (data) => {
                // 注册成功后自动登录
                login(data.data.data);
                // 清除表单
                form.resetFields();
                refreshCaptcha();
            }
        }
    );

    const onFinish: FormProps['onFinish'] = (values) => {
        registerRequest(values);
    };

    const onFinishFailed: FormProps['onFinishFailed'] = (errorInfo) => {
        console.log('Failed:', errorInfo);
    };

    return (
        <div className="auth-form">
                <Form
                    name='basic'
                    form={form}
                    layout="vertical"
                    className="auth-form__fields"
                    initialValues={{ remember: false }}
                    onFinish={onFinish}
                    onFinishFailed={onFinishFailed}
                    autoComplete='off'
                >
                    <Form.Item
                        label='用户名'
                        name='username'
                        rules={rules.username}
                    >
                        <Input size="large" placeholder="请输入用户名" autoComplete="username" />
                    </Form.Item>

                    <Form.Item
                        label='密码'
                        name='password'
                        rules={rules.password}
                    >
                        <Input.Password size="large" placeholder="请输入密码" autoComplete="new-password" />
                    </Form.Item>

                    <Form.Item
                        label='确认密码'
                        name='confirm'
                        rules={rules.confirm}
                    >
                        <Input.Password size="large" placeholder="请再次输入密码" autoComplete="new-password" />
                    </Form.Item>

                    <Form.Item label='图形验证码'>
                        <div className="auth-captcha-field">
                            <Form.Item name='captcha' rules={rules.captcha} noStyle>
                                <Input size="large" className="auth-captcha-field__input" placeholder="请输入验证码" autoComplete="off" />
                            </Form.Item>
                            <button
                                type="button"
                                onClick={() => refreshCaptcha()}
                                disabled={captchaLoading}
                                aria-label="刷新图形验证码"
                                className="auth-captcha-field__image"
                            >
                                {captchaImage ? (
                                    <img src={`data:image/svg+xml;base64,${btoa(captchaImage)}`} alt="图形验证码，点击刷新" />
                                ) : (
                                    <span className="px-2 text-xs">{captchaLoading ? '加载中...' : '点击加载'}</span>
                                )}
                            </button>
                        </div>
                    </Form.Item>

                    <Form.Item className="auth-form__submit">
                        <Button
                            disabled={registerWithLoading}
                            type='primary'
                            htmlType='submit'
                            size="large"
                            loading={registerWithLoading}
                        >
                            创建账号
                        </Button>
                    </Form.Item>
                </Form>
        </div>
    )
}

export default Register;
