import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const settings = loadEnv(mode, process.cwd(), '');
  const proxy = {
    '/api/v1': {
      target: settings.API_PROXY_TARGET || 'http://127.0.0.1:4001',
      changeOrigin: false,
    },
  };
  return {
    server: { proxy },
    preview: { proxy },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  };
});
