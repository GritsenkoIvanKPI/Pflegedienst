import fs from 'fs';
import path from 'path';
import { ROOT } from './lib.mjs';

const OUT = path.join(ROOT, 'public');
const SKIP = new Set(['public', 'build', 'node_modules', 'brand_assets', 'temporary screenshots', 'admin', 'cms', 'inhalte', '.git', '.github', '.vercel', 'upload', 'Pflegedients', 'Фото']);
const FILES = /\.(html|xml|txt|css|js|webp|png|jpg|jpeg|svg|ico|woff2|webmanifest)$/i;

fs.rmSync(OUT, { recursive: true, force: true });
const copy = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const src = path.join(dir, e.name);
    const rel = path.relative(ROOT, src);
    if (e.isDirectory()) {
      if (SKIP.has(rel) || rel.startsWith('backup-') || rel.startsWith('assets/img/src')) continue;
      copy(src);
    } else if (FILES.test(e.name) && !(dir === ROOT && /\.(md|mjs|json)$/.test(e.name))) {
      if (dir === ROOT && !['index.html', 'robots.txt', 'sitemap.xml'].includes(e.name) && !/\.(png|ico|svg)$/.test(e.name)) continue;
      if (dir === ROOT && e.name.endsWith('.png')) continue;
      fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
      if (e.name.endsWith('.html')) fs.writeFileSync(path.join(OUT, rel), fs.readFileSync(src, 'utf8').replace(/<!--\/?(?:cms|team|weg):[^>]*-->/g, ''));
      else fs.copyFileSync(src, path.join(OUT, rel));
    }
  }
};
copy(ROOT);
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`public/ erstellt: ${count(OUT)} Dateien.`);

const ADMIN = path.join(OUT, 'admin');
fs.mkdirSync(path.join(ADMIN, 'demo', 'vorlagen'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'build/demo/index.html'), path.join(ADMIN, 'index.html'));
fs.copyFileSync(path.join(ROOT, 'build/demo/demo.js'), path.join(ADMIN, 'demo.js'));
for (const f of ['admin.css', 'editor.css', 'editor.js', 'vorschau.css', 'vorschau.js']) fs.copyFileSync(path.join(ROOT, 'admin', f), path.join(ADMIN, f));
for (const f of ['felder.json', 'standard.json', 'bausteine.json']) fs.copyFileSync(path.join(ROOT, 'cms/daten', f), path.join(ADMIN, 'demo', f));
for (const f of fs.readdirSync(path.join(ROOT, 'cms/vorlagen'))) if (f.endsWith('.html')) fs.copyFileSync(path.join(ROOT, 'cms/vorlagen', f), path.join(ADMIN, 'demo', 'vorlagen', f));
console.log('Admin-Demo: /admin/');
