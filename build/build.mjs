/* Baut alle Unterseiten: node build/build.mjs  (oder npm run build) */
import fs from 'fs';
import path from 'path';
import { ROOT, SITE, renderPage, write, SERVICES, ARTICLES, postCardFor, img } from './lib.mjs';
import { writeCms } from './cms.mjs';
import JOBS from './data/jobs.mjs';
import { jobCard, jobCount, jobsEmpty, jobSchema } from './pages/karriere.mjs';
import { beitragsVorlage } from './pages/ratgeber.mjs';

const dir = path.join(ROOT, 'build/pages');
const pages = [];
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()) {
  const mod = await import(path.join(dir, file));
  pages.push(...[].concat(mod.default));
}

const seen = new Set();
const built = [{ path: '/', html: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), name: 'Startseite' }];
for (const p of pages) {
  if (seen.has(p.path)) throw new Error(`Doppelter Pfad: ${p.path}`);
  seen.add(p.path);
  const html = renderPage(p);
  write(p.path, html);
  built.push({ path: p.path, html, name: p.crumbs[p.crumbs.length - 1][0].replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&') });
}

// Sitemap aus Startseite + allen gebauten Seiten (Rechtliches mit niedriger Priorität)
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', ...pages.filter((p) => !p.robots?.includes('noindex')).map((p) => p.path)];
const prio = (u) => (u === '/' ? '1.0' : /^\/(impressum|datenschutz)\//.test(u) ? '0.3' : u.split('/').length > 3 ? '0.7' : '0.8');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${prio(u)}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`${pages.length} Seiten gebaut, Sitemap mit ${urls.length} URLs.`);

// Admin-Bereich: Vorlagen, Feldliste, Ausgangsdaten und Bausteine mit Platzhaltern
const T = (k) => `{{${k}}}`;
const tokJob = { icon: T('icon'), category: T('category'), title: T('title'), text: T('text'), time: T('time'), place: T('place'), requirement: T('requirement'), slug: T('slug'), datePosted: T('datum') };
const tokPost = { slug: T('slug'), tag: T('tag'), title: T('title'), short: T('short') };
console.log('Admin:', writeCms(ROOT, built.filter((b) => b.path !== '/404/'), {
  standard: {
    stellen: JOBS.map((j) => ({ ...Object.fromEntries(Object.entries(j).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&') : v])), datum: '2026-11-18' })),
    beitraege: ARTICLES.map((a) => ({ ...a, eigen: false, bild: img(a.img, a.alt, { sizes: '(min-width: 1024px) 30vw, 100vw' }), bildSrc: `/assets/img/${a.img}-640.webp` })),
    leistungen: SERVICES.map((x) => ({ slug: x.slug, name: x.plain ?? x.name })),
    kontakt: { telefon: '05459 5869825', whatsapp: '05459 5869825', fax: '05459 5869826', email: 'info@pflegedienst-funk.de', strasse: 'Bahnhofstraße 33', plz: '48477', ort: 'Hörstel', von: '09:00', bis: '14:00' },
  },
  bausteine: {
    stelle: jobCard(tokJob),
    stellenAnzahl: jobCount(T('anzahl')),
    stellenLeer: jobsEmpty,
    stelleOption: `<option value="${T('title_attr')}" data-slug="${T('slug')}">${T('title')}</option>`,
    stelleSchema: JSON.stringify(jobSchema(tokJob)),
    beitrag: postCardFor(tokPost, false, false, T('bild')),
    beitragBreit: postCardFor(tokPost, true, false, T('bild')),
    beitragZeile: postCardFor(tokPost, false, true, T('bild')),
  },
  vorlagen: { beitrag: renderPage(beitragsVorlage()), 404: built.find((b) => b.path === '/404/').html },
}));
