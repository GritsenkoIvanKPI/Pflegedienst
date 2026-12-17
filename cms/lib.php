<?php
/* Inhalte bearbeiten – Seiten aus Vorlage + Änderungen aus dem Admin-Bereich zusammensetzen.

   cms/vorlagen/*.html   vom Build markierte Seiten (data-cms, data-cms-bild, weg-/cms-Kommentare)
   cms/daten/*.json      Feldliste, Ausgangsdaten, HTML-Bausteine mit {{Platzhaltern}}
   inhalte/inhalte.json  veröffentlichte Änderungen   inhalte/entwurf.json  noch nicht veröffentlicht
   Ohne gespeicherte Änderungen entspricht die Ausgabe genau den statischen Seiten aus dem Build. */

const CMS_SITE     = 'https://pflegedienst-funk.de';
const CMS_DATEN    = __DIR__ . '/daten';
const CMS_VORLAGEN = __DIR__ . '/vorlagen';
const CMS_INHALTE  = __DIR__ . '/../inhalte';
const CMS_LIVE     = CMS_INHALTE . '/inhalte.json';
const CMS_ENTWURF  = CMS_INHALTE . '/entwurf.json';
const CMS_CACHE    = CMS_INHALTE . '/cache';
const CMS_BILDER   = CMS_INHALTE . '/bilder';
const CMS_ICONS    = ['stetho', 'hands', 'clipboard', 'heart', 'home', 'users', 'bandage', 'pill', 'award', 'shield', 'cap', 'handshake', 'swap', 'leg', 'route', 'clock', 'calendar'];

function cms_lesen(string $datei, $standard = null) {
  if (!is_file($datei)) return $standard;
  $d = json_decode((string) file_get_contents($datei), true);
  return $d ?? $standard;
}
function cms_felder(): array { static $f; return $f ??= cms_lesen(CMS_DATEN . '/felder.json', ['seiten' => [], 'global' => []]); }
function cms_standard(): array { static $s; return $s ??= cms_lesen(CMS_DATEN . '/standard.json', []); }
function cms_bausteine(): array { static $b; return $b ??= cms_lesen(CMS_DATEN . '/bausteine.json', []); }
function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

/** Gespeicherte Änderungen (live oder Entwurf) mit den Ausgangsdaten ergänzt */
function cms_daten(bool $entwurf = false): array {
  $s = cms_standard();
  $d = cms_lesen($entwurf && is_file(CMS_ENTWURF) ? CMS_ENTWURF : CMS_LIVE, []);
  return [
    'texte'          => is_array($d['texte'] ?? null) ? $d['texte'] : [],
    'bilder'         => is_array($d['bilder'] ?? null) ? $d['bilder'] : [],
    'meta'           => is_array($d['meta'] ?? null) ? $d['meta'] : [],
    'kontakt'        => array_merge($s['kontakt'] ?? [], is_array($d['kontakt'] ?? null) ? $d['kontakt'] : []),
    'stellen'        => is_array($d['stellen'] ?? null) ? $d['stellen'] : ($s['stellen'] ?? []),
    'beitraege'      => is_array($d['beitraege'] ?? null) ? $d['beitraege'] : ($s['beitraege'] ?? []),
    'leistungen_aus' => is_array($d['leistungen_aus'] ?? null) ? $d['leistungen_aus'] : [],
  ];
}

/* ---------- Seiten finden ---------- */
function cms_normpfad(string $p): string {
  $p = '/' . trim(rawurldecode($p), '/') . '/';
  return $p === '//' ? '/' : $p;
}
function cms_seite(string $pfad): ?array {
  foreach (cms_felder()['seiten'] as $s) if ($s['pfad'] === $pfad) return $s;
  return null;
}
/** Ausgeblendete Adressen: Leistungen und Ratgeber-Beiträge */
function cms_ausgeblendet(array $d): array {
  $weg = [];
  foreach ($d['leistungen_aus'] as $slug) if (is_string($slug)) $weg[] = "/leistungen/$slug/";
  $sichtbar = [];
  foreach ($d['beitraege'] as $b) if (empty($b['aus'])) $sichtbar[$b['slug']] = true;
  foreach (cms_standard()['beitraege'] ?? [] as $b) if (!isset($sichtbar[$b['slug']])) $weg[] = "/ratgeber/{$b['slug']}/";
  return $weg;
}
/** Sichtbare Beiträge: eigene (neueste zuerst), danach die mitgelieferten in fester Reihenfolge */
function cms_beitraege(array $d): array {
  $eigene = array_values(array_filter($d['beitraege'], fn($b) => !empty($b['eigen']) && empty($b['aus'])));
  usort($eigene, fn($a, $b) => strcmp($b['datum'] ?? '', $a['datum'] ?? ''));
  $mit = array_values(array_filter($d['beitraege'], fn($b) => empty($b['eigen']) && empty($b['aus'])));
  return array_merge($eigene, $mit);
}
function cms_beitrag(array $d, string $slug): ?array {
  foreach ($d['beitraege'] as $b) if (($b['slug'] ?? '') === $slug) return $b;
  return null;
}

