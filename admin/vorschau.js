/* Vorschau im Admin-Bereich: Klick auf Text oder Bild öffnet das Feld im Editor,
   Änderungen aus dem Editor erscheinen sofort, Formulare und Links sind ohne Wirkung. */
(() => {
  if (window.parent === window) return;
  const ORIGIN = self.origin; // auch in der Demo (Vorschau als srcdoc) gleich der Admin-Seite
  const post = (m) => window.parent.postMessage(m, ORIGIN);
  const alle = (k, attr) => document.querySelectorAll(`[${attr}="${k}"]`);

  const ziel = (e) => {
    let t = e.target.closest('[data-cms], [data-cms-bild]');
    if (!t) {
      // Bilder liegen oft unter Verläufen/Overlays
      t = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.matches?.('img[data-cms-bild]')) || null;
    }
    return t;
  };

  document.addEventListener('click', (e) => {
    const t = ziel(e);
    const a = e.target.closest('a[href]');
    const auf = e.target.closest('summary');
    if (t) {
      if (!auf) { e.preventDefault(); e.stopPropagation(); }
      post({ typ: 'klick', k: t.dataset.cms || t.dataset.cmsBild });
      return;
    }
    if (a) {
      const href = a.getAttribute('href');
      e.preventDefault();
      if (href.startsWith('#')) { document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return; }
      if (href.startsWith('/') && !href.startsWith('//')) post({ typ: 'link', href });
    }
  }, true);
  document.addEventListener('submit', (e) => e.preventDefault(), true);

  const bild = (k, src, alt) => alle(k, 'data-cms-bild').forEach((n) => {
    if (src) {
      n.closest('picture')?.querySelectorAll('source').forEach((s) => s.remove());
      n.removeAttribute('srcset');
      n.removeAttribute('sizes');
      n.src = src;
    }
    if (alt != null) n.alt = alt;
  });

  window.addEventListener('message', (e) => {
    if (e.origin !== ORIGIN || e.source !== window.parent) return;
    const m = e.data || {};
    if (m.typ === 'text') alle(m.k, 'data-cms').forEach((n) => { n.innerHTML = m.html; });
    if (m.typ === 'bild') bild(m.k, m.src, m.alt);
    if (m.typ === 'alle') {
      for (const [k, html] of Object.entries(m.texte || {})) alle(k, 'data-cms').forEach((n) => { if (n.innerHTML !== html) n.innerHTML = html; });
      for (const [k, b] of Object.entries(m.bilder || {})) bild(k, b.src, b.alt);
      if (m.y) window.scrollTo({ top: m.y, behavior: 'instant' });
    }
    if (m.typ === 'zeige') {
      document.querySelectorAll('.cms-aktiv').forEach((n) => n.classList.remove('cms-aktiv'));
      const n = [...document.querySelectorAll(`[data-cms="${m.k}"], [data-cms-bild="${m.k}"]`)].find((x) => x.getClientRects().length);
      if (!n) return;
      n.classList.add('cms-aktiv');
      n.closest('details')?.setAttribute('open', '');
      n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
})();
