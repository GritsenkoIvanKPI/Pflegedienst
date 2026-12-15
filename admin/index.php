<?php
/* Admin-Bereich – Ambulanter Pflegedienst Funk GmbH: Leitung und Team (Über uns) */
require __DIR__ . '/team-lib.php';
require __DIR__ . '/foto.php';
require __DIR__ . '/auth.php';

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
sitzung_starten();

$post = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
$fehler = '';
$config = config();
$angemeldet = !empty($_SESSION['ok']) && $config;

$weiter = function (string $ziel = '', string $meldung = '') {
  if ($meldung !== '') $_SESSION['meldung'] = $meldung;
  header('Location: /admin/' . $ziel, true, 303);
  exit;
};

if ($post && !csrf_ok()) {
  // auch der Fall: Dateien größer als das Server-Limit → PHP verwirft das ganze Formular
  $fehler = (empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0)
    ? 'Die Fotos sind zusammen zu groß. Bitte laden Sie weniger Fotos auf einmal hoch.'
    : 'Die Sitzung ist abgelaufen. Bitte versuchen Sie es noch einmal.';
} elseif ($post) {
  $aktion = $_POST['aktion'] ?? '';
  try {
    if ($aktion === 'anmelden' && !$angemeldet && $config) {
      $r = anmelden((string) ($_POST['passwort'] ?? ''));
      if ($r === true) $weiter();
      $fehler = $r;
    } elseif ($aktion === 'abmelden') {
      $_SESSION = [];
      session_regenerate_id(true);
      $weiter();
    } elseif ($aktion === 'passwort' && $angemeldet) {
      $neu = (string) ($_POST['neu'] ?? '');
      if (!password_verify((string) ($_POST['alt'] ?? ''), $config['hash'])) throw new RuntimeException('Das bisherige Passwort ist nicht richtig.');
      if (mb_strlen($neu) < 12) throw new RuntimeException('Das neue Passwort muss mindestens 12 Zeichen haben.');
      if ($neu !== (string) ($_POST['neu2'] ?? '')) throw new RuntimeException('Die beiden neuen Passwörter stimmen nicht überein.');
      if (strlen($neu) > 72) throw new RuntimeException('Das neue Passwort ist zu lang.');
      php_schreiben(CONFIG_DATEI, ['hash' => password_hash($neu, PASSWORD_DEFAULT), 'start' => false]);
      session_regenerate_id(true);
      $weiter('', 'Das Passwort wurde geändert.');
    } elseif ($aktion === 'speichern' && $angemeldet && empty($config['start'])) {
      $d = team_laden();
      $gruppe = $_POST['gruppe'] ?? '';
      $id = $_POST['id'] ?? '';
      $felder = ['leitung' => ['name' => 80, 'rolle' => 100, 'zitat' => 400, 'kurztext' => 220], 'team' => ['titel' => 80, 'text' => 220, 'kurztext' => 220]];
      $i = is_string($gruppe) && isset($felder[$gruppe]) ? array_search($id, array_column($d[$gruppe], 'id'), true) : false;
      if ($i === false) throw new RuntimeException('Eintrag nicht gefunden.');
      $e = &$d[$gruppe][$i];
      foreach ($felder[$gruppe] as $k => $max) {
        $w = is_string($_POST[$k] ?? null) ? $_POST[$k] : '';
        $w = trim(preg_replace('/[\r\n\t]+| {2,}/u', ' ', mb_scrub($w)) ?? '');
        if ($w === '' && $k !== 'kurztext') throw new RuntimeException('Bitte füllen Sie alle Textfelder aus.');
        $e[$k] = mb_substr($w, 0, $max);
      }
      if ($gruppe === 'team') $e['personen'] = max(1, min(MAX_FOTOS, (int) ($_POST['personen'] ?? 1)));
      $e_alt_fotos = $e['fotos'];
      $fotos = [];
      $name = fn($v) => mb_substr(trim(preg_replace('/\s+/u', ' ', mb_scrub(is_string($v) ? $v : '')) ?? ''), 0, 60);
      foreach ($e['fotos'] as $n => $f) {
        if (!empty($_POST['loeschen'][$n])) continue;
        $f['name'] = $name($_POST['fotoname'][$n] ?? '');
        $fotos[] = $f;
      }
      $max = $gruppe === 'leitung' ? 1 : MAX_FOTOS;
      $up = $_FILES['foto'] ?? null;
      if (is_array($up['name'] ?? null)) {
        foreach (array_keys($up['name']) as $n) {
          if ($up['error'][$n] === UPLOAD_ERR_NO_FILE) continue;
          if ($gruppe === 'leitung') $fotos = []; // neues Foto ersetzt das alte
          if (count($fotos) >= $max) throw new RuntimeException("Höchstens $max Fotos sind möglich. Bitte entfernen Sie zuerst ein Foto.");
          $fotos[] = ['src' => foto_speichern(['tmp_name' => $up['tmp_name'][$n], 'error' => $up['error'][$n], 'size' => $up['size'][$n]]), 'name' => $name($_POST['neuname'] ?? '')];
        }
      }
      $e['fotos'] = $fotos;
      if ($gruppe === 'leitung' && array_column($fotos, 'src') !== array_column($e_alt_fotos, 'src')) $e['avatar'] = '';
      unset($e);
      team_speichern($d);
      fotos_aufraeumen($d);
      $weiter('#e-' . $id, 'Gespeichert. Die Änderung ist auf der Seite „Über uns“ sichtbar.');
    }
  } catch (RuntimeException $x) {
    $fehler = $x->getMessage();
  } catch (Throwable $x) {
    error_log('Admin: ' . $x->getMessage());
    $fehler = 'Es ist ein Fehler aufgetreten. Bitte versuchen Sie es noch einmal.';
  }
}

