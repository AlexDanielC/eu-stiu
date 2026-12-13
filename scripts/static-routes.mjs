/**
 * Rulează după `vite build`. GitHub Pages are fișier doar pentru pagina principală,
 * așa că un link direct (ex. /eu-stiu/categorii/cutremur) ar primi statusul 404.
 * Scriptul copiază dist/index.html la fiecare rută cunoscută (ex. dist/categorii/cutremur.html),
 * ca serverul să răspundă 200. Rutele necunoscute primesc dist/404.html (tot aplicația,
 * care afișează pagina „Ups! Pagina asta a fost evacuată.”), cu statusul 404 corect.
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const indexHtml = join(dist, 'index.html');

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const categories = readJson(join(root, 'src/data/categories.json'));
const lessonsDir = join(root, 'src/data/lessons');
const lessons = readdirSync(lessonsDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => readJson(join(lessonsDir, name)));

// „exerseaza” e rezervat pentru runda de scenarii a categoriei (vezi src/App.tsx)
const RESERVED_LESSON_SLUGS = ['exerseaza'];
const clash = lessons.find((lesson) => RESERVED_LESSON_SLUGS.includes(lesson.slug));
if (clash) throw new Error(`Lecția „${clash.title}” folosește un slug rezervat: ${clash.slug}`);

const routes = ['categorii', 'autentificare', 'inregistrare', 'cont', 'admin', 'exerseaza', 'plan', 'progres', 'cautare',
  'am-uitat-parola', 'parola-noua', 'confidentialitate', 'stergere-date'];
for (const category of categories) {
  routes.push(`categorii/${category.slug}`, `categorii/${category.slug}/exerseaza`);
  for (const lesson of lessons.filter((item) => item.categoryId === category.id)) {
    routes.push(`categorii/${category.slug}/${lesson.slug}`);
  }
}

for (const route of routes) {
  const target = join(dist, `${route}.html`);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(indexHtml, target);
}
copyFileSync(indexHtml, join(dist, '404.html'));

console.log(`static-routes: ${routes.length} rute + 404.html create în dist/`);
