import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { validarUrlApi } from './src/config/validar-url-api.js';

export default defineConfig(({ command, mode }) => {
  // Sprint 6: la publicación falla si la dirección de la API no es válida.
  if (command === 'build') {
    const entorno = loadEnv(mode, process.cwd(), 'VITE_');
    validarUrlApi({
      url: entorno.VITE_API_URL,
      enVercel: Boolean(process.env.VERCEL),
    });
  }

  return {
    plugins: [react()],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js',
      include: ['src/**/*.test.{js,jsx}'],
    },
  };
});
