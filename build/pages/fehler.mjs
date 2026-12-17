import { pageHero, section, cards } from '../lib.mjs';

/* Seite nicht gefunden (auch für ausgeblendete Leistungen und gelöschte Beiträge) */
export default {
  path: '/404/',
  title: 'Seite nicht gefunden | Pflegedienst Funk GmbH',
  description: 'Diese Seite gibt es nicht mehr. Hier finden Sie unsere Leistungen, den Ratgeber und den Kontakt zum Pflegedienst Funk GmbH in Hörstel.',
  robots: 'noindex, follow',
  crumbs: [['Seite nicht gefunden']],
  body: `${pageHero({
    crumbs: [['Seite nicht gefunden']],
    eyebrow: 'Fehler 404',
    title: 'Diese Seite gibt es <em>leider nicht.</em>',
    lead: 'Vielleicht wurde die Seite verschoben oder entfernt. Gern helfen wir Ihnen persönlich weiter&nbsp;– oder Sie finden das Gesuchte über die Links unten.',
    compact: true,
  })}

${section({
    id: 'weiter',
    title: 'Hier geht es <em>weiter.</em>',
    body: cards([
      ['home', 'Startseite', 'Alles über den Pflegedienst Funk GmbH auf einen Blick.', '/'],
      ['hands', 'Leistungen', 'Grundpflege, Behandlungspflege, Hauswirtschaft und mehr.', '/leistungen/'],
      ['doc', 'Ratgeber', 'Verständliche Antworten rund um die Pflege zu Hause.', '/ratgeber/'],
    ]),
  })}
`,
};
