<?php
/* Schnittstelle für den Seiten-Editor (admin/editor.js).
   Änderungen landen zuerst im Entwurf (inhalte/entwurf.json) und gehen erst mit „Veröffentlichen“ online. */
require __DIR__ . '/auth.php';
require __DIR__ . '/../cms/lib.php';
require_once __DIR__ . '/team-lib.php';
require __DIR__ . '/foto.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
sitzung_starten();

const CMS_VERSIONEN = CMS_INHALTE . '/versionen';

function antwort(array $d, int $status = 200): never {
  http_response_code($status);
  echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function json_schreiben(string $datei, array $d): void {
  if (!is_dir(dirname($datei)) && !@mkdir(dirname($datei), 0755, true)) throw new RuntimeException('Der Ordner „inhalte“ ist nicht beschreibbar.');
  $tmp = $datei . '.' . bin2hex(random_bytes(4)) . '.tmp';
  $json = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($json === false || file_put_contents($tmp, $json, LOCK_EX) === false || !rename($tmp, $datei)) throw new RuntimeException('Die Änderungen konnten nicht gespeichert werden.');
}
function cache_leeren(): void {
  foreach (glob(CMS_CACHE . '/*.html') ?: [] as $f) @unlink($f);
}
function slug(string $s): string {
  $s = strtolower(strtr($s, ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss', 'Ä' => 'ae', 'Ö' => 'oe', 'Ü' => 'ue', '&nbsp;' => ' ']));
  $s = trim(preg_replace('/[^a-z0-9]+/', '-', $s), '-');
  return substr($s, 0, 60) ?: 'eintrag';
}
/** Klartext → HTML wie in den mitgelieferten Texten (geschütztes Leerzeichen als &nbsp;) */
function html_aus_text(string $s): string { return str_replace("\u{00A0}", '&nbsp;', h($s)); }

/* ---------- Entwurf prüfen und bereinigen ---------- */
function entwurf_bereinigen(array $e): array {
  $f = cms_felder();
  $std = cms_standard();
  $text = [];
  $bild = [];
  foreach (array_merge($f['global'], ...array_map(fn($s) => $s['abschnitte'], $f['seiten'])) as $a) {
    foreach ($a['felder'] as $x) { if ($x['typ'] === 'text') $text[$x['k']] = $x['std']; else $bild[$x['k']] = $x; }
  }
  $seiten = array_column($f['seiten'], null, 'pfad');
  $r = ['texte' => [], 'bilder' => [], 'meta' => [], 'kontakt' => [], 'leistungen_aus' => []];

  foreach ((array) ($e['texte'] ?? []) as $k => $v) {
    if (!isset($text[$k]) || !is_string($v)) continue;
    $v = cms_html_bereinigen(mb_substr($v, 0, 8000));
    if ($v !== $text[$k] && $v !== cms_html_bereinigen($text[$k])) $r['texte'][$k] = $v;
  }
  foreach ((array) ($e['bilder'] ?? []) as $k => $v) {
    if (!isset($bild[$k]) || !is_array($v)) continue;
    $n = [];
    $src = (string) ($v['src'] ?? '');
    if ($src !== '' && preg_match('#^/inhalte/bilder/[a-f0-9]{20}\.(webp|jpg)$#', $src) && is_file(CMS_INHALTE . substr($src, 8))) {
      [$w, $hh] = @getimagesize(CMS_INHALTE . substr($src, 8)) ?: [0, 0];
      $n = ['src' => $src, 'w' => $w, 'h' => $hh];
    }
    $alt = cms_text((string) ($v['alt'] ?? ''), 200);
    if ($alt !== '' && $alt !== $bild[$k]['alt']) $n['alt'] = $alt;
    if ($n) $r['bilder'][$k] = $n;
  }
  foreach ((array) ($e['meta'] ?? []) as $p => $v) {
    if (!is_array($v) || !(isset($seiten[$p]) || preg_match('#^/ratgeber/[a-z0-9-]+/$#', (string) $p))) continue;
    $t = cms_text((string) ($v['titel'] ?? ''), 90);
    $b = cms_text((string) ($v['beschreibung'] ?? ''), 220);
    if (isset($seiten[$p]) && $t === html_entity_decode($seiten[$p]['titel'], ENT_QUOTES | ENT_HTML5, 'UTF-8')) $t = '';
    if (isset($seiten[$p]) && $b === html_entity_decode($seiten[$p]['beschreibung'], ENT_QUOTES | ENT_HTML5, 'UTF-8')) $b = '';
    if ($t !== '' || $b !== '') $r['meta'][$p] = array_filter(['titel' => $t, 'beschreibung' => $b]);
  }
  // Kontaktdaten: ungültige Angaben werden nicht übernommen
  $k = (array) ($e['kontakt'] ?? []);
  $pruef = [
    'telefon' => fn($v) => preg_match('#^\+?[0-9][0-9 /()-]{5,24}$#', $v),
    'fax'     => fn($v) => preg_match('#^\+?[0-9][0-9 /()-]{5,24}$#', $v),
    'whatsapp' => fn($v) => preg_match('#^\+?[0-9][0-9 /()-]{5,24}$#', $v),
    'email'   => fn($v) => filter_var($v, FILTER_VALIDATE_EMAIL) && strlen($v) <= 80,
    'strasse' => fn($v) => mb_strlen($v) >= 3 && mb_strlen($v) <= 60,
    'plz'     => fn($v) => preg_match('/^\d{5}$/', $v),
    'ort'     => fn($v) => mb_strlen($v) >= 2 && mb_strlen($v) <= 40,
    'von'     => fn($v) => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $v),
    'bis'     => fn($v) => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $v),
  ];
  foreach ($pruef as $n => $ok) {
    $v = cms_text((string) ($k[$n] ?? ''), 80);
    if ($v !== '' && $v !== ($std['kontakt'][$n] ?? null) && $ok($v)) $r['kontakt'][$n] = $v;
  }
  // Leistungen ausblenden
  $slugs = array_column($std['leistungen'] ?? [], 'slug');
  foreach ((array) ($e['leistungen_aus'] ?? []) as $s) if (in_array($s, $slugs, true) && !in_array($s, $r['leistungen_aus'], true)) $r['leistungen_aus'][] = $s;

  // Stellenangebote (null = unverändert wie im Build)
  if (is_array($e['stellen'] ?? null)) {
    $r['stellen'] = [];
    $vergeben = [];
    foreach (array_slice($e['stellen'], 0, 30) as $s) {
      if (!is_array($s)) continue;
      $j = [
        'title'       => cms_text((string) ($s['title'] ?? ''), 100),
        'category'    => cms_text((string) ($s['category'] ?? ''), 40),
        'icon'        => in_array($s['icon'] ?? '', CMS_ICONS, true) ? $s['icon'] : 'heart',
        'text'        => cms_text((string) ($s['text'] ?? ''), 600),
        'requirement' => cms_text((string) ($s['requirement'] ?? ''), 160),
        'time'        => cms_text((string) ($s['time'] ?? ''), 80),
        'place'       => cms_text((string) ($s['place'] ?? ''), 120),
        'datum'       => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($s['datum'] ?? '')) ? $s['datum'] : date('Y-m-d'),
      ];
      if ($j['title'] === '') continue;
      $sl = slug($j['title']);
      for ($i = 2; isset($vergeben[$sl]); $i++) $sl = slug($j['title']) . "-$i";
      $vergeben[$sl] = true;
      $r['stellen'][] = ['slug' => $sl] + $j;
    }
  }
  // Ratgeber-Beiträge (null = unverändert)
  if (is_array($e['beitraege'] ?? null)) {
    $mit = array_column($std['beitraege'] ?? [], null, 'slug');
    $belegt = array_merge(array_keys($mit), ['index', 'admin']);
    $r['beitraege'] = [];
    $gesehen = [];
    $online = [];
    foreach ((cms_lesen(CMS_LIVE, [])['beitraege'] ?? []) as $x) if (!empty($x['eigen'])) $online[] = $x['slug'] ?? '';
    foreach (array_slice($e['beitraege'], 0, 200) as $b) {
      if (!is_array($b)) continue;
      $slug = (string) ($b['slug'] ?? '');
      if (empty($b['eigen'])) {
        if (!isset($mit[$slug]) || isset($gesehen[$slug])) continue; // gelöschte mitgelieferte Beiträge fehlen einfach
        $m = $mit[$slug];
        foreach (['tag' => 60, 'title' => 160, 'short' => 300] as $n => $max) {
          $v = cms_text(html_entity_decode((string) ($b[$n] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'), $max);
          if ($v !== '' && $v !== html_entity_decode($m[$n], ENT_QUOTES | ENT_HTML5, 'UTF-8')) $m[$n] = html_aus_text($v);
        }
        if (!empty($b['aus'])) $m['aus'] = true;
        $gesehen[$slug] = true;
        $r['beitraege'][] = $m;
        continue;
      }
      $titel = cms_text((string) ($b['title'] ?? ''), 160);
      // Adresse folgt dem Titel, solange der Beitrag ausgeblendet ist und noch nie veröffentlicht wurde
      $neu = !preg_match('/^[a-z0-9-]{2,60}$/', $slug) || (!empty($b['aus']) && !in_array($slug, $online, true));
      if ($titel === '') $titel = 'Neuer Beitrag';
      if ($neu) $slug = slug($titel);
      $basis = $slug;
      for ($i = 2; in_array($slug, $belegt, true) || isset($gesehen[$slug]); $i++) $slug = "$basis-$i";
      $gesehen[$slug] = true;
      $bild = [];
      $src = (string) ($b['bild']['src'] ?? '');
      if (preg_match('#^/inhalte/bilder/[a-f0-9]{20}\.(webp|jpg)$#', $src) && is_file(CMS_INHALTE . substr($src, 8))) {
        [$w, $hh] = @getimagesize(CMS_INHALTE . substr($src, 8)) ?: [0, 0];
        $bild = ['src' => $src, 'w' => $w, 'h' => $hh];
      }
      $r['beitraege'][] = [
        'slug'         => $slug,
        'eigen'        => true,
        'aus'          => !empty($b['aus']),
        'datum'        => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($b['datum'] ?? '')) ? $b['datum'] : date('Y-m-d'),
        'tag'          => cms_text((string) ($b['tag'] ?? ''), 60) ?: 'Ratgeber',
        'title'        => $titel,
        'short'        => cms_text((string) ($b['short'] ?? ''), 300),
        'beschreibung' => cms_text((string) ($b['beschreibung'] ?? ''), 220),
        'einleitung'   => cms_text((string) ($b['einleitung'] ?? ''), 800),
        'text'         => cms_html_bereinigen(mb_substr((string) ($b['text'] ?? ''), 0, 100000), true),
        'bild'         => $bild,
        'alt'          => cms_text((string) ($b['alt'] ?? ''), 200),
      ];
    }
  }
  return $r;
}

/* ---------- Anfragen ---------- */
$config = config();
if (!$config || empty($_SESSION['ok'])) antwort(['fehler' => 'Bitte melden Sie sich erneut an.', 'abgemeldet' => true], 401);
$aktion = (string) ($_GET['aktion'] ?? '');

try {
  if ($aktion === 'zustand') {
    $entwurf = cms_lesen(CMS_ENTWURF);
    $live = cms_lesen(CMS_LIVE, []);
    antwort([
      'felder'   => cms_felder(),
      'standard' => cms_standard(),
      'entwurf'  => $entwurf ?? $live,
      'live'     => $live,
      'offen'    => $entwurf !== null && ($entwurf['_stand'] ?? '') !== ($live['_stand'] ?? ''),
      'csrf'     => $_SESSION['csrf'],
      'icons'    => CMS_ICONS,
      'team'     => is_file(TEAM_DATEI),
    ]);
  }
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !csrf_ok()) antwort(['fehler' => 'Die Sitzung ist abgelaufen. Bitte laden Sie die Seite neu.'], 403);

  if ($aktion === 'speichern') {
    $e = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($e)) throw new RuntimeException('Ungültige Daten.');
    $r = entwurf_bereinigen($e);
    $r['_stand'] = bin2hex(random_bytes(6));
    json_schreiben(CMS_ENTWURF, $r);
    antwort(['ok' => true, 'entwurf' => $r]);
  }
  if ($aktion === 'bild') {
    if (empty($_FILES['bild'])) throw new RuntimeException(empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0 ? 'Das Bild ist zu groß.' : 'Bitte wählen Sie ein Bild aus.');
    $src = foto_speichern($_FILES['bild'], CMS_BILDER, '/inhalte/bilder', 2000);
    [$w, $hh] = @getimagesize(CMS_INHALTE . substr($src, 8)) ?: [0, 0];
    antwort(['ok' => true, 'src' => $src, 'w' => $w, 'h' => $hh]);
  }
  if ($aktion === 'veroeffentlichen') {
    $e = cms_lesen(CMS_ENTWURF);
    if (!is_array($e)) antwort(['ok' => true, 'meldung' => 'Es gibt keine neuen Änderungen.']);
    if (is_file(CMS_LIVE)) {
      if (!is_dir(CMS_VERSIONEN)) @mkdir(CMS_VERSIONEN, 0755, true);
      @copy(CMS_LIVE, CMS_VERSIONEN . '/' . date('Y-m-d-His') . '.json');
      $alt = glob(CMS_VERSIONEN . '/*.json') ?: [];
      sort($alt);
      foreach (array_slice($alt, 0, max(0, count($alt) - 30)) as $f) @unlink($f); // die letzten 30 Stände behalten
    }
    json_schreiben(CMS_LIVE, $e);
    cache_leeren();
    bilder_aufraeumen();
    antwort(['ok' => true, 'meldung' => 'Veröffentlicht. Die Änderungen sind jetzt auf der Website sichtbar.']);
  }
  if ($aktion === 'verwerfen') {
    $live = cms_lesen(CMS_LIVE, []);
    json_schreiben(CMS_ENTWURF, $live ?: ['_stand' => '']);
    antwort(['ok' => true, 'entwurf' => $live]);
  }
  antwort(['fehler' => 'Unbekannte Aktion.'], 400);
} catch (RuntimeException $x) {
  antwort(['fehler' => $x->getMessage()], 422);
} catch (Throwable $x) {
  error_log('Admin-API: ' . $x->getMessage());
  antwort(['fehler' => 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es noch einmal.'], 500);
}

/** Hochgeladene Bilder löschen, die weder im Entwurf, live noch in den letzten Ständen vorkommen (frühestens nach 1 Tag) */
function bilder_aufraeumen(): void {
  if (!is_dir(CMS_BILDER)) return;
  $text = (string) @file_get_contents(CMS_ENTWURF) . (string) @file_get_contents(CMS_LIVE);
  foreach (glob(CMS_VERSIONEN . '/*.json') ?: [] as $f) $text .= (string) @file_get_contents($f);
  foreach (scandir(CMS_BILDER) ?: [] as $n) {
    if (preg_match('/^[a-f0-9]{20}\.(webp|jpg)$/', $n) && !str_contains($text, $n) && filemtime(CMS_BILDER . "/$n") < time() - 86400) @unlink(CMS_BILDER . "/$n");
  }
}
