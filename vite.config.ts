import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const apiOrigin = process.env.VITE_API_ORIGIN ?? 'http://localhost:5156';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': {
        target: apiOrigin,
        changeOrigin: true,
        secure: false,
      },
      '/courses': {
        target: apiOrigin,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
