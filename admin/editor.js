/* Seiten-Editor: links Seiten und Bereiche, Mitte Felder, rechts Vorschau des Entwurfs.
   Jede Änderung wird nach kurzer Pause als Entwurf gespeichert (admin/api.php) und erst mit „Veröffentlichen“ online gestellt. */
'use strict';

const API = '/admin/api.php';
const CSRF = document.body.dataset.csrf;
const DEMO = window.FunkDemo || null; // Vercel-Demo ohne PHP (build/demo/demo.js)
const GRUPPEN = ['Startseite', 'Leistungen', 'Einsatzgebiete', 'Über uns', 'Ratgeber', 'Karriere', 'Kontakt', 'Rechtliches'];
const SYMBOLE = { stetho: 'Стетоскоп', hands: 'Руки', clipboard: 'Планшет', heart: 'Серце', home: 'Будинок', users: 'Люди', bandage: 'Пластир', pill: 'Таблетка', award: 'Нагорода', shield: 'Щит', cap: 'Академічна шапка', handshake: 'Рукостискання', swap: 'Заміна', leg: 'Нога', route: 'Маршрут', clock: 'Годинник', calendar: 'Календар' };
/* Інтерфейс українською; тексти сайту лишаються німецькими */
const GRUPPE_UK = { Startseite: 'Головна', Leistungen: 'Послуги', Einsatzgebiete: 'Міста', 'Über uns': 'Про нас', Ratgeber: 'Блог (Ratgeber)', Karriere: 'Кар’єра', Kontakt: 'Контакти', Rechtliches: 'Юридичні сторінки' };
const LABEL_UK = { Hauptüberschrift: 'Головний заголовок', Überschrift: 'Заголовок', Zwischenüberschrift: 'Підзаголовок', Text: 'Текст', Listenpunkt: 'Пункт списку', Bezeichnung: 'Назва', Angabe: 'Значення', Bildunterschrift: 'Підпис до фото', Zitat: 'Цитата', Tabellenzelle: 'Клітинка таблиці', Tabellenkopf: 'Заголовок таблиці', Feldbeschriftung: 'Підпис поля форми', Gruppenüberschrift: 'Заголовок групи', Frage: 'Питання', 'Link / Button': 'Посилання / кнопка', Button: 'Кнопка', 'Hervorgehobener Text': 'Виділений текст', 'Kleiner Text': 'Дрібний текст', Kurztext: 'Короткий текст', Datum: 'Дата', Tabellentitel: 'Назва таблиці', Bild: 'Зображення' };
const label = (l) => (l.endsWith(' (Teil)') ? `${LABEL_UK[l.slice(0, -7)] || l.slice(0, -7)} (частина)` : LABEL_UK[l] || l);
const ABSCHNITT_UK = { 'Seitenanfang: Titel und Einleitung': 'Початок сторінки: заголовок і вступ', 'Kopfbereich und Menü (auf allen Seiten)': 'Шапка і меню (на всіх сторінках)', 'Menü auf dem Handy (auf allen Seiten)': 'Меню на телефоні (на всіх сторінках)', 'Fußbereich (auf allen Seiten)': 'Підвал сайту (на всіх сторінках)', 'Weitere Elemente (auf allen Seiten)': 'Інші елементи (на всіх сторінках)', 'Weitere Inhalte': 'Інший вміст' };
const abschnittName = (n) => ABSCHNITT_UK[n] || (n.startsWith('Kontaktbereich: ') ? 'Блок контактів: ' + n.slice(16) : n);
const KONTAKT = [
  ['telefon', 'Телефон', 'tel', 'напр. 05459 5869825'],
  ['whatsapp', 'Номер WhatsApp', 'tel', 'Для кнопки WhatsApp. Має бути мобільний номер або номер WhatsApp Business.'],
  ['fax', 'Факс', 'tel', ''],
  ['email', 'Електронна пошта', 'email', ''],
  ['strasse', 'Вулиця і номер будинку', 'text', ''],
  ['plz', 'Поштовий індекс', 'text', '5 цифр'],
  ['ort', 'Місто', 'text', ''],
  ['von', 'Офіс працює з', 'time', ''],
  ['bis', 'Офіс працює до', 'time', ''],
];
const KONTAKT_PRUEF = {
  whatsapp: /^\+?[0-9][0-9 /()-]{5,24}$/, telefon: /^\+?[0-9][0-9 /()-]{5,24}$/, fax: /^\+?[0-9][0-9 /()-]{5,24}$/, email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i,
  strasse: /^.{3,60}$/, plz: /^\d{5}$/, ort: /^.{2,40}$/, von: /^([01]\d|2[0-3]):[0-5]\d$/, bis: /^([01]\d|2[0-3]):[0-5]\d$/,
};

let F, STD, E, LIVE, SERVER;           // Feldliste, Ausgangsdaten, Entwurf (lokal), veröffentlicht, Entwurf laut Server
const FELD = new Map();                 // Schlüssel → { feld, ort: {seite|global, abschnitt} }
let ansicht = { art: 'seite', pfad: '/' };
let vorschauPfad = '/';

/* ---------- Hilfen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, attrs = {}, ...kinder) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== 'string') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kinder.flat()) if (c != null && c !== false) n.append(c);
  return n;
}
const klon = (x) => JSON.parse(JSON.stringify(x));
const dekodieren = (html) => { const t = document.createElement('textarea'); t.innerHTML = html; return t.value; };
const klartext = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.replace(/\s+/g, ' ').trim(); };
const heute = () => new Date().toISOString().slice(0, 10);
// українські форми множини: [1 зміна, 2 зміни, 5 змін]
const zahl = (n, [eins, wenige, viele]) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? eins : a >= 2 && a <= 4 && (b < 12 || b > 14) ? wenige : viele}`; };

function toast(text, fehler = false) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('ed-toast--fehler', fehler);
  t.classList.add('ed-toast--zeigen');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('ed-toast--zeigen'), fehler ? 6000 : 3200);
}
function frage(text, ja = 'OK') {
  const d = $('#frage');
  $('#frage-text').textContent = text;
  $('#frage-ja').textContent = ja;
  d.showModal();
  return new Promise((ok) => {
    const fertig = (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); d.removeEventListener('click', fertig); ok(b.value === 'ja'); };
    d.addEventListener('click', fertig);
    d.addEventListener('cancel', () => ok(false), { once: true });
  });
}
async function api(aktion, body, istDatei = false) {
  if (DEMO) return DEMO.api(aktion, body);
  const r = await fetch(`${API}?aktion=${aktion}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: istDatei ? { 'X-CSRF': CSRF } : { 'X-CSRF': CSRF, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : istDatei ? body : JSON.stringify(body),
    credentials: 'same-origin',
  });
  let d = {};
  try { d = await r.json(); } catch { /* leer */ }
  if (d.abgemeldet) { location.href = '/admin/'; throw new Error('abgemeldet'); }
  if (!r.ok) throw new Error(d.fehler || 'Сталася помилка.');
  return d;
}

