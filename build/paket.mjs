/* Upload-Paket für DomainFactory: kopiert NUR die Dateien, die auf den Server gehören, nach ./upload/
 *
 *   node build/paket.mjs               → Update (ohne admin/config.php, ohne inhalte/)
 *   node build/paket.mjs --erstinstall → zusätzlich admin/config.php (Startpasswort) für den allerersten Upload
 *
 * Bewusst eine Positivliste: .env, node_modules, Kundenfotos, Verträge usw. landen nie im Paket.
 * Auf dem Server NIE überschreiben/löschen: inhalte/ (Änderungen des Kunden) und admin/config.php (Passwort).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ZIEL = path.join(ROOT, 'upload');
const ERST = process.argv.includes('--erstinstall');

const LISTE = [
  '.htaccess', 'index.html', 'robots.txt', 'sitemap.xml',
  '404', 'admin', 'assets', 'cms', 'datenschutz', 'impressum', 'karriere', 'kontakt',
  'leistungen', 'ratgeber', 'ueber-uns',
  ...fs.readdirSync(ROOT).filter((n) => n.startsWith('pflegedienst-')),
  'inhalte/.htaccess',
];
const NIE = (rel) =>
  /(^|\/)\.DS_Store$/.test(rel) ||
  /^admin\/(sperre\.php|.*\.tmp\.php)$/.test(rel) ||
  (rel === 'admin/config.php' && !ERST);

let n = 0;
const kopieren = (rel) => {
  const quelle = path.join(ROOT, rel);
  if (!fs.existsSync(quelle) || NIE(rel)) return;
  if (fs.statSync(quelle).isDirectory()) {
    for (const k of fs.readdirSync(quelle)) kopieren(`${rel}/${k}`);
    return;
  }
  const ziel = path.join(ZIEL, rel);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  fs.copyFileSync(quelle, ziel);
  n++;
};

fs.rmSync(ZIEL, { recursive: true, force: true });
LISTE.forEach(kopieren);
fs.mkdirSync(path.join(ZIEL, 'inhalte'), { recursive: true });

console.log(`upload/: ${n} Dateien${ERST ? ' (Erstinstallation inkl. admin/config.php)' : ''}.`);
if (ERST && !fs.existsSync(path.join(ROOT, 'admin/config.php'))) console.log('ACHTUNG: admin/config.php fehlt – ohne sie ist keine Anmeldung möglich.');
if (!ERST) console.log('Hinweis: admin/config.php und inhalte/ sind nicht enthalten – auf dem Server nicht überschreiben.');