/* ---------- Bausteine füllen ---------- */
function cms_fuellen(string $tpl, array $werte): string {
  return preg_replace_callback('/\{\{([a-z_]+)\}\}/', fn($m) => $werte[$m[1]] ?? '', $tpl);
}
function cms_bild_tag(array $b, string $alt, string $extra = ' loading="lazy"'): string {
  $wh = !empty($b['w']) && !empty($b['h']) ? ' width="' . (int) $b['w'] . '" height="' . (int) $b['h'] . '"' : '';
  return '<img src="' . h($b['src']) . '"' . $wh . $extra . ' alt="' . h($alt) . '">';
}
function cms_karte(array $b, string $art): string {
  $bs = cms_bausteine();
  $bild = !empty($b['eigen']) || !empty($b['bildNeu'])
    ? cms_bild_tag(!empty(($b['bildNeu'] ?? $b['bild'] ?? [])['src']) ? ($b['bildNeu'] ?? $b['bild']) : ['src' => '/assets/img/og-image.jpg'], $b['alt'] ?? '')
    : ($b['bild'] ?? '');
  $html = fn($v) => !empty($b['eigen']) ? h($v) : (string) $v; // mitgelieferte Texte enthalten &nbsp; usw.
  return cms_fuellen($bs[$art], [
    'slug' => h($b['slug']), 'tag' => $html($b['tag'] ?? ''), 'title' => $html($b['title'] ?? ''), 'short' => $html($b['short'] ?? ''), 'bild' => $bild,
  ]);
}
function cms_bereich(string $html, string $name, string $neu): string {
  return preg_replace_callback('/<!--cms:' . preg_quote($name, '/') . '-->.*?<!--\/cms:' . preg_quote($name, '/') . '-->/s', fn() => "<!--cms:$name-->$neu<!--/cms:$name-->", $html);
}

function cms_stellen_html(array $stellen): array {
  $bs = cms_bausteine();
  $hh = fn($v) => str_replace("\u{00A0}", '&nbsp;', h($v));
  $werte = fn($j) => [
    'icon' => in_array($j['icon'] ?? '', CMS_ICONS, true) ? $j['icon'] : 'heart',
    'category' => $hh($j['category'] ?? ''), 'title' => $hh($j['title'] ?? ''), 'title_attr' => h(str_replace("\u{00A0}", ' ', $j['title'] ?? '')),
    'text' => $hh($j['text'] ?? ''), 'time' => $hh($j['time'] ?? ''), 'place' => $hh($j['place'] ?? ''), 'requirement' => $hh($j['requirement'] ?? ''),
    'slug' => h($j['slug'] ?? ''),
  ];
  $liste = $stellen
    ? cms_fuellen($bs['stellenAnzahl'], ['anzahl' => count($stellen) === 1 ? '1' : (string) count($stellen)]) . "\n        <ul class=\"vacancies\" role=\"list\">\n          "
      . implode("\n          ", array_map(fn($j) => cms_fuellen($bs['stelle'], $werte($j)), $stellen)) . "\n        </ul>"
    : $bs['stellenLeer'];
  if (count($stellen) === 1) $liste = str_replace('1 offene Stellen', '1 offene Stelle', $liste);
  $optionen = implode("\n                    ", array_map(fn($j) => cms_fuellen($bs['stelleOption'], $werte($j)), $stellen));
  return [$liste, $optionen];
}