/* ---------- Speichern ---------- */
let version = 0, gespeichert = 0, laeuft = false, neuLaden = false;
function geaendert(vorschauNeu = false) {
  version++;
  if (vorschauNeu) neuLaden = true;
  status();
  clearTimeout(geaendert.t);
  geaendert.t = setTimeout(speichern, 700);
}
async function speichern() {
  if (laeuft) { geaendert.t = setTimeout(speichern, 400); return; }
  laeuft = true;
  const v = version;
  status();
  try {
    const r = await api('speichern', E);
    SERVER = r.entwurf;
    gespeichert = v;
    if (v === version) {
      // vom Server vergebene Adressen (Beiträge, Stellen) übernehmen
      if (r.entwurf.beitraege) E.beitraege = mischen(E.beitraege, r.entwurf.beitraege);
      if (r.entwurf.stellen) E.stellen = r.entwurf.stellen.map((s, i) => ({ ...(E.stellen?.[i] || {}), ...s }));
      if (ansicht.art === 'beitrag') {
        const b = E.beitraege?.[ansicht.index];
        if (b?.eigen && b.slug) { vorschau(`/ratgeber/${b.slug}/`); const a = $('#beitrag-adresse'); if (a) a.textContent = `Адреса: /ratgeber/${b.slug}/`; }
      }
    }
    if (neuLaden) { neuLaden = false; vorschauNeuLaden(); }
  } catch (e) {
    if (e.message !== 'abgemeldet') toast(e.message, true);
  } finally {
    laeuft = false;
    status();
  }
}
function mischen(lokal, server) {
  // eigene Beiträge bekommen die vom Server vergebene Adresse (folgt dem Titel, solange der Beitrag nie online war)
  lokal.forEach((b, i) => { if (b.eigen && server[i]?.eigen) b.slug = server[i].slug; });
  return lokal;
}
window.addEventListener('beforeunload', (e) => { if (version !== gespeichert) e.preventDefault(); });

function aenderungen() {
  const s = SERVER || {}, l = LIVE || {};
  let n = 0;
  for (const t of ['texte', 'bilder', 'meta', 'kontakt']) {
    const a = s[t] || {}, b = l[t] || {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) n++;
  }
  for (const t of ['stellen', 'beitraege']) if (JSON.stringify(s[t] ?? null) !== JSON.stringify(l[t] ?? null)) n++;
  if (JSON.stringify(s.leistungen_aus || []) !== JSON.stringify(l.leistungen_aus || [])) n++;
  return n;
}
function status() {
  const s = $('#status');
  const n = aenderungen();
  const offen = version !== gespeichert || laeuft;
  s.className = 'ed-status' + (offen ? ' ed-status--speichert' : n ? ' ed-status--entwurf' : ' ed-status--live');
  s.textContent = offen ? 'Зберігається …' : n ? `Збережено · неопублікованих змін: ${n}` : 'Усе опубліковано';
  $('#veroeffentlichen').disabled = offen || !n;
  $('#verwerfen').disabled = offen || !n;
}

/* ---------- Vorschau ---------- */
const frame = $('#frame');
let geraet = 'desktop';
function vorschau(pfad) {
  if (!pfad) return;
  vorschauPfad = pfad;
  $('#vorschau-pfad').textContent = pfad;
  const url = pfad + '?vorschau=1';
  if (frame.dataset.url !== url) { frame.dataset.url = url; laden(); }
}
function laden() {
  if (DEMO) DEMO.html(vorschauPfad).then((html) => { frame.srcdoc = html; }).catch((e) => toast(e.message, true));
  else frame.src = frame.dataset.url;
}
function vorschauNeuLaden() {
  let y = 0;
  try { y = frame.contentWindow.scrollY; } catch { /* leer */ }
  frame.dataset.y = y;
  laden();
}
frame.addEventListener('load', () => {
  const y = +frame.dataset.y || 0;
  frame.dataset.y = 0;
  senden({ typ: 'alle', texte: E?.texte || {}, bilder: E?.bilder || {}, y });
});
function senden(m) { try { frame.contentWindow.postMessage(m, location.origin); } catch { /* leer */ } }
function groesse() {
  const r = $('#rahmen');
  const breite = geraet === 'handy' ? 390 : 1280;
  const f = Math.min(1, (r.clientWidth - (geraet === 'handy' ? 24 : 0)) / breite);
  frame.style.width = breite + 'px';
  frame.style.height = (r.clientHeight / f) + 'px';
  frame.style.transform = `scale(${f})`;
  r.dataset.geraet = geraet;
}
new ResizeObserver(groesse).observe($('#rahmen'));
$$('[data-geraet]').forEach((b) => b.addEventListener('click', () => {
  geraet = b.dataset.geraet;
  $$('[data-geraet]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  groesse();
}));
$('#neu-laden').addEventListener('click', vorschauNeuLaden);

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
  const m = e.data || {};
  if (m.typ === 'klick' && m.k) zuFeld(m.k);
  if (m.typ === 'link' && m.href) {
    const pfad = m.href.split(/[?#]/)[0];
    if (F.seiten.some((s) => s.pfad === pfad)) zeigen({ art: 'seite', pfad });
    else if (/^\/ratgeber\/[a-z0-9-]+\/$/.test(pfad)) zeigen({ art: 'beitrag', slug: pfad.split('/')[2] });
  }
});

/* ---------- Navigation ---------- */
function navBauen() {
  const liste = $('#nav-liste');
  liste.replaceChildren();
  const knopf = (text, ziel, extra = '') => el('button', {
    type: 'button', class: 'ed-nav__punkt', 'data-ziel': JSON.stringify(ziel),
    onclick: () => { zeigen(ziel); document.body.classList.remove('nav-offen'); },
  }, el('span', { text }), extra ? el('small', { text: extra }) : null);
  const gruppe = (titel, offen, ...punkte) => el('details', { class: 'ed-nav__gruppe', open: offen }, el('summary', { text: titel }), ...punkte);

  liste.append(el('div', { class: 'ed-nav__einzeln' }, knopf('Огляд: що можна зробити', { art: 'start' })));
  liste.append(gruppe('Блог і вакансії', true,
    knopf('Блог: статті', { art: 'beitraege' }, 'написати нову, змінити, видалити'),
    knopf('Вакансії', { art: 'stellen' }, 'додати, змінити, видалити'),
  ));
  liste.append(gruppe('Загальне', true,
    knopf('Контактні дані', { art: 'kontakt' }, 'Телефон, e-mail, адреса'),
    knopf('На всіх сторінках', { art: 'global' }, 'Шапка, меню, контакти, підвал'),
  ));
  liste.append(gruppe('Керування', true,
    knopf('Послуги', { art: 'leistungen' }, 'показати або приховати'),
    el('a', { class: 'ed-nav__punkt', href: '/admin/team.php', onclick: DEMO ? (e) => { e.preventDefault(); toast('«Керівництво і команда» (завантаження фото) у демо недоступне.'); } : null }, el('span', { text: 'Керівництво і команда' }), el('small', { text: 'Фото та імена' })),
  ));
  const aus = new Set((E.leistungen_aus || []).map((s) => `/leistungen/${s}/`));
  liste.append(el('p', { class: 'ed-nav__zwischen', text: 'Тексти й фото сторінок' }));
  for (const g of GRUPPEN) {
    const seiten = F.seiten.filter((s) => s.gruppe === g);
    if (!seiten.length) continue;
    if (seiten.length === 1 && seiten[0].name === g) { liste.append(el('div', { class: 'ed-nav__einzeln' }, knopf(GRUPPE_UK[g] || g, { art: 'seite', pfad: seiten[0].pfad }))); continue; }
    liste.append(gruppe(GRUPPE_UK[g] || g, false, ...seiten.map((s) => knopf(s.name, { art: 'seite', pfad: s.pfad }, aus.has(s.pfad) ? 'приховано' : ''))));
  }
  navMarkieren();
}
function navMarkieren() {
  const z = JSON.stringify(ansicht.art === 'beitrag' ? { art: 'beitraege' } : { art: ansicht.art, ...(ansicht.pfad ? { pfad: ansicht.pfad } : {}) });
  $$('.ed-nav__punkt[data-ziel]').forEach((b) => {
    const an = b.dataset.ziel === z;
    b.classList.toggle('ist-aktiv', an);
    if (an) { const d = b.closest('details'); if (d) d.open = true; b.setAttribute('aria-current', 'page'); } else b.removeAttribute('aria-current');
  });
}

/* ---------- Ansichten ---------- */
function zeigen(z, ohneVerlauf = false) {
  ansicht = z;
  const main = $('#bearbeiten');
  main.replaceChildren();
  main.scrollTop = 0;
  const art = { start: startAnsicht, seite: seiteAnsicht, global: globalAnsicht, kontakt: kontaktAnsicht, leistungen: leistungenAnsicht, stellen: stellenAnsicht, beitraege: beitraegeAnsicht, beitrag: beitragAnsicht, suche: sucheAnsicht }[z.art] || seiteAnsicht;
  art(main, z);
  navMarkieren();
  if (!ohneVerlauf) history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(z)));
}
const kopf = (titel, text, ...extra) => el('header', { class: 'ed-titel' },
  el('button', { type: 'button', class: 'ed-titel__nav', onclick: () => document.body.classList.add('nav-offen') }, 'Сторінки й розділи'),
  el('h1', { text: titel }), text ? el('p', { text }) : null, ...extra);

