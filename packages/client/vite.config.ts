import { defineConfig, loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());  // 加载环境变量

  return {
    plugins: [react(), tailwindcss()],
    server: {
      open: false,  // 启动后不自动打开浏览器
      host: '0.0.0.0',  // 真机测试 0.0.0.0
      port: env.VITE_PROT ? Number(env.VITE_PROT) : undefined,  // 可以在环境变量中配置端口
        // 以下配置在生产环境部署到OSS时用不到，仅在开发环境有效
        // hotOnly: true,  // 热更新失败时是否强制刷新
        // disableHostCheck: true,  // 禁用主机检查
        // proxy: { // 代理配置
        //   '/baseApi/': {
        //     target: env.VITE_API_BASE_SERVICE_URL,  // 低代码业务服务地址
        //     changeOrigin: true,
        //     rewrite: (path) => path.replace(/^\/baseApi/, '')
        //   }
        // }
        // '/project/apiB/': {
        //   target: env.VITE_API_B_BASE_URL,  // 业务服务B地址
        //   changeOrigin: true,
        //   rewrite: (path) => path.replace(/^\/project\/apiB/, '')
        // },
        // '/project/apiC/': {
        //   target: env.VITE_API_C_BASE_URL,  // 业务服务C地址
        //   changeOrigin: true,
        //   rewrite: (path) => path.replace(/^\/project\/apiC/, '')
        // }
      // }
    }
  };
});
