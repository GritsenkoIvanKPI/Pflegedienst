/* Admin-Bereich (Inhalte bearbeiten): Vorlagen und Feldliste für den Server.

   Für jede gebaute Seite entsteht in cms/vorlagen/ eine Kopie, in der alle bearbeitbaren Texte und Bilder
   markiert sind:
     <h2 data-cms="k1a2b3c4">Überschrift<!--/k1a2b3c4--></h2>   Text (Schlüssel = Prüfsumme des Originaltexts)
     <img data-cms-bild="b5d6e7f8" …>                            Bild (Schlüssel = Bildname)
     <!--weg:/leistungen/x/-->…<!--/weg:/leistungen/x/-->       entfällt, wenn die Seite ausgeblendet ist
   Gleicher Text = gleicher Schlüssel: Eine Änderung gilt überall, wo genau dieser Text steht
   (z. B. Menü und Fußzeile). Bereiche <!--cms:name-->…<!--/cms:name--> füllt der Server selbst
   (Stellen, Ratgeber-Karten) – darin wird nichts markiert.

   cms/daten/felder.json  Seiten → Abschnitte → Felder (für die Bearbeitungsmaske)
   cms/daten/standard.json Ausgangsdaten: Stellen, Ratgeber-Beiträge, Leistungen, Kontaktdaten
   cms/daten/bausteine.json HTML-Bausteine mit Platzhaltern {{…}} (Stellen-Karte, Beitrags-Karte …)
   Der Server (cms/lib.php) setzt daraus die Seiten mit den Änderungen aus dem Admin-Bereich zusammen. */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { parseDocument } from 'htmlparser2';

const INLINE = new Set(['a', 'abbr', 'b', 'br', 'em', 'i', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'mark', 'wbr', 'q', 'cite']);
const SKIP = new Set(['script', 'style', 'svg', 'noscript', 'template', 'select', 'option', 'textarea', 'input', 'iframe', 'head', 'picture', 'source', 'video', 'audio', 'canvas']);
const BLOCK_EDIT = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'dt', 'dd', 'figcaption', 'blockquote', 'td', 'th', 'label', 'legend', 'summary', 'caption', 'button', 'div']);
const LABELS = { h1: 'Hauptüberschrift', h2: 'Überschrift', h3: 'Zwischenüberschrift', h4: 'Zwischenüberschrift', p: 'Text', li: 'Listenpunkt', dt: 'Bezeichnung', dd: 'Angabe', figcaption: 'Bildunterschrift', blockquote: 'Zitat', q: 'Zitat', td: 'Tabellenzelle', th: 'Tabellenkopf', label: 'Feldbeschriftung', legend: 'Gruppenüberschrift', summary: 'Frage', a: 'Link / Button', button: 'Button', strong: 'Hervorgehobener Text', small: 'Kleiner Text', span: 'Kurztext', time: 'Datum', div: 'Text', caption: 'Tabellentitel' };

const hash = (s, p) => p + crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const plain = (s) => norm(s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&shy;/g, ''));

