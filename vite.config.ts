import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { SWARMPAIR_PUBLIC_URL } = loadEnv(mode, '.', 'SWARMPAIR_');
  const socialImage = SWARMPAIR_PUBLIC_URL
    ? new URL('/brand/social-preview.jpg', SWARMPAIR_PUBLIC_URL).href
    : '/brand/social-preview.jpg';
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'swarmpair-social-image',
        transformIndexHtml: (html) =>
          html.replaceAll(
            'content="/brand/social-preview.jpg"',
            () => `content="${socialImage}"`,
          ),
      },
    ],
    server: { port: 5173, strictPort: false },
    build: { target: 'es2022', outDir: 'dist' },
  };
});
