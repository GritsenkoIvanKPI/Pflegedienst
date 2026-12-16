/* Profilkarten „Leitung“ und „Team“ (Über uns).
   Dieselbe Ausgabe erzeugt admin/team-lib.php, sobald Inhalte im Admin-Bereich gespeichert wurden –
   Änderungen am Markup immer in beiden Dateien vornehmen. */
import fs from 'fs';
import path from 'path';
import { ROOT } from './lib.mjs';

export const TEAM = JSON.parse(fs.readFileSync(path.join(ROOT, 'build/data/team.json'), 'utf8'));
// Ausgangsdaten für den Admin-Bereich
fs.writeFileSync(path.join(ROOT, 'admin/team-standard.json'), JSON.stringify(TEAM, null, 2) + '\n');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
const icon = (n) => `<svg class="icon"><use href="#i-${n}"/></svg>`;
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? '').join('');

const MAX_FOTOS = 6;
const EMPTY = `<span class="profile__empty">${icon('camera')}Foto folgt in Kürze</span>`;
/* Fotos einer Karte – werden beim Antippen groß in der Fotoansicht gezeigt (assets/js/main.js).
   Jede Folie trägt die kleine Bildunterschrift: Name (data-caption) und Funktion/Bereich (data-sub).
   personen: so viele Plätze hat die Folge; fehlende Fotos zeigen „Foto folgt in Kürze“. */
const slide = (src, alt, cap, sub) => `<figure class="profile__slide${src ? '' : ' profile__slide--empty'}" data-caption="${esc(cap)}" data-sub="${esc(sub)}">${src ? `<img src="${esc(src)}" alt="${esc(alt)}" width="1000" height="1250" loading="lazy">` : EMPTY}</figure>`;
const card = (id, slides) => `<div class="profile" id="profil-${esc(id)}" data-profile-card>${slides}</div>`;
const leitungSlides = (l) => (l.fotos.length
  ? l.fotos.slice(0, MAX_FOTOS).map((f) => slide(f.src, f.name || `${l.name}, ${l.rolle}`, f.name || l.name, l.rolle)).join('')
  : slide('', '', l.name, l.rolle));
const teamSlides = (t) => {
  const l = t.fotos.slice(0, MAX_FOTOS);
  const n = Math.min(Math.max(l.length, t.personen || 1), MAX_FOTOS);
  return l.map((f) => slide(f.src, f.name ? `${f.name} – ${t.titel}` : t.titel, f.name || t.titel, f.name ? t.titel : '')).join('')
    + Array.from({ length: n - l.length }, () => slide('', '', t.titel, '')).join('');
};
const plus = `<span class="profile-btn__plus">${icon('plus')}</span>`;

// Kreis: eigenes Porträt, sonst erstes Foto, sonst Initialen
const avatar = (l) => {
  const src = l.avatar || l.fotos[0]?.src;
  return src
    ? `<span class="member__avatar member__avatar--photo${l.avatar ? '' : ' member__avatar--cover'}" aria-hidden="true"><img src="${esc(src)}" alt="" width="240" height="240" loading="lazy"></span>`
    : `<span class="member__avatar" aria-hidden="true">${esc(initials(l.name))}</span>`;
};
export { avatar };
export const leitungCard = (l) => card(l.id, leitungSlides(l));
export const leitungHtml = (d) => `<ul class="quotes" role="list" data-profile-group>${d.map((l) => `
<li class="quote-card" data-reveal><p>„${esc(l.zitat)}“</p><footer class="has-profile" data-profile><button class="profile-btn" type="button" aria-haspopup="dialog">${avatar(l)}<span class="profile-btn__text"><strong>${esc(l.name)}</strong><small>${esc(l.rolle)}</small></span>${plus}</button>${leitungCard(l)}</footer></li>`).join('')}
</ul>`;

export const teamHtml = (d) => `<ul class="features features--3" role="list">${d.map((t) => `
<li class="feature has-profile" data-reveal data-profile><span class="feature__icon">${icon(t.icon)}</span><div class="feature__main"><h3><button class="profile-btn" type="button" aria-haspopup="dialog"><span class="profile-btn__text">${esc(t.titel)}</span>${plus}</button></h3><p>${esc(t.text)}</p></div>${card(t.id, teamSlides(t))}</li>`).join('')}
</ul>`;
