import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Pe GitHub Pages site-ul stă la https://alexdanielc.github.io/eu-stiu/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/eu-stiu/' : '/',
  plugins: [react(), tailwindcss()],
}));