// Ende des Start-Tags (Anführungszeichen beachten)
const tagEnd = (html, start) => {
  let q = '';
  for (let i = start; i < html.length; i += 1) {
    const c = html[i];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') return i;
  }
  return -1;
};
const innerRange = (html, el) => {
  const a = tagEnd(html, el.startIndex) + 1;
  const b = html.lastIndexOf('</', el.endIndex);
  return [a, b];
};
const isText = (n) => n.type === 'text';
const hasText = (n) => (isText(n) ? n.data.replace(/&nbsp;|&#160;/g, ' ').trim() !== '' : (n.children || []).some(hasText));
// nur Text und Inline-Auszeichnungen (keine Symbole, Bilder, Blöcke)
const inlineOnly = (n) => {
  if (isText(n)) return true;
  if (n.type === 'comment') return !/^\/?cms:/.test(n.data);
  if (n.type !== 'tag') return false;
  if (!INLINE.has(n.name) || n.attribs?.['aria-hidden'] === 'true') return false;
  if (n.attribs?.class && n.attribs.class !== 'nowrap') return false;
  return (n.children || []).every(inlineOnly);
};
// Besteht der Inhalt nur aus einem einzigen Element (z. B. <li><a href>Text</a></li>), wird dieses markiert:
// dann ist nur der Text bearbeitbar, Ziel und Gestaltung bleiben geschützt
const innermost = (el) => {
  for (;;) {
    const kids = el.children.filter((c) => !(isText(c) && !hasText(c)) && c.type !== 'comment');
    if (kids.length === 1 && kids[0].type === 'tag' && kids[0].name !== 'br' && qualifies(kids[0])) el = kids[0];
    else return el;
  }
};
const qualifies = (el) => el.children.length > 0 && el.children.every(inlineOnly) && hasText(el);

export const annotate = (html, { pagePath }) => {
  const doc = parseDocument(html, { withStartIndices: true, withEndIndices: true, lowerCaseAttributeNames: false, decodeEntities: false });
  const ins = []; // [Position, Text, Reihenfolge]
  const fields = [];
  const images = [];
  const links = [];
  let inRegion = 0;
  let order = 0;

  const ctx = (el) => {
    // Abschnitt: nächstes section/header/footer/aside/nav; global = außerhalb <main> oder Kontaktbereich
    let s = el.parent;
    let inMain = false;
    let sec = null;
    while (s && s.type !== 'root') {
      if (s.type === 'tag') {
            if (!sec && (s.name === 'section' || (s.name === 'header' && s.attribs.class === 'header') || (s.name === 'footer' && (s.attribs.class || '').split(' ').includes('footer')) || s.attribs.id === 'mobile-menu')) sec = s;
        if (s.name === 'main') inMain = true;
      }
      s = s.parent;
    }
    const global = !inMain || sec?.attribs?.id === 'kontakt';
    return { sec, global };
  };
  const secInfo = new Map();
  const sectionOf = (el) => {
    const { sec, global } = ctx(el);
    if (!sec) return { id: global ? 'global-sonstiges' : 'seite', global };
    if (!secInfo.has(sec)) {
      const head = findFirst(sec, (n) => n.type === 'tag' && /^h[12]$/.test(n.name));
      let name = head ? plain(html.slice(...innerRange(html, head))) : '';
      if (head?.name === 'h1') name = 'Seitenanfang: Titel und Einleitung';
      if (sec.name === 'header') name = 'Kopfbereich und Menü (auf allen Seiten)';
      else if (sec.name === 'footer') name = 'Fußbereich (auf allen Seiten)';
      else if (sec.attribs.id === 'mobile-menu') name = 'Menü auf dem Handy (auf allen Seiten)';
      else if (sec.attribs.id === 'kontakt') name = `Kontaktbereich: ${name}`;
      if (!name) name = sec.attribs['aria-label'] || sec.attribs.id || 'Abschnitt';
      secInfo.set(sec, { id: `${global ? 'g' : 's'}${secInfo.size + 1}`, name: name.slice(0, 90), global, pos: sec.startIndex });
    }
    return secInfo.get(sec);
  };

  // Teile einer Überschrift/eines Absatzes heißen wie das umgebende Element („Hauptüberschrift (Teil)“)
  const TEIL = new Set(['span', 'strong', 'small', 'time', 'em', 'b', 'i', 'q', 'cite', 'u', 'mark', 'sub', 'sup']);
  const umgebend = (n) => {
    for (let p = n; p && p.type === 'tag'; p = p.parent) if ((BLOCK_EDIT.has(p.name) && p.name !== 'div') || p.name === 'a') return p.name;
    return null;
  };
  const teil = (tag, n) => (TEIL.has(tag) && umgebend(n) ? umgebend(n) + '~' : tag);
  const mark = (el0, tagForLabel) => {
    const el = innermost(el0);
    tagForLabel = tagForLabel || (el !== el0 && el.name === 'a' ? 'a' : el0.name);
    tagForLabel = teil(tagForLabel, el.parent);
    const [a, b] = innerRange(html, el);
    const inner = html.slice(a, b);
    const key = hash(norm(inner), 'k');
    ins.push([tagEnd(html, el.startIndex), ` data-cms="${key}"`, order += 1]);
    ins.push([b, `<!--/${key}-->`, order += 1]);
    fields.push({ key, tag: tagForLabel || el.name, std: norm(inner), sec: sectionOf(el), pos: el.startIndex });
  };
  const wrap = (nodes, parent) => {
    const a = nodes[0].startIndex;
    const last = nodes[nodes.length - 1];
    const b = last.endIndex + 1;
    // führende/folgende Leerzeichen bleiben außerhalb
    let inner = html.slice(a, b);
    const lead = inner.length - inner.trimStart().length;
    const trail = inner.length - inner.trimEnd().length;
    inner = inner.trim();
    const key = hash(norm(inner), 'k');
    ins.push([a + lead, `<span data-cms-w data-cms="${key}">`, order += 1]);
    ins.push([b - trail, `<!--/${key}--></span>`, order += 1]);
    fields.push({ key, tag: teil(parent.name, parent.parent), std: norm(inner), sec: sectionOf(parent), pos: a });
  };


  const visit = (el) => {
    if (el.type !== 'tag' && el.type !== 'root') return;
    if (el.type === 'tag') {
      if (SKIP.has(el.name) || el.attribs['aria-hidden'] === 'true') return;
      if (el.name === 'img') {
        if (!inRegion && el.attribs.src && !/logo/.test(el.attribs.src)) {
          const stem = el.attribs.src.replace(/^.*\//, '').replace(/-\d+(\.\w+)$/, '$1').replace(/\.\w+$/, '');
          const key = hash(stem, 'b');
          ins.push([tagEnd(html, el.startIndex) - (html[tagEnd(html, el.startIndex) - 1] === '/' ? 1 : 0), ` data-cms-bild="${key}"`, order += 1]);
          images.push({ key, src: el.attribs.src, alt: el.attribs.alt ?? '', w: +el.attribs.width || 0, h: +el.attribs.height || 0, sec: sectionOf(el), pos: el.startIndex });
        }
        return;
      }
      if (el.name === 'a' && !inRegion) links.push(el);
      if (!inRegion && qualifies(el) && (BLOCK_EDIT.has(el.name) || INLINE.has(el.name))) {
        mark(el);
        el.children.filter((c) => c.type === 'tag').forEach((c) => findAll(c, (x) => x.type === 'tag' && x.name === 'a').forEach((x) => links.push(x)));
        return;
      }
    }
    // Kinder: zusammenhängende Inline-Läufe mit Text einpacken, alles andere weiter durchsuchen
    let run = [];
    const flush = () => {
      if (!inRegion && run.length && run.some(hasText)) {
        const tags = run.filter((r) => r.type === 'tag');
        if (run.length === 1 && tags.length === 1 && qualifies(tags[0])) mark(tags[0]);
        else if (el.type === 'tag') wrap(run, el);
        tags.forEach((t) => findAll(t, (x) => x.type === 'tag' && x.name === 'a').forEach((x) => links.push(x)));
      }
      run = [];
    };
    for (const n of el.children || []) {
      if (n.type === 'comment') {
        flush();
        if (/^cms:/.test(n.data)) inRegion += 1;
        else if (/^\/cms:/.test(n.data)) inRegion -= 1;
        continue;
      }
      if (inlineOnly(n) && !(n.type === 'tag' && n.name === 'br' && !run.length)) run.push(n);
      else { flush(); visit(n); }
    }
    flush();
  };
  const body = findFirst(doc, (n) => n.type === 'tag' && n.name === 'body');
  visit(body);

  // Links auf Leistungs- und Ratgeberseiten: ganze Karte / Listeneintrag entfernbar machen
  const editableOf = (a) => { let p = a.parent; while (p && p.type === 'tag') { if (fields.some((f) => f.pos === p.startIndex)) return p; p = p.parent; } return null; };
  const units = new Map();
  for (const a of links) {
    const href = a.attribs.href || '';
    const m = href.match(/^\/(leistungen\/[a-z0-9-]+|ratgeber\/[a-z0-9-]+)\/(#.*)?$/);
    if (!m) continue;
    const ed = editableOf(a);
    // Link mitten im Fließtext: der Server entfernt dann nur den Link, nicht den Text
    if (ed && plain(html.slice(...innerRange(html, ed))) !== plain(html.slice(...innerRange(html, a)))) continue;
    let u = a;
    for (let p = a.parent; p && p.type === 'tag'; p = p.parent) {
      if (p.name === 'li') { u = p; break; }
      if (/^(section|main|nav|header|footer|ul|ol|body)$/.test(p.name)) break;
      if (p.name === 'article' || p.name === 'div') u = p;
      if (p.name === 'article') { if (p.parent?.name === 'li') u = p.parent; break; }
    }
    units.set(u, `/${m[1]}/`);
  }
  for (const [u, url] of units) {
    ins.push([u.startIndex, `<!--weg:${url}-->`, order += 1]);
    ins.push([u.endIndex + 1, `<!--/weg:${url}-->`, order += 1]);
  }

  // Einfügen von hinten nach vorn
  ins.sort((x, y) => y[0] - x[0] || y[2] - x[2]);
  let out = html;
  for (const [pos, text] of ins) out = out.slice(0, pos) + text + out.slice(pos);

  const head = findFirst(doc, (n) => n.type === 'tag' && n.name === 'title');
  const meta = findFirst(doc, (n) => n.type === 'tag' && n.name === 'meta' && n.attribs.name === 'description');
  const h1 = findFirst(doc, (n) => n.type === 'tag' && n.name === 'h1');
  return {
    html: out,
    fields,
    images,
    sections: [...secInfo.values()],
    title: head ? html.slice(...innerRange(html, head)) : '',
    description: meta?.attribs.content ?? '',
    noindex: /noindex/.test(findFirst(doc, (n) => n.type === 'tag' && n.name === 'meta' && n.attribs.name === 'robots')?.attribs.content ?? ''),
    h1: h1 ? plain(html.slice(...innerRange(html, h1))) : pagePath,
  };
};

function findFirst(node, test) {
  for (const c of node.children || []) {
    if (test(c)) return c;
    const r = findFirst(c, test);
    if (r) return r;
  }
  return null;
}
function findAll(node, test, out = []) {
  if (test(node)) out.push(node);
  for (const c of node.children || []) findAll(c, test, out);
  return out;
}

/* ---------- Seiten einordnen ---------- */
const GROUPS = [
  [/^\/$/, 'Startseite'],
  [/^\/leistungen\//, 'Leistungen'],
  [/^\/pflegedienst-/, 'Einsatzgebiete'],
  [/^\/ueber-uns\//, 'Über uns'],
  [/^\/ratgeber\//, 'Ratgeber'],
  [/^\/karriere\//, 'Karriere'],
  [/^\/kontakt\//, 'Kontakt'],
  [/./, 'Rechtliches'],
];
const fileFor = (p) => (p === '/' ? 'start' : p.replace(/^\/|\/$/g, '').replace(/\//g, '--'));

export const writeCms = (ROOT, pages, extra) => {
  const OUT = path.join(ROOT, 'cms/vorlagen');
  const DATA = path.join(ROOT, 'cms/daten');
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(DATA, { recursive: true });
  const DENY = '# Vorlagen und Daten nur für den Server – nicht direkt abrufbar\nRequire all denied\n';
  fs.writeFileSync(path.join(OUT, '.htaccess'), DENY);
  fs.writeFileSync(path.join(DATA, '.htaccess'), DENY);

  const textUse = new Map();
  const result = [];
  for (const { path: p, html, name } of pages) {
    const r = annotate(html, { pagePath: p });
    fs.writeFileSync(path.join(OUT, `${fileFor(p)}.html`), r.html);
    r.fields.forEach((f) => { if (!textUse.has(f.key)) textUse.set(f.key, new Set()); textUse.get(f.key).add(p); });
    r.images.forEach((f) => { if (!textUse.has(f.key)) textUse.set(f.key, new Set()); textUse.get(f.key).add(p); });
    result.push({ p, r, name });
  }

  // Feldliste: Seiten → Abschnitte → Felder; Globales (Kopf, Fuß, Kontaktbereich) einmal gesammelt
  const global = new Map();
  const seiten = result.map(({ p, r, name }) => {
    const secs = new Map();
    const seen = new Set();
    const items = [...r.fields.map((f) => ({ ...f, typ: 'text' })), ...r.images.map((f) => ({ ...f, typ: 'bild' }))].sort((a, b) => a.pos - b.pos);
    for (const f of items) {
      const target = f.sec.global ? global : secs;
      const sid = f.sec.global ? `${f.sec.name}` : f.sec.id;
      if (!target.has(sid)) target.set(sid, { id: f.sec.global ? `g-${target.size + 1}` : sid, name: f.sec.name ?? (f.sec.global ? 'Weitere Elemente (auf allen Seiten)' : 'Weitere Inhalte'), felder: [] });
      const bucket = target.get(sid);
      const dedupe = `${sid}|${f.key}`;
      if ((f.sec.global ? bucket.felder.some((x) => x.k === f.key) : seen.has(dedupe))) continue;
      seen.add(dedupe);
      const n = textUse.get(f.key).size;
      bucket.felder.push(f.typ === 'text'
        ? { k: f.key, typ: 'text', label: f.tag.endsWith('~') ? `${LABELS[f.tag.slice(0, -1)] || 'Text'} (Teil)` : LABELS[f.tag] || 'Text', tag: f.tag.replace('~', ''), std: f.std, seiten: n }
        : { k: f.key, typ: 'bild', label: 'Bild', std: f.src, alt: f.alt, w: f.w, h: f.h, seiten: n });
    }
    const group = GROUPS.find(([re]) => re.test(p))[1];
    return { pfad: p, datei: fileFor(p), gruppe: group, name: name || r.h1, titel: r.title, beschreibung: r.description, index: !r.noindex, abschnitte: [...secs.values()] };
  });
  const felder = { erstellt: new Date().toISOString(), seiten, global: [...global.values()] };
  fs.writeFileSync(path.join(DATA, 'felder.json'), JSON.stringify(felder));
  fs.writeFileSync(path.join(DATA, 'standard.json'), JSON.stringify(extra.standard, null, 1));
  fs.writeFileSync(path.join(DATA, 'bausteine.json'), JSON.stringify(extra.bausteine, null, 1));
  for (const [name, html] of Object.entries(extra.vorlagen)) fs.writeFileSync(path.join(OUT, `_${name}.html`), html);
  const nf = seiten.reduce((n, s) => n + s.abschnitte.reduce((m, a) => m + a.felder.length, 0), 0);
  return `${seiten.length} Seiten, ${nf} Felder, ${felder.global.reduce((m, a) => m + a.felder.length, 0)} globale Felder`;
};
