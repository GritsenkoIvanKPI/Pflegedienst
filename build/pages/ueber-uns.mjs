import { pageHero, breadcrumbNav, img, section, split, cards, facts, ticks, ctaBand, cityBand, icon, ORG_REF, SITE } from '../lib.mjs';
import { TEAM, leitungHtml, teamHtml } from '../team.mjs';

const VALUES = [
  'Menschenwürde und gegenseitiger Respekt sind die Grundlage unseres Handelns.',
  'Wir richten unsere Arbeit nach den Bedürfnissen und Wünschen unserer Kundinnen und Kunden.',
  'Wir fordern und fördern die Qualifikation und Weiterentwicklung aller Mitarbeitenden.',
  'Wir verbessern unsere Leistung und Qualität kontinuierlich.',
  'Das Vertrauen unserer Kundinnen und Kunden zu gewinnen und zu bewahren, liegt uns am Herzen.',
  'Wir begegnen neuen Herausforderungen offen und mit Kreativität.',
  'Soziale, ökologische und wirtschaftliche Aspekte leiten unser Denken und Handeln.',
  'Wir engagieren uns über unsere eigenen Aufgaben hinaus für das Gemeinwohl.',
  'Gute Zusammenarbeit und offene Kommunikation sind der Schlüssel zu unserem Erfolg.',
];

