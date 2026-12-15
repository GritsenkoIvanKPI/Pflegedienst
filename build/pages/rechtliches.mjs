import fs from 'fs';
import path from 'path';
import { pageHero, ROOT } from '../lib.mjs';

/* Rechtstexte – Firmendaten vom Kunden bestätigt (21.11.2026): GmbH, Geschäftsführer Sergej Petrenko,
   AG Steinfurt HRB 16206, IK 462556040, keine USt-IdNr. (nicht erforderlich). */

const DS = fs.readFileSync(path.join(ROOT, 'build/content/datenschutz.html'), 'utf8');

const impressum = {
  path: '/impressum/',
  title: 'Impressum – Ambulanter Pflegedienst Funk GmbH',
  description: 'Impressum des Ambulanten Pflegedienstes Funk GmbH, Bahnhofstraße 33, 48477 Hörstel: Anbieterkennzeichnung, Kontakt, Berufsbezeichnung und Verantwortliche.',
  type: 'legal',
  crumbs: [['Impressum']],
  noContact: true,
  body: `${pageHero({
    crumbs: [['Impressum']],
    eyebrow: 'Rechtliches',
    title: 'Impressum',
    lead: 'Angaben gemäß §&nbsp;5 Digitale-Dienste-Gesetz (DDG).',
    compact: true,
    actions: false,
  })}

    <section class="section legal" aria-label="Impressum">
      <div class="container">
        <div class="legal-cards">
          <div data-reveal>
            <h2>Anbieter</h2>
            <p><strong>Ambulanter Pflegedienst Funk GmbH</strong><br>Bahnhofstraße&nbsp;33<br>48477 Hörstel</p>
            <p>Vertreten durch den Geschäftsführer:<br><strong>Sergej Petrenko</strong></p>
          </div>
          <div data-reveal>
            <h2>Kontakt</h2>
            <p>Telefon: <a href="tel:+4954595869825">05459&nbsp;5869825</a><br>Telefax: 05459&nbsp;5869826<br>E-Mail: <a href="mailto:info@pflegedienst-funk.de">info@pflegedienst-funk.de</a></p>
          </div>
          <div data-reveal>
            <h2>Registereintrag</h2>
            <p>Eintragung im Handelsregister<br>Registergericht: Amtsgericht Steinfurt<br>Registernummer: HRB&nbsp;16206</p>
          </div>
          <div data-reveal>
            <h2>Institutionskennzeichen</h2>
            <p>IK-Nummer: 462556040</p>
          </div>
        </div>

        <div class="prose" data-reveal>
          <h2>Berufsbezeichnung und berufsrechtliche Regelungen</h2>
          <p>Olga Speiser&nbsp;– Pflegedienstleitung (PDL) / Verantwortliche Pflegefachkraft gemäß SGB&nbsp;XI<br>Berufsbezeichnung verliehen in: Deutschland</p>

          <h2>Berufsverband</h2>
          <p>Mitglied im Deutschen Berufsverband für Pflegeberufe (DBfK).</p>

          <h2>Verantwortlich für den Inhalt nach §&nbsp;18 Abs.&nbsp;2 MStV</h2>
          <p>Sergej Petrenko, Ambulanter Pflegedienst Funk GmbH, Bahnhofstraße&nbsp;33, 48477 Hörstel</p>

          <h2>Verbraucherstreitbeilegung / Universalschlichtungsstelle</h2>
          <p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>

          <h2>Zentrale Kontaktstelle nach dem Digital Services Act&nbsp;– DSA (Verordnung (EU) 2022/2065)</h2>
          <p>Unsere zentrale Kontaktstelle für Nutzer und Behörden nach Art.&nbsp;11, 12 DSA erreichen Sie wie folgt:</p>
          <p>E-Mail: <a href="mailto:info@pflegedienst-funk.de">info@pflegedienst-funk.de</a><br>Telefon: <a href="tel:+4954595869825">05459&nbsp;5869825</a></p>
          <p>Sonstige Kontaktwege: Ambulanter Pflegedienst Funk GmbH, Bahnhofstraße&nbsp;33, 48477 Hörstel</p>
          <p>Die für den Kontakt zur Verfügung stehenden Sprachen sind: Deutsch.</p>

          <h2>Bildnachweis</h2>
          <p>Die Fotos auf den Seiten „Über uns“, „Kontakt“ und „Medikamentengabe“ sowie die Fotos zum Thema Karriere zeigen den Inhaber und unser Team. Die Fotos auf den Seiten unserer Einsatzgebiete zeigen den jeweiligen Ort. Alle weiteren Fotos auf dieser Website sind Symbolbilder.</p>
        </div>
      </div>
    </section>
`,
};

const datenschutz = {
  path: '/datenschutz/',
  title: 'Datenschutzerklärung – Pflegedienst Funk GmbH',
  description: 'Datenschutzerklärung des Ambulanten Pflegedienstes Funk GmbH: Welche Daten wir verarbeiten, wofür wir sie nutzen und welche Rechte Sie haben – verständlich erklärt.',
  type: 'legal',
  crumbs: [['Datenschutz']],
  noContact: true,
  body: `${pageHero({
    crumbs: [['Datenschutz']],
    eyebrow: 'Rechtliches',
    title: 'Datenschutzerklärung',
    lead: 'Der Schutz Ihrer persönlichen Daten ist uns wichtig. Hier erfahren Sie, welche Daten beim Besuch dieser Website verarbeitet werden und welche Rechte Sie haben.',
    compact: true,
    actions: false,
  })}

    <section class="section legal" aria-label="Datenschutzerklärung">
      <div class="container">
        <div class="prose">
${DS}
        </div>
      </div>
    </section>
`,
};

export default [impressum, datenschutz];