function seiteAnsicht(main, z) {
  const s = F.seiten.find((x) => x.pfad === z.pfad) || F.seiten[0];
  const aus = (E.leistungen_aus || []).some((x) => s.pfad === `/leistungen/${x}/`);
  main.append(kopf(s.name === s.gruppe && GRUPPE_UK[s.name] ? GRUPPE_UK[s.name] : s.name, `Адреса: pflegedienst-funk.de${s.pfad} — розгорніть розділ, клацніть по тексту й змініть його. Структура й дизайн не змінюються.`,
    aus ? el('p', { class: 'ed-warnung', text: 'Цю послугу приховано, відвідувачі її не бачать.' }) : null));
  // Kurzlink oben: списки статей/вакансій редагуються не тут, а в окремих розділах
  const blog = s.pfad === '/' || s.pfad.startsWith('/ratgeber/');
  const jobs = s.pfad.startsWith('/karriere/');
  if (blog) main.append(sprung('Статті блогу', s.pfad === '/' ? 'Картки блогу на головній автоматично показують найновіші статті.' : 'Нову статтю, зміну чи видалення статті робите в розділі «Блог: статті». Тут — лише тексти цієї сторінки.', 'Відкрити статті блогу', { art: 'beitraege' }));
  if (jobs) main.append(sprung('Вакансії', 'Додати, змінити чи видалити вакансію можна в розділі «Вакансії». Тут — лише тексти цієї сторінки.', 'Відкрити вакансії', { art: 'stellen' }));
  if (s.pfad === '/ueber-uns/') main.append(sprung('Керівництво і команда', 'Фото та імена людей змінюються на окремій сторінці.', 'Відкрити', null, '/admin/team.php'));
  main.append(googleBox(s));
  s.abschnitte.forEach((a, i) => main.append(abschnitt(a, i === 0)));
  vorschau(s.pfad);
}
function sprung(titel, text, knopfText, ziel, href) {
  const k = href
    ? el('a', { class: 'ed-knopf', href, text: knopfText, onclick: DEMO ? (e) => { e.preventDefault(); toast('«Керівництво і команда» (завантаження фото) у демо недоступне.'); } : null })
    : el('button', { type: 'button', class: 'ed-knopf', text: knopfText, onclick: () => zeigen(ziel) });
  return el('div', { class: 'ed-sprung' }, el('div', {}, el('strong', { text: titel }), el('p', { text })), k);
}

/* Стартовий екран: великі кнопки для найчастіших дій */
function startAnsicht(main) {
  main.append(kopf('Що бажаєте зробити?', 'Оберіть дію. Усі зміни спершу зберігаються як чернетка — у перегляді видно, як це виглядатиме. Відвідувачі побачать зміни після кнопки «Опублікувати» вгорі.'));
  const plitka = (titel, text, ziel, href) => el(href ? 'a' : 'button', {
    type: href ? null : 'button', href: href || null, class: 'ed-plitka',
    onclick: href ? (DEMO ? (e) => { e.preventDefault(); toast('«Керівництво і команда» (завантаження фото) у демо недоступне.'); } : null) : () => zeigen(ziel),
  }, el('strong', { text: titel }), el('span', { text }));
  main.append(el('div', { class: 'ed-plitki' },
    plitka('Написати статтю в блог', 'Нова стаття, зміна чи видалення статей', { art: 'beitraege' }),
    plitka('Вакансії', 'Додати, змінити або видалити вакансію', { art: 'stellen' }),
    plitka('Тексти й фото сторінок', 'Будь-який текст чи зображення на сайті', { art: 'seite', pfad: '/' }),
    plitka('Контактні дані', 'Телефон, WhatsApp, e-mail, адреса, години', { art: 'kontakt' }),
    plitka('Послуги', 'Показати або приховати послугу', { art: 'leistungen' }),
    plitka('Керівництво і команда', 'Фото та імена співробітників', null, '/admin/team.php')));
  main.append(el('p', { class: 'ed-info', text: 'Порада: у перегляді праворуч можна просто клацнути на будь-який текст або фото — відповідне поле відкриється ліворуч. Шукати текст можна в полі пошуку в меню.' }));
  vorschau('/');
}

function globalAnsicht(main) {
  main.append(kopf('На всіх сторінках', 'Ці блоки є на кожній сторінці. Зміна тут діє всюди.'));
  F.global.forEach((a, i) => main.append(abschnitt(a, i === 0)));
  vorschau(vorschauPfad || '/');
}

