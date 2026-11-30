import { icon, pageHero, section, split, cards, facts, callout, steps, ticks, faq, related, cityBand, ctaBand, articleTeaser, AREA_SERVED, ORG_REF, SITE } from '../lib.mjs';

const FAQ = [
  ['Wie kann Haushaltshilfe finanziert werden?', 'Je nach persönlicher Situation und individuellem Leistungsanspruch kann hauswirtschaftliche Unterstützung über Leistungen der Pflegeversicherung finanziert werden. Was in Ihrem Fall möglich ist, prüfen wir gern gemeinsam mit Ihnen.'],
  ['Woher weiß ich, welche Leistungen mir zustehen?', 'Das hängt unter anderem von Ihrem Pflegebedarf und den verfügbaren Leistungen Ihrer Pflegekasse ab. Wir beraten Sie persönlich, erklären Ihnen verständlich die Finanzierung und übernehmen auf Wunsch die direkte Abrechnung mit Ihrer Pflegekasse.'],
  ['Putzen Sie auch die ganze Wohnung?', 'Wir übernehmen die Reinigung der Räume, die Sie im Alltag nutzen, also etwa Küche, Bad, Schlafzimmer und Wohnbereich. Große Sonderaufgaben wie eine Grundreinigung nach einem Umzug oder Gartenarbeit gehören nicht zur hauswirtschaftlichen Versorgung der Pflegekasse.'],
  ['Kann ich Hauswirtschaft ohne Pflege buchen?', 'Das ist je nach individuellem Leistungsanspruch möglich: Viele unserer Klientinnen und Klienten beginnen mit Hilfe im Haushalt und nehmen später bei Bedarf Grundpflege dazu. Sprechen Sie uns an, wir finden eine passende Lösung.'],
  ['Kommt jedes Mal dieselbe Person?', 'Wir planen möglichst feste Zuständigkeiten, damit Sie vertraute Menschen im Haus haben, die Ihre Gewohnheiten kennen. Bei Urlaub oder Krankheit übernimmt eine Vertretung aus demselben Team.'],
];

const HOUSE_LINE = `
        <svg class="house-line" viewBox="0 0 1200 130" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
          <path d="M0 108C340 132 640 92 1010 84V50l42-36 42 36v34c40 0 72 2 106 8"/>
          <path d="M1052 76s-17-10-17-22a9.4 9.4 0 0 1 17-5.5 9.4 9.4 0 0 1 17 5.5c0 12-17 22-17 22Z"/>
        </svg>`;

