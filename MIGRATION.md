# Umzug: WordPress-Hosting → klassischer Webspace (beides DomainFactory)

Stand der Prüfung: 18.12.2026. Reihenfolge einhalten – erst wenn ein Schritt abgehakt ist, den nächsten beginnen.

## Stand 22.12.2026: Website umgezogen (Etappe 1 erledigt)

- Neuer Webspace: DF „Webhosting Standard“, Auftrag **A747057** (cPanel, LiteSpeed, PHP 8.3, Rechenzentrum DE), IP **92.205.2.52**, cPanel-Benutzer `ubyu0i4netw5`, Dokumentenstamm `public_html`. Zugang per SFTP mit SSH-Schlüssel (keine Shell).
- cPanel: Domain `pflegedienst-funk.de` angelegt (teilt `public_html`), E-Mail-Routing = **Remote-Mail-Exchanger**.
- DNS (Auftrag A719323 → Nameserver-Einstellungen): Verknüpfung mit Managed WordPress aufgehoben, neu: `A @ → 92.205.2.52`, `CNAME www → pflegedienst-funk.de`; der von DF automatisch angelegte `A @ → DomainFactory` wurde gelöscht. SPF jetzt `v=spf1 ip4:92.205.2.52 include:ispgateway.de include:secureserver.net ~all`. MX, DKIM, DMARC, TXT unverändert.
- SSL: AutoSSL ist im Tarif nicht verfügbar. Zertifikat **Let's Encrypt** (pflegedienst-funk.de + www), manuell in cPanel → SSL/TLS → SSL-Websites verwalten installiert, **gültig bis 22.03.2027 – vor Ablauf erneuern** (HTTP-01 über SFTP, danach in cPanel neu einfügen).
- Geprüft nach Umstellung: SSL gültig, alle 24 Seiten 200, Weiterleitungen 301/410, Schutz 403, canonical, robots.txt, kein noindex auf der echten Domain, Kontaktformular sendet.
- 23.12.2026: DF hat die Domain in Auftrag A747057 umgezogen; DNS danach identisch (Abgleich mit Snapshot).
- 24.12.2026: Postfach info@ umgezogen: im alten Auftrag „Konto löschen“, dann im neuen Platz 640941 (Ablaufdatum 22.12.2028 = A747057) neu angelegt und dabei „Konto wiederherstellen“ gewählt → alle E-Mails übernommen. Neues Passwort. Geprüft: IMAP/POP3/SMTP-Login, Kontaktformular kommt im Posteingang an, DNS unverändert.
- Offen: Outlook auf beiden PCs (neues Passwort, später IMAP) + Handy; danach Auftrag A719323 kündigen (inkl. technischer Domain und o.janke@).

## 0. Ist-Zustand (geprüft per DNS-Abfrage)

| Was | Wert heute | Wo es liegt |
|---|---|---|
| Nameserver | `ns.namespace4you.de`, `ns2.namespace4you.de` | **DomainFactory** (DNS wird dort verwaltet) |
| Website `@` und `www` (A) | `160.153.0.182` | **DomainFactory „Managed Hosting für WordPress“ (Deluxe)** – technisch auf GoDaddy-Servern (Verwaltung unter host.secureserver.net) |
| E-Mail (MX) | `0 smtp.secureserver.net`, `10 mailstore1.secureserver.net` | **DomainFactory „Professional Email“** (technisch auf GoDaddy-Servern) – Postfächer `info@` (Pro Light, im Paket) und `o.janke@` (Pro Light) |
| `mail.pflegedienst-funk.de` | → `pop.secureserver.net` | GoDaddy |
| SPF (TXT) | `v=spf1 include:ispgateway.de include:secureserver.net ~all` | erlaubt DomainFactory **und** GoDaddy |
| DMARC (`_dmarc`, TXT) | `v=DMARC1; p=none; fo=1; rua=mailto:info@pflegedienst-funk.de` | – |
| Google Search Console (TXT) | `google-site-verification=Wusl5A09…` | Domain-Bestätigung – **nicht löschen** |
| Sonstiges TXT | `DC6057741` | unbekannt – **nicht löschen** |
| Webspace neu | `7193233113878.hostingkunde.de` → `80.67.16.8` | DomainFactory |

**Wichtigste Erkenntnis:** Die E-Mail ist ein eigenes DomainFactory-Produkt („Professional Email“, läuft auf GoDaddy-Servern – daher `secureserver.net`). Sie ist vom Webspace unabhängig.
Für den Website-Umzug werden **nur die zwei A-Einträge** (`@` und `www`) geändert. Alles, was mit E-Mail zu tun hat, bleibt unangetastet.

## 1. Vor dem Umzug – mit dem Kunden klären