function googleBox(s) {
  const m = (E.meta ||= {})[s.pfad] || {};
  const stdT = dekodieren(s.titel || ''), stdB = dekodieren(s.beschreibung || '');
  const vorschauG = el('div', { class: 'ed-google' }, el('span', { class: 'ed-google__url', text: 'pflegedienst-funk.de' + s.pfad }), el('strong', {}), el('p', {}));
  const aktual = () => {
    const t = (E.meta[s.pfad]?.titel || stdT), b = (E.meta[s.pfad]?.beschreibung || stdB);
    vorschauG.querySelector('strong').textContent = t.length > 62 ? t.slice(0, 60) + ' …' : t;
    vorschauG.querySelector('p').textContent = b.length > 160 ? b.slice(0, 157) + ' …' : b;
  };
  const eingabe = (n, label, std, max, zeilen) => {
    const f = el(zeilen ? 'textarea' : 'input', { value: m[n] || std, maxlength: max + 30, rows: zeilen || undefined, class: 'ed-eingabe' });
    if (zeilen) f.value = m[n] || std;
    const zaehler = el('small', { class: 'ed-zaehler' });
    const z = () => { zaehler.textContent = `${f.value.length} / ${max} символів`; zaehler.classList.toggle('ist-lang', f.value.length > max); };
    f.addEventListener('input', () => {
      const v = f.value.trim();
      const neu = { ...(E.meta[s.pfad] || {}) };
      if (!v || v === std) delete neu[n]; else neu[n] = v;
      if (Object.keys(neu).length) E.meta[s.pfad] = neu; else delete E.meta[s.pfad];
      z(); aktual(); geaendert();
    });
    z();
    return el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: label }), f, zaehler);
  };
  const d = el('details', { class: 'ed-abschnitt ed-abschnitt--google' },
    el('summary', {}, el('span', { text: 'Дані для Google' }), el('small', { text: 'Заголовок і опис у пошуку' })),
    el('div', { class: 'ed-abschnitt__inhalt' },
      vorschauG,
      eingabe('titel', 'Заголовок сторінки', stdT, 60),
      eingabe('beschreibung', 'Опис', stdB, 160, 3),
      el('p', { class: 'ed-info', text: 'Оптимально: 50–60 символів у заголовку і 120–160 в описі. Пишіть німецькою. У Google зміни з’являються через кілька днів.' })));
  aktual();
  return d;
}

function abschnitt(a, offen) {
  const anzahl = a.felder.filter((f) => istGeaendert(f)).length;
  const d = el('details', { class: 'ed-abschnitt', open: offen, 'data-abschnitt': a.id, 'data-felder': a.felder.map((f) => f.k).join(',') },
    el('summary', {}, el('span', { text: abschnittName(a.name) }), el('small', { text: zahl(a.felder.length, ['поле', 'поля', 'полів']) + (anzahl ? ` · змінено: ${anzahl}` : '') })));
  const inhalt = el('div', { class: 'ed-abschnitt__inhalt' });
  // Felder erst beim Aufklappen erzeugen (lange Seiten bleiben schnell)
  const fuellen = () => { if (!inhalt.childElementCount) a.felder.forEach((f) => inhalt.append(f.typ === 'bild' ? bildFeld(f) : textFeld(f))); };
  if (offen) fuellen();
  d.fuellen = fuellen;
  d.addEventListener('toggle', () => { if (d.open) fuellen(); });
  d.append(inhalt);
  return d;
}
function istGeaendert(f) { return f.typ === 'bild' ? !!E.bilder?.[f.k] : E.texte?.[f.k] != null && E.texte[f.k] !== f.std; }

const KONTAKT_MUSTER = () => [STD.kontakt.telefon, STD.kontakt.telefon.replace(' ', '&nbsp;'), STD.kontakt.email, STD.kontakt.strasse.replace(' ', '&nbsp;'), STD.kontakt.strasse];
function textFeld(f) {
  const wert = E.texte?.[f.k] ?? f.std;
  const tag = f.tag;
  const box = el('div', {
    class: `ed-text ed-text--${/^h[1-3]$/.test(tag) ? tag : 'normal'}`, contenteditable: 'true', role: 'textbox',
    'aria-label': label(f.label), spellcheck: 'true', lang: 'de', 'data-k': f.k, html: wert,
  });
  const zurueck = el('button', { type: 'button', class: 'ed-klein', text: 'Повернути оригінал', hidden: wert === f.std });
  const wrap = el('div', { class: 'ed-feld' + (wert !== f.std ? ' ist-geaendert' : ''), 'data-k': f.k },
    el('div', { class: 'ed-feld__kopf' },
      el('span', { class: 'ed-feld__label', text: label(f.label) }),
      f.seiten > 1 ? el('span', { class: 'ed-feld__info', text: `діє на ${zahl(f.seiten, ['сторінці', 'сторінках', 'сторінках'])}` }) : null,
      zurueck),
    box,
    KONTAKT_MUSTER().some((x) => f.std.includes(x)) ? el('small', { class: 'ed-feld__hinweis', text: 'Містить контактні дані. Телефон, e-mail і адресу краще змінювати в одному місці — у розділі «Контактні дані».' }) : null);
  box.addEventListener('input', () => {
    let html = box.innerHTML.replace(/<br>$/, '');
    if (html === f.std) delete E.texte[f.k]; else E.texte[f.k] = html;
    wrap.classList.toggle('ist-geaendert', html !== f.std);
    zurueck.hidden = html === f.std;
    senden({ typ: 'text', k: f.k, html: html || f.std });
    geaendert();
  });
  box.addEventListener('focus', () => { senden({ typ: 'zeige', k: f.k }); werkzeug(box, tag); });
  box.addEventListener('blur', () => setTimeout(() => { if (!$('.ed-werkzeug')?.contains(document.activeElement)) werkzeug(null); }, 150));
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey && !/^(a|button|h\d|summary|dt|label)$/.test(tag)) document.execCommand('insertLineBreak'); }
  });
  box.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s*\n\s*/g, ' ')); });
  zurueck.addEventListener('click', () => { box.innerHTML = f.std; box.dispatchEvent(new Event('input')); });
  return wrap;
}

/* kleine Werkzeugleiste über dem aktiven Textfeld */
const leiste = el('div', { class: 'ed-werkzeug', role: 'toolbar', 'aria-label': 'Форматування тексту', hidden: true },
  el('button', { type: 'button', 'data-befehl': 'fett', title: 'Жирний', html: '<b>Ж</b>' }),
  el('button', { type: 'button', 'data-befehl': 'hervor', title: 'Виділити (кольором/курсивом)', html: '<em>Виділити</em>' }),
  el('button', { type: 'button', 'data-befehl': 'link', title: 'Додати посилання', text: 'Посилання' }),
  el('button', { type: 'button', 'data-befehl': 'ohne', title: 'Прибрати форматування', text: 'Очистити' }));
