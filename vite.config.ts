import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Pe GitHub Pages site-ul stă la https://alexdanielc.github.io/eu-stiu/
// (și la `npm run preview`, care servește build-ul); în dezvoltare (`npm run dev`) rămâne la /.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/eu-stiu/' : '/',
  plugins: [react(), tailwindcss()],
  // `npm run dev`: modificările din documentație și teste nu mai reîncarcă pagina deschisă în browser
  server: { watch: { ignored: ['**/eustiu.md', '**/Readme.md', '**/tests/**', '**/dist/**'] } },
}));