/* ---------- Kontaktdaten überall ersetzen ---------- */
function cms_kontakt_paare(array $alt, array $neu): array {
  $p = [];
  $tel = function (string $nr): array {
    $nr = trim($nr);
    $ziffern = preg_replace('/\D/', '', $nr);
    $intl = '49' . ltrim($ziffern, '0');
    $spaced = '+49 ' . ltrim($nr, '0');
    return [$nr, str_replace(' ', '&nbsp;', $nr), $intl, $spaced];
  };
  foreach (['telefon', 'fax'] as $k) {
    if (($alt[$k] ?? '') === '' || ($neu[$k] ?? '') === '' || $alt[$k] === $neu[$k]) continue;
    $a = $tel($alt[$k]); $n = $tel($neu[$k]);
    // längere Varianten zuerst
    foreach ([3, 1, 0, 2] as $i) $p[$a[$i]] = $n[$i];
  }
  // WhatsApp hat eine eigene Nummer (anfangs dieselbe wie das Telefon): längerer Schlüssel geht bei strtr vor
  $waAlt = $alt['whatsapp'] ?? $alt['telefon'] ?? '';
  $waNeu = ($neu['whatsapp'] ?? '') !== '' ? $neu['whatsapp'] : $waAlt;
  if ($waAlt !== '' && ($p || $waNeu !== $waAlt)) $p['wa.me/' . $tel($waAlt)[2]] = 'wa.me/' . $tel($waNeu)[2];
  if (($neu['email'] ?? '') !== '' && $neu['email'] !== $alt['email']) $p[$alt['email']] = $neu['email'];
  $adr = fn($d) => [$d['strasse'], $d['plz'] . ' ' . $d['ort']];
  foreach ([0, 1] as $i) {
    $a = $adr($alt)[$i]; $n = $adr($neu)[$i];
    if ($a === $n || trim($n) === '') continue;
    $p[str_replace(' ', '&nbsp;', $a)] = str_replace(' ', '&nbsp;', h($n));
    $p[rawurlencode($a)] = rawurlencode($n);
    $p[$a] = h($n);
  }
  if ($alt['plz'] !== $neu['plz']) $p['"postalCode": "' . $alt['plz'] . '"'] = '"postalCode": "' . h($neu['plz']) . '"';
  if ($alt['von'] !== $neu['von'] || $alt['bis'] !== $neu['bis']) {
    foreach (['–', ' – ', '-'] as $s) $p[$alt['von'] . $s . $alt['bis']] = h($neu['von']) . $s . h($neu['bis']);
    $p['"opens": "' . $alt['von'] . '"'] = '"opens": "' . h($neu['von']) . '"';
    $p['"closes": "' . $alt['bis'] . '"'] = '"closes": "' . h($neu['bis']) . '"';
  }
  return $p;
}

/* ---------- Seite zusammensetzen ---------- */
/** @return array{0:int,1:string}|null  [Status, HTML] oder null, wenn die Seite nicht existiert */
function cms_rendern(string $pfad, array $d, bool $vorschau = false): ?array {
  $pfad = cms_normpfad($pfad);
  $weg = cms_ausgeblendet($d);
  $seite = cms_seite($pfad);
  $beitrag = null;
  if ($seite === null && preg_match('#^/ratgeber/([a-z0-9-]+)/$#', $pfad, $m)) {
    $beitrag = cms_beitrag($d, $m[1]);
    if (!$beitrag || empty($beitrag['eigen']) || (!empty($beitrag['aus']) && !$vorschau)) $beitrag = null;
  }
  // ausgeblendete Seiten: für Besucher nicht erreichbar, in der Vorschau weiter sichtbar
  if (($seite === null && $beitrag === null) || (in_array($pfad, $weg, true) && !$vorschau)) return null;

  $html = $beitrag ? cms_beitrag_html($beitrag) : (string) @file_get_contents(CMS_VORLAGEN . '/' . $seite['datei'] . '.html');
  if ($html === '') return null;
  return [200, cms_anwenden($html, $pfad, $d, $vorschau)];
}