document.body.append(leiste);
let aktivBox = null;
function werkzeug(box, tag) {
  aktivBox = box;
  if (!box || box.classList.contains('ed-rich')) { leiste.hidden = true; return; }
  leiste.hidden = false;
  leiste.querySelector('[data-befehl=link]').hidden = tag === 'a' || tag === 'button' || tag === 'summary';
  const r = box.getBoundingClientRect();
  leiste.style.top = `${window.scrollY + r.top - 44}px`;
  leiste.style.left = `${r.left}px`;
}
leiste.addEventListener('mousedown', (e) => e.preventDefault());
leiste.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || !aktivBox) return;
  formatieren(b.dataset.befehl, aktivBox);
});
async function formatieren(befehl, box) {
  box.focus();
  if (befehl === 'fett') document.execCommand('bold');
  if (befehl === 'ohne') { document.execCommand('removeFormat'); document.execCommand('unlink'); }
  if (befehl === 'hervor') {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) { toast('Спочатку виділіть текст, який треба підсвітити.'); return; }
    const r = sel.getRangeAt(0);
    const em = document.createElement('em');
    em.append(r.extractContents());
    r.insertNode(em);
    sel.removeAllRanges();
  }
  if (befehl === 'link') {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) { toast('Спочатку виділіть текст, який має стати посиланням.'); return; }
    const r = sel.getRangeAt(0).cloneRange();
    const ziel = await linkFragen();
    if (!ziel) return;
    box.focus();
    sel.removeAllRanges(); sel.addRange(r);
    document.execCommand('createLink', false, ziel);
  }
  box.dispatchEvent(new Event('input'));
}
function linkFragen() {
  const d = el('dialog', { class: 'ed-dialog' },
    el('h2', { text: 'Додати посилання' }),
    el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: 'Куди веде' }),
      el('input', { class: 'ed-eingabe', list: 'ed-seitenliste', placeholder: '/kontakt/ або https://…' }),
      el('small', { class: 'ed-feld__hinweis', text: 'Сторінка цього сайту (напр. /kontakt/), інтернет-адреса, tel:05459… або mailto:…' })),
    el('datalist', { id: 'ed-seitenliste' }, ...F.seiten.map((s) => el('option', { value: s.pfad, text: s.name }))),
    el('div', { class: 'ed-dialog__knoepfe' }, el('button', { type: 'button', class: 'leise', value: '', text: 'Скасувати' }), el('button', { type: 'button', value: 'ok', text: 'Додати посилання' })));
  document.body.append(d);
  d.showModal();
  return new Promise((ok) => {
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      let v = d.querySelector('input').value.trim();
      if (v && !/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v)) v = /^[\w.-]+\.[a-z]{2,}/i.test(v) ? 'https://' + v : '/' + v.replace(/^\/*/, '');
      d.close(); d.remove();
      ok(b.value === 'ok' ? v : '');
    });
    d.addEventListener('cancel', () => { d.remove(); ok(''); });
    d.querySelector('input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); d.querySelector('[value=ok]').click(); } });
  });
}

async function hochladen(datei) {
  const fd = new FormData();
  fd.append('bild', datei);
  toast('Зображення завантажується …');
  return api('bild', fd, true);
}
function bildWaehlen(fertig) {
  const i = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  document.body.append(i);
  i.addEventListener('change', async () => {
    const d = i.files[0];
    i.remove();
    if (!d) return;
    if (d.size > 12 * 1024 * 1024) { toast('Зображення більше за 12 МБ.', true); return; }
    try { const r = await hochladen(d); toast('Зображення завантажено.'); fertig(r); } catch (e) { toast(e.message, true); }
  });
  i.click();
}
function bildFeld(f) {
  const b = () => E.bilder?.[f.k] || {};
  const bild = el('img', { alt: '', src: b().src || f.std, class: 'ed-bild__vorschau' });
  const alt = el('input', { class: 'ed-eingabe', value: b().alt ?? f.alt ?? '', maxlength: 200 });
  const zurueck = el('button', { type: 'button', class: 'ed-klein', text: 'Повернути оригінал', hidden: !E.bilder?.[f.k] });
  const wrap = el('div', { class: 'ed-feld ed-bild' + (E.bilder?.[f.k] ? ' ist-geaendert' : ''), 'data-k': f.k },
    bild,
    el('div', { class: 'ed-bild__text' },
      el('div', { class: 'ed-feld__kopf' }, el('span', { class: 'ed-feld__label', text: 'Зображення' }), f.seiten > 1 ? el('span', { class: 'ed-feld__info', text: `діє на ${zahl(f.seiten, ['сторінці', 'сторінках', 'сторінках'])}` }) : null, zurueck),
      el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: 'Замінити зображення', onclick: () => bildWaehlen((r) => {
        E.bilder[f.k] = { ...b(), src: r.src, w: r.w, h: r.h };
        bild.src = r.src; aktual(); senden({ typ: 'bild', k: f.k, src: r.src, alt: alt.value }); geaendert();
      }) }),
      el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: 'Опис зображення (німецькою)' }), alt,
        el('small', { class: 'ed-feld__hinweis', text: 'Що зображено? Важливо для Google і для людей з поганим зором.' })),
      el('small', { class: 'ed-feld__hinweis', text: `Рекомендовано: фото того ж формату, що й нинішнє${f.w && f.h ? (f.w > f.h * 1.1 ? ' (горизонтальне)' : f.h > f.w * 1.1 ? ' (вертикальне)' : ' (приблизно квадратне)') : ''}, щонайменше 1200 пікселів завширшки. Людей — ближче до центру, щоб нічого не обрізалося.` })));
  const aktual = () => {
    const n = b();
    if (!n.src && !(n.alt && n.alt !== f.alt)) delete E.bilder[f.k];
    wrap.classList.toggle('ist-geaendert', !!E.bilder[f.k]);
    zurueck.hidden = !E.bilder[f.k];
  };
  alt.addEventListener('input', () => {
    E.bilder[f.k] = { ...b(), alt: alt.value };
    aktual(); senden({ typ: 'bild', k: f.k, alt: alt.value }); geaendert();
  });
  zurueck.addEventListener('click', () => {
    delete E.bilder[f.k];
    bild.src = f.std; alt.value = f.alt || '';
    aktual(); geaendert(true);
  });
  bild.addEventListener('click', () => senden({ typ: 'zeige', k: f.k }));
  return wrap;
}

/* Feld zu einem Klick in der Vorschau finden und öffnen */
function zuFeld(k) {
  const info = FELD.get(k);
  if (!info) return;
  let feld = $(`.ed-feld[data-k="${k}"]`);
  if (!feld) {
    const hier = ansicht.art === 'seite' && F.seiten.find((s) => s.pfad === ansicht.pfad)?.abschnitte.some((a) => a.felder.some((f) => f.k === k));
    if (!hier) zeigen(info.global ? { art: 'global' } : { art: 'seite', pfad: info.pfad });
    const d = $$('[data-felder]').find((x) => x.dataset.felder.split(',').includes(k));
    if (d) { d.open = true; d.fuellen?.(); }
    feld = $(`.ed-feld[data-k="${k}"]`);
  } else {
    const d = feld.closest('details');
    if (d) d.open = true;
  }
  if (!feld) return;
  document.body.dataset.zeige = 'bearbeiten';
  feld.scrollIntoView({ block: 'center', behavior: 'smooth' });
  feld.classList.remove('ist-blinkend'); void feld.offsetWidth; feld.classList.add('ist-blinkend');
  const box = feld.querySelector('[contenteditable], input');
  if (box) setTimeout(() => box.focus({ preventScroll: true }), 300);
}

/* ---------- Kontaktdaten ---------- */
function kontaktAnsicht(main) {
  main.append(kopf('Контактні дані', 'Ці дані автоматично змінюються на всіх сторінках: у шапці, блоці контактів, підвалі, на сторінці «Kontakt» і в даних для Google.'));
  E.kontakt ||= {};
  const box = el('div', { class: 'ed-karte' });
  for (const [n, label, typ, hilfe] of KONTAKT) {
    const f = el('input', { class: 'ed-eingabe', type: typ, value: E.kontakt[n] || STD.kontakt[n], autocomplete: 'off' });
    const fehler = el('small', { class: 'ed-feld__fehler', hidden: true, text: 'Перевірте це значення. Його буде застосовано, лише коли воно правильне.' });
    f.addEventListener('input', () => {
      const v = f.value.trim();
      const ok = KONTAKT_PRUEF[n].test(v);
      fehler.hidden = ok || !v;
      if (!ok || v === STD.kontakt[n]) delete E.kontakt[n]; else E.kontakt[n] = v;
      geaendert(true);
    });
    box.append(el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: label }), f, hilfe ? el('small', { class: 'ed-feld__hinweis', text: hilfe }) : null, fehler));
  }
  main.append(box);
  main.append(el('p', { class: 'ed-info', text: 'Примітка: заявки з контактної форми та форми резюме й надалі надходять на info@pflegedienst-funk.de. Якщо це треба змінити — повідомте веб-агенцію.' }));
  vorschau('/kontakt/');
}