$meldung = $_SESSION['meldung'] ?? '';
unset($_SESSION['meldung']);
$csrf = '<input type="hidden" name="csrf" value="' . esc($_SESSION['csrf']) . '">';

$feld = function (string $k, string $label, string $wert, int $max, int $zeilen = 1, string $hilfe = '') {
  $pflicht = $k === 'kurztext' ? '' : ' required';
  $in = $zeilen > 1 ? "<textarea name=\"$k\" rows=\"$zeilen\" maxlength=\"$max\"$pflicht>" . esc($wert) . '</textarea>' : "<input name=\"$k\" maxlength=\"$max\" value=\"" . esc($wert) . "\"$pflicht>";
  return "<label class=\"feld\"><span>$label</span>$in" . ($hilfe ? "<small>$hilfe</small>" : '') . '</label>';
};

$formular = function (string $gruppe, array $e) use ($csrf, $feld): string {
  $titel = $gruppe === 'leitung' ? $e['name'] : $e['titel'];
  $fotos = '';
  foreach ($e['fotos'] as $n => $f) {
    $fotos .= '<li class="foto"><img src="' . esc($f['src']) . '" alt=""><div><label class="feld"><span>Name unter dem Foto (freiwillig)</span><input name="fotoname[' . $n . ']" maxlength="60" value="' . esc($f['name'] ?? '') . '"></label><label class="haken"><input type="checkbox" name="loeschen[' . $n . ']" value="1"> Foto entfernen</label></div></li>';
  }
  $texte = $gruppe === 'leitung'
    ? $feld('name', 'Name', $e['name'], 80) . $feld('rolle', 'Funktion', $e['rolle'], 100) . $feld('zitat', 'Zitat auf der Seite', $e['zitat'], 400, 4) . $feld('kurztext', 'Kurztext auf der Profilkarte', $e['kurztext'], 220, 3)
    : $feld('titel', 'Bereich', $e['titel'], 80) . $feld('text', 'Text auf der Seite', $e['text'], 220, 3) . $feld('kurztext', 'Kurztext auf der Profilkarte', $e['kurztext'], 220, 3)
      . '<label class="feld"><span>Anzahl Personen in diesem Bereich</span><input type="number" name="personen" min="1" max="' . MAX_FOTOS . '" value="' . (int) ($e['personen'] ?? 1) . '"><small>Fehlende Fotos erscheinen in der Bildfolge als „Foto folgt in Kürze“.</small></label>';
  $status = $e['fotos'] ? (count($e['fotos']) === 1 ? '1 Foto' : count($e['fotos']) . ' Fotos') : 'Foto folgt in Kürze';
  $mehr = $gruppe === 'team';
  $upload = $mehr && count($e['fotos']) >= MAX_FOTOS ? '<p class="hinweis">Es sind bereits ' . MAX_FOTOS . ' Fotos vorhanden. Entfernen Sie eines und speichern Sie, um ein neues hinzuzufügen.</p>'
    : '<label class="feld"><span>' . ($mehr ? 'Neue Fotos hinzufügen (höchstens ' . (MAX_FOTOS - count($e['fotos'])) . ')' : ($e['fotos'] ? 'Foto ersetzen' : 'Foto hochladen')) . '</span><input type="file" name="foto[]" accept="image/jpeg,image/png,image/webp"' . ($mehr ? ' multiple' : '') . '><small>JPG, PNG oder WebP, höchstens 12 MB je Foto. Die Größe wird automatisch angepasst.' . ($mehr ? ' Mehrere Fotos wechseln auf der Karte sanft nacheinander.' : '') . '</small></label>';
  return '<details class="eintrag" id="e-' . esc($e['id']) . '"><summary><strong>' . esc($titel) . '</strong><em' . ($e['fotos'] ? '' : ' class="leer"') . '>' . $status . '</em></summary><form method="post" action="/admin/" enctype="multipart/form-data">' . $csrf . '<input type="hidden" name="aktion" value="speichern"><input type="hidden" name="gruppe" value="' . $gruppe . '"><input type="hidden" name="id" value="' . esc($e['id']) . '">' . $texte . ($fotos ? "<ul class=\"fotos\">$fotos</ul>" : '') . $upload . '<button>Speichern</button></form></details>';
};
?><!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Admin-Bereich – Pflegedienst Funk GmbH</title>
<link rel="icon" href="/assets/img/favicon-72.png">
<link rel="stylesheet" href="/admin/admin.css">
<script src="/admin/admin.js" defer></script>
</head>
<body>
<header class="kopf"><img src="/assets/img/logo-funk.png" alt="Pflegedienst Funk GmbH" width="170"><?php if ($angemeldet): ?><nav><a href="/ueber-uns/#leitung" target="_blank" rel="noopener">Seite ansehen</a><form method="post" action="/admin/"><?= $csrf ?><button class="leise" name="aktion" value="abmelden">Abmelden</button></form></nav><?php endif ?></header>
<main>
<?php if ($meldung): ?><p class="meldung" role="status"><?= esc($meldung) ?></p><?php endif ?>
<?php if ($fehler): ?><p class="meldung meldung--fehler" role="alert"><?= esc($fehler) ?></p><?php endif ?>
<?php if (!$config): ?>
<h1>Admin-Bereich</h1><p>Der Zugang ist noch nicht eingerichtet. Es fehlt die Datei admin/config.php.</p>
<?php elseif (!$angemeldet): ?>
<h1>Anmelden</h1>
<form method="post" action="/admin/" class="schmal"><?= $csrf ?><input type="hidden" name="aktion" value="anmelden"><label class="feld"><span>Passwort</span><input type="password" name="passwort" autocomplete="current-password" required autofocus></label><button>Anmelden</button></form>
<?php else: ?>
<?php if (empty($config['start'])): $d = team_laden(); ?>
<h1>Leitung und Team</h1>
<p class="einleitung">Hier ändern Sie Fotos und Texte auf der Seite „Über uns“. Solange ein Foto fehlt, steht auf der Karte „Foto folgt in Kürze“. Veröffentlichen Sie nur Fotos von Personen, die zugestimmt haben.</p>
<h2>Unsere Leitung</h2>
<?php foreach ($d['leitung'] as $e) echo $formular('leitung', $e); ?>
<h2>Unser Team</h2>
<?php foreach ($d['team'] as $e) echo $formular('team', $e); ?>
<?php else: ?>
<h1>Willkommen</h1><p class="einleitung">Bitte legen Sie zuerst Ihr eigenes Passwort fest.</p>
<?php endif ?>
<h2>Passwort ändern</h2>
<form method="post" action="/admin/" class="schmal"><?= $csrf ?><input type="hidden" name="aktion" value="passwort"><label class="feld"><span>Bisheriges Passwort</span><input type="password" name="alt" autocomplete="current-password" required></label><label class="feld"><span>Neues Passwort (mindestens 12 Zeichen)</span><input type="password" name="neu" minlength="12" maxlength="72" autocomplete="new-password" required></label><label class="feld"><span>Neues Passwort wiederholen</span><input type="password" name="neu2" minlength="12" maxlength="72" autocomplete="new-password" required></label><button>Passwort ändern</button></form>
<?php endif ?>
</main>
</body>
</html>
