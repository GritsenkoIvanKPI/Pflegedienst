/* Demo des Admin-Bereichs für die Vercel-Vorschau (ohne PHP).
   Ersetzt admin/api.php und cms/seite.php im Browser: Entwurf und „veröffentlichte“ Daten liegen nur im
   localStorage dieses Browsers. Die echte Website bleibt unverändert. Logik entspricht cms/lib.php. */
'use strict';
window.FunkDemo = (() => {
  const BASIS = '/admin/demo/';
  const K_ENTWURF = 'funk-demo-entwurf', K_LIVE = 'funk-demo-live';
  const SITE = 'https://pflegedienst-funk.de';
  let F, STD, BS;
  const vorlagen = new Map();

  const lesen = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const schreiben = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); }
    catch { throw new Error('Der Speicher der Demo ist voll (zu viele Bilder). Über das Menü „Demo zurücksetzen“ leeren.'); }
  };
  const holen = (u) => fetch(BASIS + u).then((r) => { if (!r.ok) throw new Error('Demo-Daten fehlen: ' + u); return r; });
  async function laden() {
    if (F) return;
    [F, STD, BS] = await Promise.all(['felder.json', 'standard.json', 'bausteine.json'].map((u) => holen(u).then((r) => r.json())));
  }
  const vorlage = (datei) => {
    if (!vorlagen.has(datei)) vorlagen.set(datei, holen('vorlagen/' + datei + '.html').then((r) => r.text()));
    return vorlagen.get(datei);
  };

  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
  const hh = (s) => h(s).replace(/ /g, '&nbsp;');
  const klartext = (html) => { const d = document.createElement('div'); d.innerHTML = String(html ?? '').replace(/<\/(p|li|h2|h3)>|<br>/g, ' $&'); return d.textContent.replace(/\s+/g, ' ').trim(); };
  const slug = (s) => (String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'eintrag');
  const fuellen = (tpl, w) => tpl.replace(/\{\{([a-z_]+)\}\}/g, (_, k) => w[k] ?? '');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const heute = () => new Date().toISOString().slice(0, 10);

  /* ---------- „Server“ ---------- */
  function bereinigen(e) {
    const r = { texte: {}, bilder: {}, meta: e.meta || {}, kontakt: e.kontakt || {}, leistungen_aus: e.leistungen_aus || [] };
    const std = new Map();
    for (const a of [...F.global, ...F.seiten.flatMap((s) => s.abschnitte)]) for (const f of a.felder) if (f.typ === 'text') std.set(f.k, f.std);
    for (const [k, v] of Object.entries(e.texte || {})) if (std.has(k) && typeof v === 'string' && v !== std.get(k)) r.texte[k] = v.replace(/<script[\s\S]*?<\/script>/gi, '');
    for (const [k, v] of Object.entries(e.bilder || {})) if (v && (v.src || v.alt)) r.bilder[k] = v;
    if (Array.isArray(e.stellen)) {
      const vergeben = new Set();
      r.stellen = e.stellen.filter((s) => s && String(s.title || '').trim()).slice(0, 30).map((s) => {
        let sl = slug(s.title);
        for (let i = 2; vergeben.has(sl); i++) sl = slug(s.title) + '-' + i;
        vergeben.add(sl);
        return { ...s, slug: sl, datum: s.datum || heute() };
      });
    }
    if (Array.isArray(e.beitraege)) {
      const mit = new Set(STD.beitraege.map((b) => b.slug));
      const online = new Set(((lesen(K_LIVE) || {}).beitraege || []).filter((b) => b.eigen).map((b) => b.slug));
      const gesehen = new Set();
      r.beitraege = e.beitraege.filter(Boolean).map((b) => {
        if (!b.eigen) { gesehen.add(b.slug); return b; }
        const titel = String(b.title || '').trim() || 'Neuer Beitrag';
        let sl = b.slug;
        if (!/^[a-z0-9-]{2,60}$/.test(sl || '') || (b.aus && !online.has(sl))) sl = slug(titel);
        const basis = sl;
        for (let i = 2; mit.has(sl) || gesehen.has(sl); i++) sl = basis + '-' + i;
        gesehen.add(sl);
        return { ...b, slug: sl, title: titel, datum: b.datum || heute(), tag: b.tag || 'Ratgeber' };
      });
    }
    return r;
  }
  function bildLesen(datei) {
    return new Promise((ok, fehler) => {
      const img = new Image();
      img.onload = () => {
        const f = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        ok({ ok: true, src: c.toDataURL('image/jpeg', 0.8), w: c.width, h: c.height });
      };
      img.onerror = () => fehler(new Error('Das Bild konnte nicht gelesen werden.'));
      img.src = URL.createObjectURL(datei);
    });
  }
  async function api(aktion, body) {
    await laden();
    if (aktion === 'zustand') {
      const live = lesen(K_LIVE) || {};
      return { felder: F, standard: STD, entwurf: lesen(K_ENTWURF) ?? live, live, csrf: 'demo', team: false };
    }
    if (aktion === 'speichern') {
      const e = bereinigen(body);
      e._stand = Math.random().toString(16).slice(2);
      schreiben(K_ENTWURF, e);
      return { ok: true, entwurf: e };
    }
    if (aktion === 'bild') return bildLesen(body.get('bild'));
    if (aktion === 'veroeffentlichen') {
      schreiben(K_LIVE, lesen(K_ENTWURF) || {});
      return { ok: true, meldung: 'Veröffentlicht – in der Demo nur in diesem Browser, die echte Website bleibt unverändert.' };
    }
    if (aktion === 'verwerfen') {
      const live = lesen(K_LIVE) || {};
      schreiben(K_ENTWURF, live);
      return { ok: true, entwurf: live };
    }
    throw new Error('Unbekannte Aktion.');
  }
  function zuruecksetzen() { localStorage.removeItem(K_ENTWURF); localStorage.removeItem(K_LIVE); }

  /* ---------- Seiten zusammensetzen (wie cms/lib.php, Vorschau-Modus) ---------- */
  function daten() {
    const d = lesen(K_ENTWURF) ?? lesen(K_LIVE) ?? {};
    return {
      texte: d.texte || {}, bilder: d.bilder || {}, kontakt: { ...STD.kontakt, ...(d.kontakt || {}) },
      stellen: Array.isArray(d.stellen) ? d.stellen : STD.stellen,
      beitraege: Array.isArray(d.beitraege) ? d.beitraege : STD.beitraege,
      leistungen_aus: d.leistungen_aus || [],
    };
  }
  function ausgeblendet(d) {
    const weg = d.leistungen_aus.map((s) => `/leistungen/${s}/`);
    const sichtbar = new Set(d.beitraege.filter((b) => !b.aus).map((b) => b.slug));
    for (const b of STD.beitraege) if (!sichtbar.has(b.slug)) weg.push(`/ratgeber/${b.slug}/`);
    return weg;
  }
  function beitraege(d) {
    const eigene = d.beitraege.filter((b) => b.eigen && !b.aus).sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
    return [...eigene, ...d.beitraege.filter((b) => !b.eigen && !b.aus)];
  }
  const bildTag = (b, alt, extra = ' loading="lazy"') => `<img src="${h(b.src)}"${b.w && b.h ? ` width="${b.w}" height="${b.h}"` : ''}${extra} alt="${h(alt)}">`;
  function karte(b, art) {
    const bild = b.eigen ? bildTag(b.bild?.src ? b.bild : { src: '/assets/img/og-image.jpg' }, b.alt || '') : b.bild;
    const t = (v) => (b.eigen ? h(v) : String(v ?? ''));
    return fuellen(BS[art], { slug: h(b.slug), tag: t(b.tag), title: t(b.title), short: t(b.short), bild });
  }
  const bereich = (html, name, neu) => html.replace(new RegExp(`<!--cms:${esc(name)}-->[\\s\\S]*?<!--/cms:${esc(name)}-->`), () => `<!--cms:${name}-->${neu}<!--/cms:${name}-->`);
  function stellenHtml(stellen) {
    const werte = (j) => ({ icon: j.icon || 'heart', category: hh(j.category), title: hh(j.title), title_attr: h(String(j.title || '').replace(/ /g, ' ')), text: hh(j.text), time: hh(j.time), place: hh(j.place), requirement: hh(j.requirement), slug: h(j.slug) });
    let liste = stellen.length
      ? fuellen(BS.stellenAnzahl, { anzahl: String(stellen.length) }) + '\n        <ul class="vacancies" role="list">\n          ' + stellen.map((j) => fuellen(BS.stelle, werte(j))).join('\n          ') + '\n        </ul>'
      : BS.stellenLeer;
    if (stellen.length === 1) liste = liste.replace('1 offene Stellen', '1 offene Stelle');
    return [liste, stellen.map((j) => fuellen(BS.stelleOption, werte(j))).join('\n')];
  }
  function kontaktPaare(alt, neu) {
    const p = {};
    const tel = (nr) => { nr = nr.trim(); const z = nr.replace(/\D/g, ''); return [nr, nr.replace(/ /g, '&nbsp;'), '49' + z.replace(/^0+/, ''), '+49 ' + nr.replace(/^0+/, '')]; };
    for (const k of ['telefon', 'fax']) {
      if (!alt[k] || !neu[k] || alt[k] === neu[k]) continue;
      const a = tel(alt[k]), n = tel(neu[k]);
      for (const i of [3, 1, 0, 2]) p[a[i]] = n[i];
    }
    const waAlt = alt.whatsapp || alt.telefon, waNeu = neu.whatsapp || waAlt;
    if (waAlt && (Object.keys(p).length || waNeu !== waAlt)) p['wa.me/' + tel(waAlt)[2]] = 'wa.me/' + tel(waNeu)[2];
    if (neu.email && neu.email !== alt.email) p[alt.email] = neu.email;
    const adr = (d) => [d.strasse, d.plz + ' ' + d.ort];
    for (const i of [0, 1]) {
      const a = adr(alt)[i], n = adr(neu)[i];
      if (a === n || !n.trim()) continue;
      p[a.replace(/ /g, '&nbsp;')] = h(n).replace(/ /g, '&nbsp;');
      p[encodeURIComponent(a)] = encodeURIComponent(n);
      p[a] = h(n);
    }
    if (alt.von !== neu.von || alt.bis !== neu.bis) for (const s of ['–', ' – ', '-']) p[alt.von + s + alt.bis] = h(neu.von) + s + h(neu.bis);
    return p;
  }
  function anwenden(html, pfad, d) {
    const weg = ausgeblendet(d);
    if (html.includes('<!--cms:stellen')) {
      const [liste, optionen] = stellenHtml(d.stellen);
      html = bereich(bereich(html, 'stellen', liste), 'stellen-optionen', optionen);
    }
    if (html.includes('<!--cms:beitraege')) {
      const alle = beitraege(d);
      const li = (b, art, einzug = '          ') => `\n${einzug}<li data-reveal>${karte(b, art)}</li>`;
      html = bereich(html, 'beitraege-start', alle.slice(0, 3).map((b) => li(b, 'beitrag')).join('') + '\n        ');
      html = alle.length
        ? bereich(html, 'beitraege-liste', `\n          <div class="post-feature__main" data-reveal>${karte(alle[0], 'beitragBreit')}</div>\n          <ul class="post-rows" role="list">${alle.slice(1).map((b) => li(b, 'beitragZeile', '            ')).join('')}\n          </ul>\n        `)
        : bereich(html, 'beitraege-liste', '<p>Bald finden Sie hier neue Beiträge.</p>');
      const aktuell = (pfad.match(/^\/ratgeber\/([a-z0-9-]+)\/$/) || [])[1];
      html = bereich(html, 'beitraege-weitere', alle.filter((b) => b.slug !== aktuell).slice(0, 3).map((b) => li(b, 'beitragZeile')).join('') + '\n        ');
    }
    for (const url of weg) {
      const q = esc(url);
      html = html.replace(new RegExp(`<!--weg:${q}-->[\\s\\S]*?<!--/weg:${q}-->`, 'g'), '');
      html = html.replace(new RegExp(`<a\\b[^>]*\\bhref="${q}(?:#[^"]*)?"[^>]*>([\\s\\S]*?)</a>`, 'g'), '$1');
    }
    html = html.replace(/(data-cms="(k[0-9a-f]{8})"[^>]*>)([\s\S]*?)(<!--\/\2-->)/g, (m, a, k, _, z) => (k in d.texte ? a + d.texte[k] + z : m));
    html = html.replace(/<img\b[^>]*\bdata-cms-bild="(b[0-9a-f]{8})"[^>]*>/g, (tag, k) => {
      const b = d.bilder[k];
      if (!b) return tag;
      if (b.src) {
        const behalten = ['class', 'loading', 'fetchpriority', 'decoding', 'data-cms-bild'].map((a) => (tag.match(new RegExp(`\\s${a}="[^"]*"`)) || [''])[0]).join('');
        const alt = (tag.match(/\salt="([^"]*)"/) || [, ''])[1];
        tag = `<img${behalten} src="${h(b.src)}"${b.w ? ` width="${b.w}" height="${b.h}"` : ''} alt="${alt}">`;
      }
      if (b.alt) tag = tag.replace(/\salt="[^"]*"/, ` alt="${h(b.alt)}"`);
      return tag;
    });
    const p = kontaktPaare(STD.kontakt, d.kontakt);
    const keys = Object.keys(p).sort((a, b) => b.length - a.length);
    if (keys.length) html = html.replace(new RegExp(keys.map(esc).join('|'), 'g'), (m) => p[m]);
    // Vorschau-Hilfen; <base>, weil die Seite als srcdoc geladen wird
    html = html.replace('<head>', `<head>\n  <base href="${location.origin}/">`);
    html = html.replace('</head>', '  <meta name="robots" content="noindex">\n  <link rel="stylesheet" href="/admin/vorschau.css">\n</head>');
    return html.replace('</body>', '<script src="/admin/vorschau.js"></script>\n</body>');
  }
  function datum(iso) {
    const t = new Date(iso + 'T12:00:00');
    return isNaN(t) ? iso : t.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  async function beitragHtml(b) {
    const tpl = await vorlage('_beitrag');
    const toc = [];
    const text = String(b.text || '').replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
      let id = slug(klartext(inner)) || 'abschnitt';
      if (toc.some((t) => t.id === id)) id += '-' + (toc.length + 1);
      toc.push({ id, t: klartext(inner) });
      return `<h2 id="${id}">${inner}</h2>`;
    });
    const woerter = Math.max(1, klartext((b.einleitung || '') + ' ' + text).split(/\s+/).length);
    const titel = klartext(b.title || '');
    const bild = b.bild || {};
    let out = fuellen(tpl, {
      slug: h(b.slug), kurztitel: h(b.title), seitentitel: h((titel.length > 70 ? titel.slice(0, 69) + '…' : titel) + ' | Pflegedienst Funk GmbH'),
      beschreibung: h(b.beschreibung || b.short || ''), titel_text: h(titel), titel: h(b.title), kategorie: h(b.tag), einleitung: h(b.einleitung),
      bild_alt: h(b.alt), bild_absolut: h(SITE + (bild.src || '')), datum_iso: h(b.datum || heute()), datum: h(datum(b.datum || heute())),
      minuten: String(Math.max(1, Math.round(woerter / 200))), text,
      toc: toc.map((x) => `<li><a href="#${x.id}">${h(x.t)}</a></li>`).join('\n              '),
    });
    if (!toc.length) out = out.replace(/<!--cms:toc-->[\s\S]*?<!--\/cms:toc-->/, '');
    if (bild.src) out = out.replace(/(<figure class="page-hero__media[^"]*"[^>]*>)<img\b[^>]*>/, (_, a) => a + bildTag(bild, b.alt || '', ' fetchpriority="high"'));
    else out = out.replace(/<figure class="page-hero__media[\s\S]*?<\/figure>/, '').replace('class="page-hero"', 'class="page-hero page-hero--noimg"');
    return out;
  }
  /** Fertige Vorschau-Seite für einen Pfad */
  async function html(pfad) {
    await laden();
    const d = daten();
    const seite = F.seiten.find((s) => s.pfad === pfad);
    let roh;
    if (seite) roh = await vorlage(seite.datei);
    else {
      const m = pfad.match(/^\/ratgeber\/([a-z0-9-]+)\/$/);
      const b = m && d.beitraege.find((x) => x.slug === m[1] && x.eigen);
      roh = b ? await beitragHtml(b) : await vorlage('_404');
    }
    return anwenden(roh, pfad, d);
  }

  return { api, html, zuruecksetzen };
})();