/* ---------- Leistungen anzeigen/ausblenden ---------- */
function leistungenAnsicht(main) {
  main.append(kopf('Послуги', 'Приховайте послуги, яких зараз немає. Вони зникнуть з меню, оглядів і посилань, а сторінка стане недоступною для відвідувачів. Увімкнення все повертає. Тексти послуги редагуються на її сторінці.'));
  E.leistungen_aus ||= [];
  const liste = el('ul', { class: 'ed-liste' });
  for (const l of STD.leistungen) {
    const an = !E.leistungen_aus.includes(l.slug);
    const schalter = el('input', { type: 'checkbox', class: 'ed-schalter', checked: an, 'aria-label': `Показувати «${l.name}» на сайті` });
    const zustand = el('small', { text: an ? 'Показується' : 'Приховано' });
    schalter.addEventListener('change', () => {
      E.leistungen_aus = schalter.checked ? E.leistungen_aus.filter((s) => s !== l.slug) : [...E.leistungen_aus, l.slug];
      zustand.textContent = schalter.checked ? 'Показується' : 'Приховано';
      geaendert(true); navBauen();
    });
    liste.append(el('li', { class: 'ed-zeile' },
      el('label', { class: 'ed-zeile__haupt' }, schalter, el('span', {}, el('strong', { text: l.name }), zustand)),
      el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: 'Редагувати тексти', onclick: () => zeigen({ art: 'seite', pfad: `/leistungen/${l.slug}/` }) })));
  }
  main.append(liste);
  main.append(el('p', { class: 'ed-info', text: 'Ціни та вартість вказані текстом на сторінках послуг (розділ «Wer bezahlt …?») і змінюються там.' }));
  vorschau('/leistungen/');
}

/* ---------- Stellenangebote ---------- */
function stellenAnsicht(main) {
  E.stellen ||= klon(STD.stellen);
  main.append(kopf('Вакансії', 'Вакансії показуються на сторінці «Karriere», у формі резюме та в Google Jobs. Тексти вакансій пишіть німецькою.',
    el('button', { type: 'button', class: 'ed-knopf', text: 'Додати вакансію', onclick: () => {
      E.stellen.push({ title: 'Neue Stelle (m/w/d)', category: 'Pflege', icon: 'heart', text: '', requirement: '', time: 'Voll- oder Teilzeit', place: 'Hörstel und Umgebung', datum: heute() });
      geaendert(true); zeigen(ansicht); const l = $$('.ed-eintrag'); const d = l[l.length - 1]; if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); }
    } })));
  if (!E.stellen.length) main.append(el('p', { class: 'ed-info', text: 'Зараз відкритих вакансій немає. На сторінці «Karriere» тоді показується пропозиція надіслати ініціативне резюме.' }));
  E.stellen.forEach((s, i) => {
    const feld = (n, label, max, zeilen, hilfe) => {
      const f = el(zeilen ? 'textarea' : 'input', { class: 'ed-eingabe', maxlength: max, rows: zeilen || undefined });
      f.value = s[n] || '';
      f.addEventListener('input', () => { s[n] = f.value; if (n === 'title') d.querySelector('summary strong').textContent = f.value || 'Без назви'; geaendert(true); });
      return el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: label }), f, hilfe ? el('small', { class: 'ed-feld__hinweis', text: hilfe }) : null);
    };
    const symbol = el('select', { class: 'ed-eingabe' }, ...Object.entries(SYMBOLE).map(([k, v]) => el('option', { value: k, text: v, selected: s.icon === k })));
    symbol.addEventListener('change', () => { s.icon = symbol.value; geaendert(true); });
    const datum = el('input', { type: 'date', class: 'ed-eingabe', value: s.datum || heute() });
    datum.addEventListener('change', () => { s.datum = datum.value; geaendert(true); });
    const d = el('details', { class: 'ed-eintrag' },
      el('summary', {}, el('strong', { text: s.title || 'Без назви' }), el('small', { text: s.category || '' })),
      el('div', { class: 'ed-eintrag__inhalt' },
        feld('title', 'Назва посади', 100, 0, 'напр. Pflegefachfrau / Pflegefachmann (m/w/d)'),
        el('div', { class: 'ed-reihe' }, feld('category', 'Напрям', 40), el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: 'Значок' }), symbol)),
        feld('text', 'Опис', 600, 4),
        feld('requirement', 'Вимоги', 160, 0, 'напр. Examen als Pflegefachfrau / Pflegefachmann'),
        el('div', { class: 'ed-reihe' }, feld('time', 'Графік роботи', 80), feld('place', 'Місце роботи', 120)),
        el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: 'Опубліковано з' }), datum),
        el('div', { class: 'ed-knoepfe' },
          el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: 'Вище', disabled: i === 0, onclick: () => { [E.stellen[i - 1], E.stellen[i]] = [E.stellen[i], E.stellen[i - 1]]; geaendert(true); zeigen(ansicht); } }),
          el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: 'Нижче', disabled: i === E.stellen.length - 1, onclick: () => { [E.stellen[i + 1], E.stellen[i]] = [E.stellen[i], E.stellen[i + 1]]; geaendert(true); zeigen(ansicht); } }),
          el('button', { type: 'button', class: 'ed-knopf ed-knopf--gefahr ed-knopf--klein', text: 'Видалити вакансію', onclick: async () => {
            if (!(await frage(`Справді видалити вакансію «${s.title}»?`, 'Видалити'))) return;
            E.stellen.splice(i, 1); geaendert(true); zeigen(ansicht);
          } }))));
    main.append(d);
  });
  vorschau('/karriere/');
}