- [x] E-Mail-Produkt geklärt: DF-Kundenmenü → „E-Mail & Office“ → Professional Email, Postfächer info@ und o.janke@ (geprüft 18.12.2026).
- [x] Alte WordPress-Seite geklärt: DF „Managed Hosting für WordPress“, Paket Deluxe (geprüft 18.12.2026). Kein separates GoDaddy-Konto nötig.
- [ ] Klären, ob zum Auftrag ein klassischer Webspace mit SFTP/PHP gehört (die Adresse 7193233113878.hostingkunde.de deutet darauf hin) – dorthin kommt die neue Seite.
- [ ] Wie werden die Mails gelesen (Outlook, Handy, Webmail)? Liegen sie per IMAP auf dem Server oder per POP3 nur auf einem PC?
- [ ] **Den E-Mail-Tarif („Professional Email“) NICHT kündigen**, nur ggf. später den alten WordPress-Hosting-Tarif – und zwar erst, wenn die neue Seite mind. 4 Wochen stabil läuft. Vor jeder Kündigung prüfen, dass die E-Mail ein eigener Tarif ist.
- [ ] Wer hat Zugang zu Google Search Console (Domain-Property `pflegedienst-funk.de`)? Bitte den Entwickler als Nutzer hinzufügen.
- [ ] Wofür steht der TXT-Eintrag `DC6057741`? (vermutlich eine alte Bestätigung – trotzdem stehen lassen)

Die Mail-Einstellungen werden erst angefasst, wenn diese Fragen beantwortet sind – und für den Umzug ist das auch gar nicht nötig.

## 2. Sicherung der alten Website

- [ ] **Sicherung im WordPress-Hosting:** „Mein Hosting“ → pflegedienst-funk.de → „Backups“ → „Jetzt sichern“. Diese Backups liegen nur im Tarif und verschwinden bei dessen Kündigung.
- [ ] **Kopie auf den eigenen Rechner:** In WordPress („Website bearbeiten“) das Plugin „UpdraftPlus“ installieren → „Jetzt sichern“ → alle Teile (Datenbank, Plugins, Themes, Uploads, Sonstige) herunterladen. Alternativ unter „Einstellungen“ SFTP + phpMyAdmin (Datenbank exportieren).
- [ ] Datei sicher ablegen (nicht im Git-Repository).
- [x] Zusätzlich statische Kopie (HTML + Bilder) erstellt: `backup-alte-wordpress-2026-12-18/` (lokal, 591 Dateien, nicht im Repository).
- [ ] Screenshot der DNS-Zone bei DomainFactory machen (alle Einträge), damit jeder Wert wiederhergestellt werden kann.

## 3. Hochladen und auf der Test-Adresse prüfen

1. Lokal: `npm run build`, dann **`node build/paket.mjs --erstinstall`** → Ordner `upload/` enthält nur die Website-Dateien (kein `.env`, keine Kundenfotos, keine Verträge). Beim allerersten Upload ist `admin/config.php` (Startpasswort) dabei.
2. DomainFactory-Kundenmenü:
   - PHP-Version **8.1 oder neuer** einstellen (GD-Erweiterung für den Bild-Upload im Admin ist bei DF standardmäßig aktiv).
   - Inhalt von `upload/` per **SFTP** in das Webverzeichnis der Domain laden (inkl. der versteckten Datei `.htaccess`).
   - Ordner `inhalte/` muss für PHP **beschreibbar** sein (bei DF standardmäßig der Fall; sonst Rechte 755).
3. Test unter `http://7193233113878.hostingkunde.de/` (wird über `X-Robots-Tag: noindex` aus Google herausgehalten):
   - [ ] Alle Seiten öffnen, Handy-Ansicht prüfen
   - [ ] `/admin/` → Anmeldung mit Startpasswort → neues Passwort vergeben → eine Kleinigkeit ändern → „Veröffentlichen“ → wieder zurücksetzen
   - [ ] Kontaktformular und Bewerbungsformular absenden → Mail kommt in info@ an? (auch Spam-Ordner prüfen)
