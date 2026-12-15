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
// personen: so viele Plätze hat die Bildfolge; fehlende Fotos zeigen „Foto folgt in Kürze“
const photos = (list, title, personen = 1) => {
  if (!list.length) return `<div class="profile__photos profile__photos--0">${EMPTY}</div>`;
  const l = list.slice(0, MAX_FOTOS);
  const n = Math.min(Math.max(l.length, personen || 1), MAX_FOTOS);
  const fig = (f, i) => `<figure${n > 1 && i === 0 ? ' class="is-active"' : ''}><img src="${esc(f.src)}" alt="${esc(f.name || title)}" width="800" height="476" loading="lazy">${f.name ? `<figcaption>${esc(f.name)}</figcaption>` : ''}</figure>`;
  const figs = l.map(fig).join('') + Array.from({ length: n - l.length }, () => `<figure class="profile__slot">${EMPTY}</figure>`).join('');
  if (n === 1) return `<div class="profile__photos profile__photos--1">${figs}</div>`;
  return `<div class="profile__photos profile__photos--slides" data-slides>${figs}<span class="profile__dots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i === 0 ? ' class="is-active"' : ''}></i>`).join('')}</span></div>`;
};
const card = (id, head, sub, text, list, personen) => `<div class="profile" id="profil-${id}" data-profile-card>${photos(list, head, personen)}<div class="profile__body"><strong class="profile__name">${esc(head)}</strong>${sub ? `<span class="profile__role">${esc(sub)}</span>` : ''}${text ? `<span class="profile__text">${esc(text)}</span>` : ''}</div></div>`;

// Kreis: eigenes Porträt, sonst erstes Foto, sonst Initialen
const avatar = (l) => {
  const src = l.avatar || l.fotos[0]?.src;
  return src
    ? `<span class="member__avatar member__avatar--photo${l.avatar ? '' : ' member__avatar--cover'}" aria-hidden="true"><img src="${esc(src)}" alt="" width="240" height="240" loading="lazy"></span>`
    : `<span class="member__avatar" aria-hidden="true">${esc(initials(l.name))}</span>`;
};
export const leitungHtml = (d) => `<ul class="quotes" role="list">${d.map((l) => `
<li class="quote-card" data-reveal><p>„${esc(l.zitat)}“</p><footer class="has-profile" data-profile><button class="profile-btn" type="button" aria-expanded="false" aria-controls="profil-${esc(l.id)}">${avatar(l)}<span class="profile-btn__text"><strong>${esc(l.name)}</strong><small>${esc(l.rolle)}</small></span><span class="profile-btn__plus">${icon('plus')}</span></button>${card(l.id, l.name, l.rolle, l.kurztext, l.fotos)}</footer></li>`).join('')}
</ul>`;

export const teamHtml = (d) => `<ul class="features features--3" role="list">${d.map((t) => `
<li class="feature has-profile" data-reveal data-profile><span class="feature__icon">${icon(t.icon)}</span><div class="feature__main"><h3><button class="profile-btn" type="button" aria-expanded="false" aria-controls="profil-${esc(t.id)}"><span class="profile-btn__text">${esc(t.titel)}</span><span class="profile-btn__plus">${icon('plus')}</span></button></h3><p>${esc(t.text)}</p></div>${card(t.id, t.titel, '', t.kurztext, t.fotos, t.personen)}</li>`).join('')}
</ul>`;