/* ---------- Ratgeber-Beiträge ---------- */
function beitraegeAnsicht(main) {
  E.beitraege ||= klon(STD.beitraege);
  main.append(kopf('Статті блогу', 'Нові статті автоматично з’являються на сторінці «Ratgeber» і як найновіші на головній. Статті пишіть німецькою.',
    el('button', { type: 'button', class: 'ed-knopf', text: 'Написати нову статтю', onclick: () => {
      E.beitraege.unshift({ eigen: true, slug: '', aus: true, datum: heute(), tag: 'Ratgeber', title: '', short: '', beschreibung: '', einleitung: '', text: '<h2>Zwischenüberschrift</h2><p>Ihr Text …</p>', bild: {}, alt: '' });
      geaendert(true);
      zeigen({ art: 'beitrag', index: 0 });
    } })));
  const liste = el('ul', { class: 'ed-liste' });
  const sichtbar = (b) => !b.aus;
  E.beitraege.forEach((b, i) => {
    const schalter = el('input', { type: 'checkbox', class: 'ed-schalter', checked: sichtbar(b), 'aria-label': 'Показувати на сайті' });
    const zustand = el('small', { text: (b.eigen ? 'Власна стаття' : 'Стаття з комплекту сайту') + ' · ' + (sichtbar(b) ? 'показується' : 'приховано') });
    schalter.addEventListener('change', () => { b.aus = !schalter.checked; if (!b.aus) delete b.aus; zustand.textContent = (b.eigen ? 'Власна стаття' : 'Стаття з комплекту сайту') + ' · ' + (schalter.checked ? 'показується' : 'приховано'); geaendert(true); });
    liste.append(el('li', { class: 'ed-zeile' },
      el('label', { class: 'ed-zeile__haupt' }, schalter, el('span', {}, el('strong', { text: klartext(b.title || '') || 'Без назви' }), zustand)),
      el('div', { class: 'ed-knoepfe' },
        el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: 'Редагувати', onclick: () => zeigen({ art: 'beitrag', index: i }) }),
        el('button', { type: 'button', class: 'ed-knopf ed-knopf--gefahr ed-knopf--klein', text: 'Видалити', onclick: async () => {
          if (!(await frage(`Справді видалити статтю «${klartext(b.title || '') || 'Без назви'}»?${b.eigen ? '' : ' Статті з комплекту сайту можна повернути кнопкою «Відновити видалені статті».'}`, 'Видалити'))) return;
          E.beitraege.splice(i, 1); geaendert(true); zeigen(ansicht);
        } }))));
  });
  main.append(liste);
  const fehlend = STD.beitraege.filter((s) => !E.beitraege.some((b) => b.slug === s.slug));
  if (fehlend.length) main.append(el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise', text: 'Відновити видалені статті', onclick: () => { E.beitraege.push(...klon(fehlend)); geaendert(true); zeigen(ansicht); } }));
  vorschau('/ratgeber/');
}

function beitragAnsicht(main, z) {
  E.beitraege ||= klon(STD.beitraege);
  if (z.slug) z.index = E.beitraege.findIndex((x) => x.slug === z.slug);
  const b = E.beitraege[z.index];
  if (!b) { zeigen({ art: 'beitraege' }); return; }
  const zurueck = el('button', { type: 'button', class: 'ed-klein', text: '← Усі статті', onclick: () => zeigen({ art: 'beitraege' }) });
  const feld = (n, label, max, zeilen, hilfe, plain = true) => {
    const f = el(zeilen ? 'textarea' : 'input', { class: 'ed-eingabe', maxlength: max, rows: zeilen || undefined });
    f.value = plain && !b.eigen ? dekodieren(b[n] || '') : (b[n] || '');
    f.addEventListener('input', () => { b[n] = f.value; geaendert(true); });
    return el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: label }), f, hilfe ? el('small', { class: 'ed-feld__hinweis', text: hilfe }) : null);
  };
  const sichtbar = el('input', { type: 'checkbox', class: 'ed-schalter', checked: !b.aus });
  sichtbar.addEventListener('change', () => { b.aus = !sichtbar.checked; geaendert(true); });
  const schalter = el('label', { class: 'ed-zeile__haupt ed-karte' }, sichtbar, el('span', {}, el('strong', { text: 'Показувати на сайті' }), el('small', { text: 'Якщо вимкнено, стаття невидима — наприклад, поки ви ще її пишете.' })));

  if (!b.eigen) {
    main.append(kopf('Стаття: ' + klartext(b.title), 'Тут змінюється картка статті в оглядах. Сам текст статті редагується як будь-яка інша сторінка.', zurueck));
    main.append(schalter,
      el('div', { class: 'ed-karte' }, feld('tag', 'Категорія', 60), feld('title', 'Заголовок', 160, 2), feld('short', 'Короткий текст на картці', 300, 3)),
      el('button', { type: 'button', class: 'ed-knopf', text: 'Редагувати текст статті', onclick: () => zeigen({ art: 'seite', pfad: `/ratgeber/${b.slug}/` }) }));
    vorschau('/ratgeber/');
    return;
  }
  main.append(kopf(klartext(b.title) || 'Нова стаття', '', el('p', { id: 'beitrag-adresse', text: b.slug ? `Адреса: /ratgeber/${b.slug}/` : 'Адреса створюється із заголовка.' }), zurueck));
  const titel = feld('title', 'Заголовок', 160, 2, 'Коротко і зрозуміло, напр. «Pflegegeld beantragen: So geht es».');
  titel.querySelector('textarea').addEventListener('input', (e) => { $('.ed-titel h1').textContent = e.target.value || 'Нова стаття'; });
  const datum = el('input', { type: 'date', class: 'ed-eingabe', value: b.datum || heute() });
  datum.addEventListener('change', () => { b.datum = datum.value; geaendert(true); });
  const kategorien = [...new Set(E.beitraege.map((x) => dekodieren(x.tag || '')).filter(Boolean))];
  const kat = feld('tag', 'Категорія', 60);
  kat.querySelector('input').setAttribute('list', 'ed-kategorien');

  // Titelbild
  const bildVorschau = el('img', { class: 'ed-bild__vorschau', alt: '', src: b.bild?.src || '/assets/img/og-image.jpg' });
  const bild = el('div', { class: 'ed-feld ed-bild' }, bildVorschau,
    el('div', { class: 'ed-bild__text' },
      el('span', { class: 'ed-feld__label', text: 'Головне фото' }),
      el('button', { type: 'button', class: 'ed-knopf ed-knopf--leise ed-knopf--klein', text: b.bild?.src ? 'Замінити зображення' : 'Завантажити зображення', onclick: () => bildWaehlen((r) => { b.bild = { src: r.src, w: r.w, h: r.h }; bildVorschau.src = r.src; geaendert(true); }) }),
      feld('alt', 'Опис зображення (німецькою)', 200, 0, 'Що зображено? Важливо для Google і для людей з поганим зором.')));

  // Text mit einfachen Formaten
  const text = el('div', { class: 'ed-text ed-rich', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Текст статті', lang: 'de', html: b.text || '<p></p>' });
  const knopf = (label, titel2, fn) => el('button', { type: 'button', title: titel2, html: label, onmousedown: (e) => e.preventDefault(), onclick: fn });
  const rich = el('div', { class: 'ed-rich__leiste', role: 'toolbar', 'aria-label': 'Форматування тексту' },
    knopf('Абзац', 'Звичайний абзац', () => { document.execCommand('formatBlock', false, 'p'); text.dispatchEvent(new Event('input')); }),
    knopf('Заголовок', 'Підзаголовок (потрапляє до змісту)', () => { document.execCommand('formatBlock', false, 'h2'); text.dispatchEvent(new Event('input')); }),
    knopf('Малий заголовок', 'Менший заголовок', () => { document.execCommand('formatBlock', false, 'h3'); text.dispatchEvent(new Event('input')); }),
    knopf('<b>Ж</b>', 'Жирний', () => { document.execCommand('bold'); text.dispatchEvent(new Event('input')); }),
    knopf('Список', 'Маркований список', () => { document.execCommand('insertUnorderedList'); text.dispatchEvent(new Event('input')); }),
    knopf('1. Список', 'Нумерований список', () => { document.execCommand('insertOrderedList'); text.dispatchEvent(new Event('input')); }),
    knopf('Посилання', 'Додати посилання', () => formatieren('link', text)),
    knopf('Очистити', 'Прибрати форматування', () => formatieren('ohne', text)));
  text.addEventListener('focus', () => { document.execCommand('defaultParagraphSeparator', false, 'p'); werkzeug(null); });
  text.addEventListener('input', () => { b.text = text.innerHTML; geaendert(true); });
  text.addEventListener('paste', (e) => {
    e.preventDefault();
    const t = (e.clipboardData.getData('text/plain') || '').trim();
    const html = t.split(/\n\s*\n/).map((p) => '<p>' + p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\n/g, '<br>') + '</p>').join('');
    document.execCommand('insertHTML', false, html);
  });

  main.append(schalter,
    el('div', { class: 'ed-karte' },
      titel,
      el('div', { class: 'ed-reihe' }, kat, el('label', { class: 'ed-feld' }, el('span', { class: 'ed-feld__label', text: 'Дата' }), datum)),
      el('datalist', { id: 'ed-kategorien' }, ...kategorien.map((k) => el('option', { value: k }))),
      feld('short', 'Короткий текст на картці', 300, 3, 'Одне-два речення, що зацікавлюють.'),
      feld('einleitung', 'Вступ', 800, 4, 'Великим шрифтом під заголовком.')),
    el('div', { class: 'ed-karte' }, bild),
    el('div', { class: 'ed-karte' }, el('span', { class: 'ed-feld__label', text: 'Текст' }),
      el('small', { class: 'ed-feld__hinweis', text: 'Кнопкою «Заголовок» ділите текст на частини. Кожен заголовок автоматично потрапляє до змісту.' }), rich, text),
    el('div', { class: 'ed-karte' }, feld('beschreibung', 'Опис для Google', 220, 3, 'Приблизно 120–160 символів. Якщо порожньо — береться короткий текст.')));
  vorschau(b.slug ? `/ratgeber/${b.slug}/` : '/ratgeber/');
}