4. **SSL** im DF-Kundenmenü für `pflegedienst-funk.de` **und** `www.pflegedienst-funk.de` aktivieren (Let's Encrypt). Das Zertifikat wird erst ausgestellt, wenn die Domain auf DF zeigt – deshalb gleich nach Schritt 5 kontrollieren.

Spätere Updates: `node build/paket.mjs` (ohne `--erstinstall`). **Auf dem Server niemals `inhalte/` oder `admin/config.php` überschreiben oder löschen** – dort liegen die Änderungen des Kunden und sein Passwort.

## 4. Umstellung (DNS bei DomainFactory)

Am besten an einem Werktag vormittags.

- [ ] 24 Stunden vorher: TTL der A-Einträge `@` und `www` auf 300 Sekunden senken (falls DF das erlaubt).
- [ ] **Nur diese zwei Einträge ändern:**

  | Name | Typ | alt | neu |
  |---|---|---|---|
  | `@` | A | 160.153.0.182 | IP des DF-Webspace (im Kundenmenü ablesen; der Test-Host zeigt aktuell auf 80.67.16.8) |
  | `www` | A (oder CNAME) | 160.153.0.182 | dieselbe IP wie `@` |

  Bei DomainFactory genügt meist: Domain im Kundenmenü dem Webspace zuordnen („Domain-Ziel“ → Verzeichnis) – dann **MX-/TXT-Einträge anschließend kontrollieren**, ob sie unverändert geblieben sind.
- [ ] **Nicht ändern:** MX (`smtp.secureserver.net`, `mailstore1.secureserver.net`), `mail`, SPF, `_dmarc`, `google-site-verification`, `DC6057741`, sowie alle weiteren Einträge (z. B. `autodiscover`, `_domainkey`, falls vorhanden).
- [ ] Keine IPv6-(AAAA-)Einträge vorhanden – nichts zu tun.

## 5. Nach dem Go-live (am selben Tag)

- [ ] `https://pflegedienst-funk.de` zeigt die neue Seite, Schloss-Symbol ok, `http://` und `www.` leiten auf `https://pflegedienst-funk.de/` um
- [ ] Weiterleitungen testen (alle 301, außer den als „Gone/410“ markierten):

  | Alte Adresse | Ergebnis |
  |---|---|
  | `/kontakt/`, `/karriere/`, `/impressum/`, `/datenschutz/`, `/` | gleiche Adresse (200) |
  | `/?page_id=10` / `2230` / `2228` / `2357` / `3` / `21` | `/`, `/kontakt/`, `/karriere/`, `/impressum/`, `/datenschutz/`, `/` |
  | `/pflegedienst-funk/` | `/ueber-uns/` |
  | `/under-construction/` | `/` |
  | `/feed/`, `/comments/feed/` | `/` |
  | `/sitemap_index.xml`, `/page-sitemap.xml`, `/wp-sitemap.xml` | `/sitemap.xml` |
  | `/recipe/…`, `/fusion_tb_category/…`, `/element_category/…` (Demo-Inhalte) | 410 Gone |
  | `/wp-admin/`, `/wp-login.php`, `/xmlrpc.php`, `/wp-content/…`, `/wp-json/…` | 410 Gone |

- [ ] **E-Mail:** Testmail von extern (z. B. Gmail) an info@ **und o.janke@** senden und von info@ nach extern antworten – beides muss wie vorher funktionieren
- [ ] Kontaktformular und Bewerbungsformular (mit Anhang) auf der Live-Seite absenden → Ankunft in info@ prüfen
- [ ] Telefon-Links (`tel:`) auf dem Handy antippen, WhatsApp-Button öffnet Chat mit 05459 5869825
- [ ] Google Maps: „Karte anzeigen“ lädt die Karte erst nach dem Klick, „Route planen“ öffnet Google Maps
- [ ] Handy-Ansicht (iPhone + Android), große Schrift-Schalter
- [ ] Impressum und Datenschutz auf der Live-Seite lesen (siehe Abschnitt 7)

## 6. Google Search Console

Die Domain ist per DNS-TXT bestätigt – die Bestätigung bleibt beim Umzug erhalten, solange der TXT-Eintrag nicht gelöscht wird.

- [ ] Sitemaps: alte Einträge (`sitemap_index.xml`, `page-sitemap.xml` usw.) entfernen, **`https://pflegedienst-funk.de/sitemap.xml`** einreichen
- [ ] URL-Prüfung für `/`, `/leistungen/`, `/kontakt/` → „Indexierung beantragen“
- [ ] In den ersten 4 Wochen wöchentlich „Seiten“ (Indexierung) und „Leistung“ ansehen; die 410-Seiten verschwinden nach und nach – das ist gewollt
- [ ] Google Unternehmensprofil (Maps): Website-Link auf `https://pflegedienst-funk.de/` prüfen

Geprüft am 18.12.2026: `robots.txt` (sperrt nur `/admin/` und die Formular-Skripte, verweist auf die Sitemap), `sitemap.xml` (24 Seiten, wird bei Admin-Änderungen automatisch aktualisiert), Canonical-Tags auf allen Seiten = `https://pflegedienst-funk.de/<pfad>/`.

## 7. Rechtstexte (geprüft 18.12.2026)

- Hosting-Anbieter: **DomainFactory** (Abschnitt 2 der Datenschutzerklärung) – stimmt nach dem Umzug. **AV-Vertrag mit DomainFactory im Kundenmenü abschließen**, da die Erklärung darauf verweist.
- Formulare: Versand per E-Mail über den DF-Server an info@ – ergänzt.
- Google Maps: Zwei-Klick-Lösung, Text vorhanden. WhatsApp: reiner Link, Text vorhanden. Schriften lokal, keine Cookies, keine Analyse-Tools.
- E-Mail-Postfächer: ebenfalls DomainFactory (Professional Email) – durch den Abschnitt „Hosting“ und den AV-Vertrag mit DF abgedeckt.
- Impressum: GmbH, HRB 16206 AG Steinfurt, Geschäftsführer Sergej Petrenko, IK 462556040 – vom Kunden bestätigt.

## Notfall: zurück zur alten Seite

A-Einträge `@` und `www` wieder auf `160.153.0.182` setzen. Solange der WordPress-Hosting-Tarif läuft, ist die alte Seite damit sofort wieder erreichbar. E-Mail ist davon in keinem Fall betroffen.