export default {
  path: '/leistungen/hauswirtschaft/',
  title: 'Hilfe im Haushalt für Senioren | Pflegedienst Funk GmbH',
  description: 'Hauswirtschaftliche Versorgung in Hörstel und Umgebung: Einkaufen, Kochen, Wäsche, Reinigung. Wir beraten Sie zur Finanzierung. Tel. 05459 5869825.',
  type: 'service',
  nav: 'leistungen',
  crumbs: [['Leistungen', '/leistungen/'], ['Hauswirtschaft']],
  heroImage: 'hauswirtschaft',
  ogImage: 'hauswirtschaft',
  faq: FAQ,
  schema: [{
    '@type': 'Service',
    '@id': `${SITE}/leistungen/hauswirtschaft/#service`,
    name: 'Hauswirtschaftliche Versorgung und Hilfe im Haushalt',
    serviceType: 'Ambulante Pflege – Hauswirtschaftliche Versorgung',
    provider: ORG_REF,
    areaServed: AREA_SERVED,
    url: `${SITE}/leistungen/hauswirtschaft/`,
  }],
  body: `${pageHero({
    crumbs: [['Leistungen', '/leistungen/'], ['Hauswirtschaft']],
    eyebrow: 'Leistung · Hilfe im Haushalt',
    title: 'Hauswirtschaftliche <em>Versorgung.</em>',
    lead: 'Einkaufen, Kochen, Wäsche, ein sauberes Zuhause und weitere Unterstützung im Alltag&nbsp;– wir entlasten Sie zuverlässig, wenn der Haushalt zur Last wird, und sorgen dafür, dass Sie sich in Ihrem Zuhause weiterhin wohlfühlen.',
    image: 'hauswirtschaft',
    imageAlt: 'Mitarbeiterin des Pflegedienstes Funk GmbH bereitet mit einer älteren Dame in der Küche Gemüse zu',
    checks: ['Je nach Pflegegrad stehen verschiedene Möglichkeiten zur Finanzierung der hauswirtschaftlichen Unterstützung zur Verfügung.', 'Wir beraten Sie individuell, prüfen gemeinsam die passende Leistung und übernehmen auf Wunsch die direkte Abrechnung mit Ihrer Pflegekasse.'],
  })}

${section({
    id: 'was-ist',
    body: split({
      top: true,
      text: `
            <p class="eyebrow">Was ist hauswirtschaftliche Versorgung?</p>
            <h2>Ein gepflegter Haushalt ist ein Stück <em class="swash">Lebensqualität.<svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13C50 5 120 3 217 9"/></svg></em></h2>
            <p class="lead">Hauswirtschaftliche Versorgung unterstützt Menschen dabei, ihren Alltag zu Hause weiterhin gut und selbstbestimmt zu bewältigen. Je nach persönlicher Situation und individuellem Leistungsanspruch kann die Unterstützung über Leistungen der Pflegeversicherung finanziert werden. <span class="nowrap">Wir beraten Sie</span> zu den passenden Möglichkeiten.</p>
            <ul class="intro-points" role="list">
              <li>${icon('cart')}<p>Oft beginnt es schleichend. Die <strong>Einkaufstasche</strong> wird zu schwer, das Kochen für eine Person zu mühsam oder das Sauberhalten der Wohnung kostet mehr Kraft. Mit unserer Haushaltshilfe bleibt der Alltag geordnet&nbsp;– und Sie behalten Zeit und Energie für das, was Ihnen Freude macht.</p></li>
              <li>${icon('heart')}<p>Das gilt nicht nur im Alter. Auch nach einer Operation, bei einer Erkrankung, die viel Energie kostet, oder mit einer Behinderung kann Hilfe im Haushalt den entscheidenden Unterschied machen.</p></li>
            </ul>`,
      aside: `<aside class="split__aside" data-reveal>
            ${facts([
    ['home', 'Bei Ihnen zu Hause', 'Unterstützung in Ihren gewohnten Abläufen'],
    ['coins', 'Individuelle Finanzierung', 'über Leistungen der Pflegeversicherung'],
    ['users', 'Vertraute Ansprechpartner', 'möglichst feste Bezugspersonen'],
    ['doc', 'Direkte Abrechnung', 'auf Wunsch mit Ihrer Pflegekasse'],
  ])}
          </aside>`,
    }) + HOUSE_LINE,
  })}

${section({
    id: 'leistungen',
    cream: true,
    eyebrow: 'Was wir für Sie tun',
    title: 'Hilfe im Haushalt, <em>wie Sie sie brauchen.</em>',
    lead: 'Wir richten uns nach Ihren Gewohnheiten. Wo das Geschirr steht und wie Sie Ihre Wäsche falten, bestimmen Sie.',
    body: cards([
      ['home', 'Reinigung der Wohnung', 'Staubsaugen, Wischen, Bad und Küche putzen, Betten frisch beziehen&nbsp;– in den Räumen, die Sie täglich nutzen.'],
      ['heart', 'Kochen und Mahlzeiten', 'Gemeinsam oder für Sie kochen, Mahlzeiten vorbereiten und auf eine ausgewogene Ernährung achten.'],
      ['route', 'Einkaufen und Besorgungen', 'Lebensmittel einkaufen, Rezepte einlösen und Medikamente oder Hilfsmittel besorgen.'],
      ['hands', 'Wäsche', 'Waschen, Aufhängen, Bügeln und Einräumen. Kleidung bleibt gepflegt und griffbereit.'],
      ['clock', 'Struktur im Alltag', 'Ein fester Rhythmus gibt Halt, gerade bei beginnender Vergesslichkeit oder nach einem Klinikaufenthalt.'],
      ['users', 'Vermittlung weiterer Hilfen', 'Wir vermitteln Hilfsdienste und einen Hausnotruf, wenn Sie zusätzliche Sicherheit möchten.'],
    ]),
  })}

${section({
    id: 'angehoerige',
    body: split({
      image: 'beratung-tall',
      tall: true,
      alt: 'Pflegeberaterin des Pflegedienstes Funk GmbH spricht mit einem älteren Herrn und seiner Tochter am Küchentisch',
      text: `
            <p class="eyebrow">Entlastung für Familien</p>
            <h2>Mehr Zeit füreinander, <em>weniger Pflichten.</em></h2>
            <p>Viele Angehörige erledigen Einkauf und Putzen neben Beruf und eigener Familie. Das geht eine Weile gut&nbsp;– und dann nicht mehr. Wenn wir den Haushalt übernehmen, bleibt bei Ihren Besuchen Zeit für Gespräche, Spaziergänge und gemeinsame Stunden.</p>
            ${ticks([
    'Verlässliche Termine, auf die sich die ganze Familie einstellen kann',
    'Ein Blick von außen: Wir merken, wenn sich etwas verändert',
    'Kombinierbar mit <a href="/leistungen/grundpflege/">Grundpflege</a> und <a href="/leistungen/verhinderungspflege/">Verhinderungspflege</a>',
    'Unterstützung in Hörstel, Mettingen, Recke, Ibbenbüren und Rheine',
  ])}`,
    }),
  })}

${section({
    id: 'ablauf',
    cls: 'steps',
    center: true,
    eyebrow: 'So läuft es ab',
    title: 'So kommen Sie zu Ihrer <em>Haushaltshilfe.</em>',
    body: steps([
      ['Kurzes Telefonat', 'Sie erzählen uns, wobei Sie Hilfe brauchen. Wir besprechen Ihre Situation und klären, welche Möglichkeiten für Sie infrage kommen.'],
      ['Besuch und Plan', 'Wir kommen vorbei, schauen uns den Haushalt an und legen mit Ihnen Aufgaben, Tage und Uhrzeiten fest.'],
      ['Regelmäßige Hilfe', 'Möglichst dieselbe vertraute Ansprechpartnerin kommt zu den vereinbarten Zeiten. Auf Wunsch rechnen wir direkt mit Ihrer Pflegekasse ab.'],
    ]),
  })}

${section({
    id: 'kosten',
    body: `<div class="pay-panel" data-reveal>
          <div class="pay-panel__grid">
            <div class="pay-panel__main">
              <p class="pay-panel__tag">Kosten &amp; Finanzierung</p>
              <div class="pay-panel__head">${icon('coins')}<h2>Wer bezahlt die <em class="swash">Haushaltshilfe?<svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13C50 5 120 3 217 9"/></svg></em></h2></div>
              <div class="pay-panel__text">
                <p>Je nach persönlicher Situation und individuellem Leistungsanspruch kann hauswirtschaftliche Unterstützung über Leistungen der Pflegeversicherung finanziert werden.</p>
                <p>Welche Möglichkeiten für Sie infrage kommen, hängt unter anderem von Ihrem Pflegebedarf und den verfügbaren Leistungen Ihrer Pflegekasse ab.</p>
              </div>
            </div>
            <div class="pay-panel__card">
              <h3>${icon('clipboard')} Leistungen prüfen</h3>
              <p>Viele Familien wissen nicht, welche Leistungen der Pflegeversicherung ihnen zur Verfügung stehen. Eine persönliche Beratung lohnt sich&nbsp;– wir prüfen gemeinsam mit Ihnen, welche Möglichkeiten genutzt werden können.</p>
            </div>
          </div>
          <div class="pay-panel__foot">
            ${icon('users')}
            <p><strong>Wir beraten Sie persönlich zu den passenden Möglichkeiten,</strong> erklären Ihnen verständlich die Finanzierung und übernehmen&nbsp;– wenn möglich&nbsp;– die direkte Abrechnung mit Ihrer Pflegekasse.</p>
            <a class="btn btn--accent" href="#kontakt">Jetzt beraten lassen ${icon('arrow')}</a>
          </div>
          <svg class="pay-panel__wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 24C200 24 420 64 640 64S1040 14 1200 14s180 18 240 24V80H0Z"/></svg>
        </div>`,
  })}

${ctaBand({ title: 'Der Haushalt wird zu viel? <em>Wir packen mit an.</em>', text: 'Rufen Sie uns an oder fordern Sie einen Rückruf an. Wir prüfen, welche Leistungen Ihrer Pflegekasse Sie nutzen können, und finden passende Termine.' })}

${faq(FAQ, { title: 'Fragen zur <em>Haushaltshilfe.</em>', lead: 'Antworten rund um Hilfe im Haushalt, Finanzierung und Abrechnung mit der Pflegekasse.' })}

${articleTeaser('pflegegrad-pflegeleistungen')}

${related(['grundpflege', 'verhinderungspflege', 'pflegeberatung-37-3'])}

${cityBand('Hilfe im Haushalt in')}
`,
};