/* ---------- Suche ---------- */
function sucheAnsicht(main, z) {
  const q = z.q.toLowerCase();
  main.append(kopf(`Пошук: «${z.q}»`, ''));
  const treffer = [];
  for (const [k, info] of FELD) {
    if (info.feld.typ !== 'text') continue;
    const t = klartext(E.texte?.[k] ?? info.feld.std);
    if (t.toLowerCase().includes(q)) treffer.push({ k, info, t });
    if (treffer.length >= 60) break;
  }
  if (!treffer.length) main.append(el('p', { class: 'ed-info', text: 'Нічого не знайдено. Спробуйте коротше слово (тексти сайту — німецькою).' }));
  const liste = el('ul', { class: 'ed-liste' });
  for (const { k, info, t } of treffer) {
    const i = t.toLowerCase().indexOf(q);
    const stueck = (i > 40 ? '… ' : '') + t.slice(Math.max(0, i - 40), i + q.length + 60) + (t.length > i + q.length + 60 ? ' …' : '');
    liste.append(el('li', {}, el('button', { type: 'button', class: 'ed-treffer', onclick: () => { $('#suche').value = ''; zeigen(info.global ? { art: 'global' } : { art: 'seite', pfad: info.pfad }); zuFeld(k); } },
      el('small', { text: `${info.seite} › ${abschnittName(info.name)}` }), el('span', { text: stueck }))));
  }
  main.append(liste);
}
$('#suche').addEventListener('input', (e) => {
  clearTimeout(e.target.t);
  const q = e.target.value.trim();
  e.target.t = setTimeout(() => { if (q.length >= 3) zeigen({ art: 'suche', q }, true); }, 250);
});

/* ---------- Veröffentlichen / Verwerfen ---------- */
$('#veroeffentlichen').addEventListener('click', async () => {
  const n = aenderungen();
  if (!(await frage(`Опублікувати на сайті зараз (${zahl(n, ['зміна', 'зміни', 'змін'])})?`, 'Опублікувати'))) return;
  try {
    const r = await api('veroeffentlichen', {});
    LIVE = klon(SERVER);
    toast(r.meldung);
    status();
  } catch (e) { toast(e.message, true); }
});
$('#verwerfen').addEventListener('click', async () => {
  if (!(await frage('Скасувати всі зміни з моменту останньої публікації? Цю дію не можна відмінити.', 'Скасувати зміни'))) return;
  try {
    const r = await api('verwerfen', {});
    E = normal(r.entwurf); SERVER = klon(r.entwurf); LIVE = klon(r.entwurf);
    toast('Зміни скасовано.');
    navBauen(); zeigen(ansicht); vorschauNeuLaden(); status();
  } catch (e) { toast(e.message, true); }
});

/* ---------- Sonstiges ---------- */
$('#passwort-oeffnen')?.addEventListener('click', () => { $('.ed-menue').open = false; $('#passwort-dialog').showModal(); });
$('#demo-zuruecksetzen')?.addEventListener('click', async () => {
  $('.ed-menue').open = false;
  if (!(await frage('Видалити всі зміни демо в цьому браузері й почати з оригінального сайту?', 'Скинути'))) return;
  DEMO.zuruecksetzen(); version = gespeichert; location.reload();
});
$$('[data-zeige]').forEach((b) => b.addEventListener('click', () => {
  document.body.dataset.zeige = b.dataset.zeige;
  $$('[data-zeige]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  groesse();
}));
document.addEventListener('click', (e) => { if (document.body.classList.contains('nav-offen') && !e.target.closest('#nav, .ed-titel__nav')) document.body.classList.remove('nav-offen'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.body.classList.remove('nav-offen'); });
window.addEventListener('scroll', () => { if (aktivBox && !leiste.hidden) werkzeug(aktivBox, FELD.get(aktivBox.dataset.k)?.feld.tag); }, true);

function normal(d) {
  d = d && !Array.isArray(d) ? klon(d) : {};
  for (const t of ['texte', 'bilder', 'meta', 'kontakt']) if (!d[t] || Array.isArray(d[t])) d[t] = {};
  if (!Array.isArray(d.leistungen_aus)) d.leistungen_aus = [];
  return d;
}

(async function start() {
  try {
    const z = await api('zustand');
    F = z.felder; STD = z.standard; E = normal(z.entwurf); SERVER = klon(z.entwurf || {}); LIVE = klon(z.live || {});
    for (const s of F.seiten) for (const a of s.abschnitte) for (const f of a.felder) if (!FELD.has(f.k)) FELD.set(f.k, { feld: f, pfad: s.pfad, seite: s.name, abschnitt: a.id, name: a.name, global: false });
    for (const a of F.global) for (const f of a.felder) FELD.set(f.k, { feld: f, pfad: null, seite: 'На всіх сторінках', abschnitt: a.id, name: a.name, global: true });
    navBauen();
    let z0 = { art: 'start' };
    try { if (location.hash.length > 1) z0 = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch { /* Standard */ }
    if (z0.art === 'suche') z0 = { art: 'start' };
    document.body.dataset.zeige = 'bearbeiten';
    if (innerWidth < 860) { geraet = 'handy'; $$('[data-geraet]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.geraet === 'handy'))); }
    zeigen(z0);
    groesse();
    status();
  } catch (e) {
    if (e.message !== 'abgemeldet') $('#status').textContent = e.message;
  }
})();
