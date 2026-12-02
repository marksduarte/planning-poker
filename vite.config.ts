import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona em https://<usuario>.github.io/<repo>/ qualquer que seja o nome do repo.
// O roteamento é por hash (#/sala/ID), então não há rotas que o GitHub Pages precise reescrever.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/database'] } },
    },
  },
});
