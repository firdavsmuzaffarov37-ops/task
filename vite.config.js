import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cloudTarget = env.VITE_SUPABASE_URL;

  return {
    plugins: [react()],
    server: cloudTarget
      ? {
          proxy: {
            '/api/cloud': {
              target: cloudTarget,
              changeOrigin: true,
              secure: true,
              rewrite: (path) => path.replace(/^\/api\/cloud/, ''),
            },
          },
        }
      : undefined,
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  };
});