function cms_anwenden(string $html, string $pfad, array $d, bool $vorschau): string {
  $weg = cms_ausgeblendet($d);

  // Stellenangebote
  if (str_contains($html, '<!--cms:stellen')) {
    [$liste, $optionen] = cms_stellen_html($d['stellen']);
    $html = cms_bereich($html, 'stellen', $liste);
    $html = cms_bereich($html, 'stellen-optionen', $optionen);
    if ($pfad === '/karriere/') $html = cms_stellen_schema($html, $d['stellen']);
  }
  // Ratgeber-Karten
  if (str_contains($html, '<!--cms:beitraege')) {
    $alle = cms_beitraege($d);
    $li = fn($b, $art, $einzug = '          ') => "\n$einzug<li data-reveal>" . cms_karte($b, $art) . '</li>';
    $html = cms_bereich($html, 'beitraege-start', implode('', array_map(fn($b) => $li($b, 'beitrag'), array_slice($alle, 0, 3))) . "\n        ");
    if ($alle) {
      $erster = array_shift($alle);
      $html = cms_bereich($html, 'beitraege-liste', "\n          <div class=\"post-feature__main\" data-reveal>" . cms_karte($erster, 'beitragBreit') . "</div>\n          <ul class=\"post-rows\" role=\"list\">"
        . implode('', array_map(fn($b) => $li($b, 'beitragZeile', '            '), $alle)) . "\n          </ul>\n        ");
    } else {
      $html = cms_bereich($html, 'beitraege-liste', '<p>Bald finden Sie hier neue Beiträge.</p>');
    }
    $aktuell = preg_match('#^/ratgeber/([a-z0-9-]+)/$#', $pfad, $m) ? $m[1] : '';
    $andere = array_slice(array_values(array_filter(cms_beitraege($d), fn($b) => $b['slug'] !== $aktuell)), 0, 3);
    $html = cms_bereich($html, 'beitraege-weitere', implode('', array_map(fn($b) => $li($b, 'beitragZeile'), $andere)) . "\n        ");
  }
  // Ausgeblendete Leistungen/Beiträge: Karten und Menüeinträge entfernen, Links im Fließtext lösen
  foreach ($weg as $url) {
    $q = preg_quote($url, '#');
    $html = preg_replace('#<!--weg:' . $q . '-->.*?<!--/weg:' . $q . '-->#s', '', $html);
    $html = preg_replace('#<a\b[^>]*\bhref="' . $q . '(?:\#[^"]*)?"[^>]*>(.*?)</a>#s', '$1', $html);
  }
  if ($weg) $html = cms_schema_ohne($html, $weg);
  // Leitung und Team (Über uns), gepflegt unter „Leitung & Team“
  if (str_contains($html, '<!--team:')) {
    try {
      require_once __DIR__ . '/../admin/team-lib.php';
      if (is_file(TEAM_DATEI)) {
        $t = team_laden();
        $html = team_einsetzen($html, 'leitung', leitung_html($t['leitung']));
        $html = team_einsetzen($html, 'team', team_html($t['team']));
      }
    } catch (Throwable $e) { error_log('Team: ' . $e->getMessage()); }
  }
  // Texte
  if ($d['texte']) {
    $html = preg_replace_callback('/(data-cms="(k[0-9a-f]{8})"[^>]*>)(.*?)(<!--\/\2-->)/s', fn($m) => isset($d['texte'][$m[2]]) ? $m[1] . $d['texte'][$m[2]] . $m[4] : $m[0], $html);
  }
  // Bilder
  if ($d['bilder']) {
    $html = preg_replace_callback('/<img\b[^>]*\bdata-cms-bild="(b[0-9a-f]{8})"[^>]*>/', function ($m) use ($d) {
      $b = $d['bilder'][$m[1]] ?? null;
      if (!$b) return $m[0];
      $tag = $m[0];
      if (!empty($b['src'])) {
        $behalten = '';
        foreach (['class', 'loading', 'fetchpriority', 'decoding', 'data-cms-bild'] as $a) if (preg_match('/\s' . $a . '="[^"]*"/', $tag, $x)) $behalten .= $x[0];
        $alt = preg_match('/\salt="([^"]*)"/', $tag, $x) ? html_entity_decode($x[1], ENT_QUOTES, 'UTF-8') : '';
        $tag = '<img' . $behalten . ' src="' . h($b['src']) . '"' . (!empty($b['w']) ? ' width="' . (int) $b['w'] . '" height="' . (int) $b['h'] . '"' : '') . ' alt="' . h($alt) . '">';
      }
      if (isset($b['alt']) && $b['alt'] !== '') $tag = preg_replace('/\salt="[^"]*"/', ' alt="' . h($b['alt']) . '"', $tag);
      return $tag;
    }, $html);
  }
  // Seitentitel und Beschreibung (Google)
  $meta = $d['meta'][$pfad] ?? null;
  if (is_array($meta)) {
    if (($meta['titel'] ?? '') !== '') {
      $html = preg_replace('#<title>.*?</title>#s', '<title>' . h($meta['titel']) . '</title>', $html, 1);
      $html = preg_replace('#(<meta property="og:title" content=")[^"]*(")#', '${1}' . h($meta['titel']) . '$2', $html, 1);
    }
    if (($meta['beschreibung'] ?? '') !== '') {
      foreach (['name="description"', 'property="og:description"'] as $a) $html = preg_replace('#(<meta ' . $a . ' content=")[^"]*(")#', '${1}' . h($meta['beschreibung']) . '$2', $html, 1);
    }
  }
  // Kontaktdaten
  $paare = cms_kontakt_paare(cms_standard()['kontakt'] ?? [], $d['kontakt']);
  if ($paare) $html = strtr($html, $paare);

  if ($vorschau) {
    $html = str_replace('</head>', "  <meta name=\"robots\" content=\"noindex\">\n  <link rel=\"stylesheet\" href=\"/admin/vorschau.css\">\n</head>", $html);
    return str_replace('</body>', "<script src=\"/admin/vorschau.js\"></script>\n</body>", $html);
  }
  // Markierungen entfernen → gleiche Ausgabe wie die statischen Seiten
  $html = preg_replace('/<span data-cms-w data-cms="(k[0-9a-f]{8})">(.*?)<!--\/\1--><\/span>/s', '$2', $html);
  $html = preg_replace('/ data-cms(?:-bild)?="[kb][0-9a-f]{8}"|<!--\/[kb][0-9a-f]{8}-->|<!--\/?(?:weg|cms):[^>]*-->/', '', $html);
  return $html;
}

