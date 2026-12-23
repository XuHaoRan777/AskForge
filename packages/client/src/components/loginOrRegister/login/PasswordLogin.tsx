import {Button, Form, FormProps, Input} from "antd";
import {useRequest} from "ahooks";
import {useAuthStore} from "../../../hooks";
import {PasswordLoginRequest} from "@lowcode/share";
import {passWordLogin} from "../../../api/user";

function PasswordLogin() {

    const [form] = Form.useForm();

    const { login } = useAuthStore();

    const loginRules = {
        nameOrPhone: [{required: true, message: '请输入用户名'}],
        password: [{required: true, message: '请输入密码'}]
    };

    // 登录请求
    const { loading, run: loginRequest } = useRequest(
        async (params: PasswordLoginRequest) => passWordLogin(params),
        {
            manual: true,
            onSuccess: (result) => {
                login(result.data.data);
            }
        }
    );


    const onFinish: FormProps['onFinish'] = (values) => {
        loginRequest(values);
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
                initialValues={{remember: false}}
                onFinish={onFinish}
                onFinishFailed={onFinishFailed}
                autoComplete='off'
            >
                <Form.Item
                    label='用户名或手机号'
                    name='nameOrPhone'
                    rules={loginRules.nameOrPhone}
                >
                    <Input size="large" placeholder="请输入用户名" autoComplete="username" />
                </Form.Item>

                <Form.Item
                    label='密码'
                    name='password'
                    rules={loginRules.password}
                >
                    <Input.Password size="large" placeholder="请输入密码" autoComplete="current-password" />
                </Form.Item>

                <Form.Item className="auth-form__submit">
                    <Button
                        type='primary'
                        htmlType='submit'
                        size="large"
                        loading={loading}
                    >
                        登录
                    </Button>
                </Form.Item>
            </Form>
        </div>
    );
}

export default PasswordLogin;
