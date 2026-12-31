import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createApi } from './server/api.mjs';

export default defineConfig(({ mode }) => {
  const config = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    plugins: [
      react(), tailwindcss(),
      { name: 'l7-local-api', configureServer(server) {
        server.middlewares.use(createApi(config));
      } }
    ],
    server: { host: '127.0.0.1', port: 5173 }
  };
});