export default {
  path: '/ueber-uns/',
  title: 'Über uns – Ambulanter Pflegedienst Funk GmbH, Hörstel',
  description: 'Ambulante Pflege mit Herz und Verstand: Lernen Sie den Ambulanten Pflegedienst Funk GmbH aus Hörstel kennen – unser Team, unser Leitbild, unsere Bezugspflege.',
  type: 'about',
  crumbs: [['Über uns']],
  heroImage: 'inhaber-sohn',
  ogImage: 'inhaber-sohn',
  schema: [{ '@type': 'AboutPage', '@id': `${SITE}/ueber-uns/#about`, url: `${SITE}/ueber-uns/`, name: 'Über den Pflegedienst Funk GmbH', about: ORG_REF }],
  body: `
    <section class="about-hero" aria-labelledby="page-title">
      <div class="container">${breadcrumbNav([['Über uns']])}</div>
      <div class="container about-hero__grid">
        <div class="about-hero__text">
          <h1 class="about-hero__title" id="page-title" data-reveal>
            <span class="about-hero__kicker">Über uns&nbsp;– Ambulanter Pflegedienst Funk GmbH</span>
            <span class="about-hero__line">Pflege mit Verantwortung.</span>
            <span class="about-hero__line about-hero__accent">Persönlich geführt.</span>
            <span class="about-hero__line">Nah bei den <span class="nowrap"><span class="swash">Menschen.<svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13C50 5 120 3 217 9"/></svg></span><svg class="about-hero__heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-4.7-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.3 12 20 12 20Z"/></svg></span></span>
          </h1>
          <ul class="about-hero__points" role="list" data-reveal>
            <li><span class="about-hero__icon">${icon('calendar')}</span><p><strong>Seit 2011</strong> steht der <strong>Pflegedienst Funk</strong> in Hörstel und der Region für persönliche, verlässliche und herzliche <strong>Pflege.</strong></p></li>
            <li><span class="about-hero__icon">${icon('sprout')}</span><p><strong>Ab dem 01.01.2027</strong> führe ich den Pflegedienst als <strong>Ambulanter Pflegedienst Funk GmbH</strong> weiter&nbsp;– gemeinsam mit einem erfahrenen Team, vertrauten Ansprechpartnern und mit einem klaren Blick in die Zukunft.</p></li>
            <li><span class="about-hero__icon">${icon('users')}</span><p><strong>Als Inhaber</strong> ist es mir wichtig, Bewährtes zu erhalten und unseren Pflegedienst zugleich modern und zukunftsorientiert weiterzuentwickeln. Dabei spielt auch der familiäre Gedanke für mich eine besondere Rolle.</p></li>
            <li><span class="about-hero__icon">${icon('cap')}</span><p><strong>Auch mein Sohn</strong> ist bereits Teil unseres Unternehmens und unterstützt uns unter anderem im IT-Bereich. Gleichzeitig absolviert er die dreijährige Ausbildung zum <strong>Pflegefachmann</strong> und wird unseren Pflegedienst auch künftig aktiv begleiten.</p></li>
            <li><span class="about-hero__icon">${icon('handshake')}</span><p><strong>So verbinden wir Erfahrung, persönliche Verantwortung und die nächste Generation.</strong> Vertrauen, Menschlichkeit und eine verlässliche Versorgung zu Hause stehen für uns als Familie und als gesamtes Team im Mittelpunkt.</p></li>
          </ul>
          <div class="about-hero__actions" data-reveal>
            <a class="btn btn--accent" href="#kontakt">${icon('phone')} Kontakt aufnehmen</a>
            <a class="btn btn--outline" href="/leistungen/">Unsere Leistungen ${icon('arrow')}</a>
          </div>
        </div>
        <figure class="about-hero__media" data-reveal>
          <div class="about-hero__photo media">${img('inhaber-sohn', 'Sergej Petrenko, Inhaber des Ambulanten Pflegedienstes Funk GmbH, mit seinem Sohn im Büro in Hörstel', { lazy: false, priority: true, sizes: '(min-width: 1200px) 46vw, 100vw' })}</div>
          <svg class="about-hero__swoosh" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M4 54C150 50 300 34 396 4"/></svg>
          <figcaption class="about-hero__caption"><span class="about-hero__caption-icon">${icon('users')}</span><span><strong>Sergej Petrenko &amp; Sohn</strong> Gemeinsam für die Zukunft des Pflegedienstes</span></figcaption>
        </figure>
      </div>
      <div class="container">
        <ul class="about-hero__usp" role="list" data-reveal>
          <li>${icon('users')}<span><strong>Erfahrenes Team</strong>Kompetent, engagiert und für Sie da</span></li>
          <li>${icon('home')}<span><strong>Pflege zu Hause</strong>Individuell, sicher und in vertrauter Umgebung</span></li>
          <li>${icon('handshake')}<span><strong>Persönliche Beratung</strong>Einfühlsam, transparent und auf Ihre Situation abgestimmt</span></li>
          <li>${icon('pin')}<span><strong>Regional für Sie da</strong>In Hörstel, Mettingen, Recke, Ibbenbüren und Rheine</span></li>
        </ul>
      </div>
      <svg class="about-hero__wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path class="about-hero__wave-line" d="M0 40C420 0 980 -4 1440 28"/></svg>
    </section>

${section({
    id: 'wer-wir-sind',
    body: split({
      top: true,
      text: `
            <p class="eyebrow">Wer wir sind</p>
            <h2>Pflege ist mehr als eine Dienstleistung&nbsp;– <em>sie ist eine Leistung von Mensch zu&nbsp;Mensch.</em></h2>
            <p class="lead">Zuwendung, Vertrautheit, Aufmerksamkeit und ein feines Gespür dafür, was ein Mensch wirklich braucht: Das gehört für uns zur Pflege dazu.</p>
            <p>Der Pflegedienst Funk ist seit 2011 in Hörstel für pflegebedürftige Menschen und ihre Angehörigen da. Ab dem 01.01.2027 führt ihn die Ambulanter Pflegedienst Funk GmbH weiter&nbsp;– als verlässlicher Partner in Hörstel, Mettingen, Recke, Ibbenbüren, Rheine und den umliegenden Orten.</p>
            <p>Wir versorgen Menschen jeden Alters: nach einer Operation, bei chronischer Krankheit, mit einer Behinderung oder wenn im Alter die Kräfte nachlassen. Unser Ziel ist immer dasselbe&nbsp;– ein würdevolles und möglichst selbstbestimmtes Leben in den eigenen vier Wänden.</p>
            <p>Dafür bieten wir das ganze Spektrum der ambulanten Pflege: von der <a href="/leistungen/grundpflege/">Grundpflege</a> über die medizinische <a href="/leistungen/behandlungspflege/">Behandlungspflege</a> und das professionelle <a href="/leistungen/wundversorgung/">Wundmanagement</a> bis zur <a href="/leistungen/hauswirtschaft/">Hilfe im Haushalt</a>.</p>`,
      aside: `<aside data-reveal>
            ${facts([
    ['calendar', 'Seit 2011', 'Pflegedienst Funk in Hörstel'],
    ['shield', 'Alle Kassen', 'direkte Abrechnung, keine Vorkasse'],
    ['users', 'Bezugspflege', 'möglichst feste Pflegekräfte'],
    ['award', 'DBfK-Mitglied', 'Deutscher Berufsverband für Pflegeberufe'],
  ])}
          </aside>`,
    }),
  })}

    <section class="section dark-panel" id="pflegeleitbild" aria-labelledby="leitbild-title">
      <svg class="curve curve--top curve--navy" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V70C400 20 960 0 1440 30V90Z"/></svg>
      <div class="container">
        <header class="section-head" data-reveal>
          <p class="eyebrow eyebrow--light">Unser Pflegeleitbild</p>
          <h2 id="leitbild-title">Vertrautheit gibt <em>Vertrauen.</em></h2>
          <p class="section-head__lead section-head__lead--light">Die vertraute Umgebung, vertraute Menschen und vertraute Gewohnheiten: Wir tun alles dafür, dass unsere Kundinnen und Kunden trotz körperlicher Einschränkungen ein erfülltes Leben zu Hause führen können. Diese Grundsätze leiten uns jeden Tag.</p>
        </header>
        <ol class="values" role="list">
          ${VALUES.map((v) => `<li data-reveal>${v}</li>`).join('\n          ')}
        </ol>
      </div>
      <svg class="curve curve--bottom curve--white" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V40C500 88 1000 80 1440 20V90Z"/></svg>
    </section>

${section({
    id: 'bezugspflege',
    body: split({
      reverse: true,
      image: 'hero',
      alt: 'Bezugspflegekraft des Pflegedienstes Funk GmbH misst bei einer vertrauten Kundin zu Hause den Blutdruck',
      tall: true,
      mediaCls: 'pos-top',
      text: `
            <p class="eyebrow">So arbeiten wir</p>
            <h2>Bezugspflege: <em>möglichst vertraute Gesichter.</em></h2>
            <p>Beim Pflegedienst Funk GmbH bekommt jeder Mensch, den wir versorgen, möglichst eine feste Bezugspflegekraft. Sie kennt die Gewohnheiten, Wünsche und Besonderheiten genau&nbsp;– und ist für Sie und Ihre Angehörigen erreichbar.</p>
            <p>Möglich macht das eine durchdachte Dienst- und Tourenplanung. Sie stellt nicht nur die bestmögliche Betreuung in den Mittelpunkt, sondern sorgt auch für gute Arbeitsbedingungen in unserem Team. Denn wer zufrieden arbeitet, pflegt mit Ruhe und Aufmerksamkeit.</p>
            ${ticks([
    'Möglichst feste Bezugspflegekräfte, die Ihre Bedürfnisse kennen',
    'Verlässliche Zeiten durch strukturierte Tourenplanung',
    'Kurze Wege in der Kommunikation&nbsp;– auch für Angehörige',
    'Kontinuität, die Vertrauen schafft',
  ])}`,
    }),
  })}

${section({
    id: 'leitung',
    cream: true,
    eyebrow: 'Unsere Leitung',
    title: 'Menschen, die für Sie <em>Verantwortung übernehmen.</em>',
    lead: 'Hinter jeder guten Pflege steht eine gute Organisation. Diese Menschen sorgen dafür, dass bei uns alles zuverlässig ineinandergreift.',
    body: `<!--team:leitung-->${leitungHtml(TEAM.leitung)}<!--/team:leitung-->`,
  })}

${section({
    id: 'team',
    eyebrow: 'Unser Team',
    title: 'Vielfalt, die <em>überzeugt.</em>',
    lead: 'Bei uns arbeitet ein engagiertes Team erfahrener Pflegekräfte. Jede und jeder bringt eigene Stärken und besondere Qualifikationen mit&nbsp;– zusammen decken wir das ganze Spektrum der ambulanten Pflege ab.',
    body: `<!--team:team-->${teamHtml(TEAM.team)}<!--/team:team-->`,
  })}

${section({
    id: 'qualitaet',
    cls: 'section--tight',
    body: `<div class="split split--top">
          <div class="prose" data-reveal>
            <p class="eyebrow">Qualität &amp; Partner</p>
            <h2>Worauf Sie sich <em>verlassen können.</em></h2>
            <p>Wir sind Vertragspartner aller Kranken- und Pflegekassen und rechnen unsere Leistungen direkt mit ihnen ab. Als Mitglied im Deutschen Berufsverband für Pflegeberufe (DBfK) verpflichten wir uns zu professionellen Standards und bilden unser Team regelmäßig fort.</p>
            <p>Auch an Wochenenden und Feiertagen sind wir für unsere Kundinnen und Kunden da. Auf Wunsch besorgen wir Medikamente und Hilfsmittel und vermitteln weitere Hilfsdienste wie einen Hausnotruf.</p>
          </div>
          <div data-reveal>
            ${ticks([
    'Vertragspartner aller Kranken- und Pflegekassen',
    'Mitglied im DBfK',
    'Regelmäßige Fort- und Weiterbildung',
    'Wochenend- und Feiertagsdienst',
    'Besorgung von Medikamenten und Hilfsmitteln',
    'Vermittlung von Hilfsdiensten und Hausnotruf',
  ])}
          </div>
        </div>`,
  })}

${ctaBand({ title: 'Lernen Sie uns <em>persönlich kennen.</em>', text: 'Ob Sie selbst Unterstützung suchen oder für einen Angehörigen anfragen: Wir nehmen uns Zeit für ein unverbindliches Gespräch&nbsp;– am Telefon, in unserem Büro in Hörstel oder bei Ihnen zu Hause.', button: 'Gespräch vereinbaren' })}

${section({
    id: 'karriere-teaser',
    cls: 'section--tight',
    body: `<div class="career-strip" data-reveal>
          <span class="career-strip__icon">${icon('users')}</span>
          <div class="career-strip__text">
            <p class="eyebrow">Karriere</p>
            <h2>Teil unseres Teams <em>werden?</em></h2>
            <p>Wir suchen Menschen, die Pflege mit Herz und Verstand leben&nbsp;– examinierte Pflegefachkräfte ebenso wie Pflegehelferinnen und -helfer.</p>
          </div>
          <div class="career-strip__actions">
            <a class="btn btn--accent" href="/karriere/">Zu den Stellenangeboten ${icon('arrow')}</a>
            <a class="btn btn--outline" href="/karriere/#initiativbewerbung">Initiativ bewerben</a>
          </div>
        </div>`,
  })}

${cityBand('Wir sind für Sie da in')}
`,
};
