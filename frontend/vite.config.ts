import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const { BACKEND_URL } = loadEnv(mode, import.meta.dirname, '');
  const proxy = BACKEND_URL ? { '/api': { target: BACKEND_URL } } : undefined;
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
  };
});
