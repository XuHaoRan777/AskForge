import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: [{
            find: '@/api/antdLowCodeSubmitApi',
            replacement: fileURLToPath(new URL('../release/src/api/antdLowCodeSubmitApi.ts', import.meta.url)),
        }],
    },
    envDir: false,
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}'],
    },
});