/** Angaben für Google (JSON-LD): Einträge, die auf ausgeblendete Seiten zeigen, entfernen */
function cms_schema_ohne(string $html, array $weg): string {
  $urls = array_map(fn($u) => json_encode(CMS_SITE . $u, JSON_UNESCAPED_SLASHES), $weg);
  return preg_replace_callback('#(<script type="application/ld\+json">)(.*?)(</script>)#s', function ($m) use ($urls) {
    $hat = fn($x) => (bool) array_filter($urls, fn($u) => str_contains(json_encode($x, JSON_UNESCAPED_SLASHES), $u));
    if (!array_filter($urls, fn($u) => str_contains($m[2], $u))) return $m[0];
    $j = json_decode($m[2], true);
    if (!is_array($j)) return $m[0];
    $filtern = function ($x) use (&$filtern, $hat) {
      if (!is_array($x)) return $x;
      foreach ($x as $k => $v) $x[$k] = $filtern($v);
      return array_is_list($x) ? array_values(array_filter($x, fn($v) => !is_array($v) || !$hat($v))) : $x;
    };
    $neu = str_ireplace('</script', '<\/script', json_encode($filtern($j), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return $m[1] . "\n" . preg_replace('/^/m', '  ', str_replace('    ', '  ', $neu)) . "\n  " . $m[3];
  }, $html);
}

function cms_stellen_schema(string $html, array $stellen): string {
  return preg_replace_callback('#(<script type="application/ld\+json">)(.*?)(</script>)#s', function ($m) use ($stellen) {
    $j = json_decode($m[2], true);
    if (!is_array($j['@graph'] ?? null)) return $m[0];
    $tpl = cms_bausteine()['stelleSchema'];
    // Stellen an der bisherigen Position einsetzen (sonst am Ende)
    $pos = null;
    foreach ($j['@graph'] as $i => $x) if (($x['@type'] ?? '') === 'JobPosting') { $pos ??= $i; }
    $graph = array_values(array_filter($j['@graph'], fn($x) => ($x['@type'] ?? '') !== 'JobPosting'));
    $neu = [];
    foreach ($stellen as $s) {
      $w = [];
      foreach (['title', 'text', 'requirement', 'time', 'place', 'datum'] as $k) $w[$k] = substr(json_encode(str_replace("\u{00A0}", ' ', (string) ($s[$k] ?? '')), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 1, -1);
      $x = json_decode(cms_fuellen($tpl, $w), true);
      if ($x) $neu[] = $x;
    }
    array_splice($graph, $pos ?? count($graph), 0, $neu);
    $j['@graph'] = $graph;
    $neu = str_ireplace('</script', '<\\/script', json_encode($j, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return $m[1] . "\n" . preg_replace('/^/m', '  ', str_replace('    ', '  ', $neu)) . "\n  " . $m[3];
  }, $html);
}

/* ---------- Eigene Ratgeber-Beiträge ---------- */
function cms_datum(string $iso): string {
  $mon = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  $t = strtotime($iso) ?: time();
  return (int) date('j', $t) . '. ' . $mon[(int) date('n', $t) - 1] . ' ' . date('Y', $t);
}
function cms_klartext(string $html): string {
  return trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags(str_replace(['<br>', '</p>', '</li>', '</h2>', '</h3>'], ' ', $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
}
function cms_beitrag_html(array $b): string {
  $tpl = (string) @file_get_contents(CMS_VORLAGEN . '/_beitrag.html');
  // Zwischenüberschriften erhalten Sprungmarken für das Inhaltsverzeichnis
  $toc = [];
  $text = preg_replace_callback('#<h2>(.*?)</h2>#s', function ($m) use (&$toc) {
    $id = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(strtr(cms_klartext($m[1]), ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss', 'Ä' => 'ae', 'Ö' => 'oe', 'Ü' => 'ue']))), '-') ?: 'abschnitt';
    $id .= isset($toc[$id]) ? '-' . (count($toc) + 1) : '';
    $toc[$id] = cms_klartext($m[1]);
    return '<h2 id="' . $id . '">' . $m[1] . '</h2>';
  }, (string) ($b['text'] ?? ''));
  $woerter = max(1, count(preg_split('/\s+/', cms_klartext(($b['einleitung'] ?? '') . ' ' . $text))));
  $titelText = cms_klartext($b['titel'] ?? $b['title'] ?? '');
  $bild = $b['bild'] ?? [];
  $html = [
    'slug' => h($b['slug']), 'kurztitel' => h($b['title'] ?? $titelText), 'seitentitel' => h(mb_strimwidth($titelText, 0, 70, '…') . ' | Pflegedienst Funk GmbH'),
    'beschreibung' => h($b['beschreibung'] ?? $b['short'] ?? ''), 'titel_text' => h($titelText), 'titel' => (string) ($b['titel'] ?? h($b['title'] ?? '')),
    'kategorie' => h($b['tag'] ?? ''), 'einleitung' => h($b['einleitung'] ?? ''), 'bild_alt' => h($b['alt'] ?? ''), 'bild_absolut' => h(CMS_SITE . ($bild['src'] ?? '')),
    'datum_iso' => h($b['datum'] ?? date('Y-m-d')), 'datum' => h(cms_datum($b['datum'] ?? date('Y-m-d'))), 'minuten' => (string) max(1, (int) round($woerter / 200)),
    'text' => $text, 'toc' => implode("\n              ", array_map(fn($id, $t) => '<li><a href="#' . $id . '">' . h($t) . '</a></li>', array_keys($toc), $toc)),
  ];
  $json = fn($v) => substr(json_encode(cms_klartext((string) $v), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG), 1, -1);
  // in JSON-LD andere Maskierung als im HTML
  $teile = preg_split('#(<script type="application/ld\+json">.*?</script>)#s', $tpl, -1, PREG_SPLIT_DELIM_CAPTURE);
  foreach ($teile as $i => $t) {
    $teile[$i] = str_starts_with($t, '<script type="application/ld+json">')
      ? preg_replace_callback('/\{\{([a-z_]+)\}\}/', fn($m) => $json(html_entity_decode($html[$m[1]] ?? '', ENT_QUOTES | ENT_HTML5, 'UTF-8')), $t)
      : cms_fuellen($t, $html);
  }
  $out = implode('', $teile);
  if (!$toc) $out = preg_replace('#<!--cms:toc-->.*?<!--/cms:toc-->#s', '', $out);
  // Titelbild statt des Platzhalters
  if (!empty($bild['src'])) {
    $out = preg_replace('#(<figure class="page-hero__media[^"]*"[^>]*>)<img\b[^>]*>#', '$1' . cms_bild_tag($bild, $b['alt'] ?? '', ' fetchpriority="high"'), $out, 1);
    $out = str_replace(CMS_SITE . '/assets/img/og-image.jpg', h(CMS_SITE . $bild['src']), $out);
  } else {
    $out = preg_replace('#<figure class="page-hero__media.*?</figure>#s', '', $out, 1);
    $out = str_replace('class="page-hero"', 'class="page-hero page-hero--noimg"', $out);
  }
  return $out;
}

/* ---------- Sitemap ---------- */
function cms_sitemap(array $d): string {
  $weg = cms_ausgeblendet($d);
  $heute = date('Y-m-d');
  $prio = fn($u) => $u === '/' ? '1.0' : (preg_match('#^/(impressum|datenschutz)/#', $u) ? '0.3' : (count(explode('/', $u)) > 3 ? '0.7' : '0.8'));
  $urls = [];
  foreach (cms_felder()['seiten'] as $s) if (!empty($s['index']) && !in_array($s['pfad'], $weg, true)) $urls[] = $s['pfad'];
  foreach ($d['beitraege'] as $b) if (!empty($b['eigen']) && empty($b['aus'])) $urls[] = "/ratgeber/{$b['slug']}/";
  $x = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
  foreach ($urls as $u) $x .= '  <url><loc>' . h(CMS_SITE . $u) . "</loc><lastmod>$heute</lastmod><priority>" . $prio($u) . "</priority></url>\n";
  return $x . "</urlset>\n";
}

/* ---------- Eingaben bereinigen (Admin) ---------- */
const CMS_INLINE = ['em' => [], 'strong' => [], 'b' => [], 'i' => [], 'br' => [], 'a' => ['href', 'target', 'rel'], 'small' => [], 'span' => ['class'], 'sup' => [], 'sub' => [], 'time' => ['datetime']];
const CMS_BLOCK  = ['p' => [], 'h2' => [], 'h3' => [], 'ul' => [], 'ol' => [], 'li' => [], 'blockquote' => []];

/** Erlaubtes HTML behalten, alles andere entfernen (Text bleibt erhalten) */
function cms_html_bereinigen(string $html, bool $bloecke = false): string {
  $erlaubt = $bloecke ? CMS_INLINE + CMS_BLOCK : CMS_INLINE;
  $html = str_replace(["\r", "\0"], '', $html);
  if (trim($html) === '') return '';
  $doc = new DOMDocument();
  libxml_use_internal_errors(true);
  $doc->loadHTML('<?xml encoding="utf-8"?><div id="cms-wurzel">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
  libxml_clear_errors();
  $wurzel = $doc->getElementById('cms-wurzel');
  if (!$wurzel) return h(strip_tags($html));
  $saeubern = function (DOMNode $n) use (&$saeubern, $erlaubt, $doc) {
    foreach (iterator_to_array($n->childNodes) as $c) {
      if ($c instanceof DOMElement) {
        $tag = strtolower($c->tagName);
        $saeubern($c);
        if ($tag === 'div' && isset($erlaubt['p'])) { // Absätze aus dem Editor
          $p = $doc->createElement('p');
          while ($c->firstChild) $p->appendChild($c->firstChild);
          $n->replaceChild($p, $c);
          continue;
        }
        if (!isset($erlaubt[$tag])) {
          while ($c->firstChild) $n->insertBefore($c->firstChild, $c);
          $n->removeChild($c);
          continue;
        }
        foreach (iterator_to_array($c->attributes) as $a) {
          $name = strtolower($a->name);
          $ok = in_array($name, $erlaubt[$tag], true);
          if ($ok && $name === 'href') $ok = (bool) preg_match('#^(https?://|mailto:|tel:|/|\#)#i', trim($a->value));
          if ($ok && $name === 'class') $ok = $a->value === 'nowrap';
          if ($ok && $name === 'target') $ok = $a->value === '_blank';
          if (!$ok) $c->removeAttribute($a->name);
        }
        if ($tag === 'a' && $c->getAttribute('target') === '_blank') $c->setAttribute('rel', 'noopener');
      } elseif ($c->nodeType === XML_COMMENT_NODE || $c->nodeType === XML_PI_NODE) {
        $n->removeChild($c);
      }
    }
  };
  $saeubern($wurzel);
  $out = '';
  foreach ($wurzel->childNodes as $c) $out .= $doc->saveHTML($c);
  $out = str_replace("\u{00A0}", '&nbsp;', $out);
  return trim(preg_replace('/(<br>\s*)+$/', '', $out));
}
function cms_text(string $s, int $max): string {
  return mb_substr(trim(preg_replace('/\s+/u', ' ', strip_tags(mb_scrub($s)))), 0, $max);
}
