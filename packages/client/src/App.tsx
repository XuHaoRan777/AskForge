import { App as AntdApp, ConfigProvider } from 'antd';
import { useLayoutEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { bindRequestMessage } from './utils/request';

function ApplicationContent() {
  const { message } = AntdApp.useApp();
  // 请求层不能调用 Hook；在页面 effect 发起请求前接入上下文消息实例。
  useLayoutEffect(() => bindRequestMessage(message), [message]);
  return <RouterProvider router={router} />;
}

export default function App() {
  return <ConfigProvider theme={{
    token: {
      colorPrimary: '#0958d9',
      colorInfo: '#0958d9',
      colorText: '#17212f',
      colorTextSecondary: '#59697b',
      colorBorder: '#e8edf3',
      colorBgContainer: '#ffffff',
      colorBgLayout: '#ffffff',
      borderRadius: 9,
      controlHeight: 40,
      fontFamily: '"Source Sans 3", "Microsoft YaHei", sans-serif',
      fontSize: 14,
      motionDurationMid: '180ms',
    },
  }}>
    <AntdApp component={false}>
      <ApplicationContent />
    </AntdApp>
  </ConfigProvider>;
}
