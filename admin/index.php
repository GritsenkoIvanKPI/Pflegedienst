<?php
/* Admin-Bereich – Ambulanter Pflegedienst Funk GmbH
   Anmeldung, Passwort und der Seiten-Editor (admin/editor.js, Daten über admin/api.php).
   Leitung und Team: admin/team.php */
require __DIR__ . '/auth.php';

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; frame-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
sitzung_starten();

$post = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
$fehler = '';
$config = config();
$angemeldet = !empty($_SESSION['ok']) && $config;

$weiter = function (string $meldung = '') {
  if ($meldung !== '') $_SESSION['meldung'] = $meldung;
  header('Location: /admin/', true, 303);
  exit;
};

if ($post && !csrf_ok()) {
  $fehler = 'Die Sitzung ist abgelaufen. Bitte versuchen Sie es noch einmal.';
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
      $weiter('Das Passwort wurde geändert.');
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
$e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$csrf = '<input type="hidden" name="csrf" value="' . $e($_SESSION['csrf']) . '">';
$editor = $angemeldet && empty($config['start']);
$passwortFormular = '<form method="post" action="/admin/" class="schmal">' . $csrf . '<input type="hidden" name="aktion" value="passwort"><label class="feld"><span>Bisheriges Passwort</span><input type="password" name="alt" autocomplete="current-password" required></label><label class="feld"><span>Neues Passwort (mindestens 12 Zeichen)</span><input type="password" name="neu" minlength="12" maxlength="72" autocomplete="new-password" required></label><label class="feld"><span>Neues Passwort wiederholen</span><input type="password" name="neu2" minlength="12" maxlength="72" autocomplete="new-password" required></label><button>Passwort ändern</button></form>';
?><!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Website bearbeiten – Pflegedienst Funk</title>
<link rel="icon" href="/assets/img/favicon-72.png">
<link rel="stylesheet" href="/admin/admin.css">
<?php if ($editor): ?>
<link rel="stylesheet" href="/admin/editor.css">
<script src="/admin/editor.js" defer></script>
<?php else: ?>
<script src="/admin/admin.js" defer></script>
<?php endif ?>
</head>
<?php if ($editor): ?>
<body class="ed" data-csrf="<?= $e($_SESSION['csrf']) ?>">
<header class="ed-kopf">
  <a class="ed-logo" href="/admin/"><img src="/assets/img/logo-funk.png" alt="Pflegedienst Funk" width="132"><span>Website bearbeiten</span></a>
  <p class="ed-status" id="status" role="status" aria-live="polite">Wird geladen …</p>
  <div class="ed-aktionen">
    <button type="button" class="ed-knopf ed-knopf--leise" id="verwerfen" disabled>Änderungen verwerfen</button>
    <button type="button" class="ed-knopf" id="veroeffentlichen" disabled>Veröffentlichen</button>
    <details class="ed-menue">
      <summary aria-label="Weitere Einstellungen"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></summary>
      <div class="ed-menue__liste">
        <a href="/" target="_blank" rel="noopener">Website in neuem Tab öffnen</a>
        <button type="button" id="passwort-oeffnen">Passwort ändern</button>
        <form method="post" action="/admin/"><?= $csrf ?><button name="aktion" value="abmelden">Abmelden</button></form>
      </div>
    </details>
  </div>
</header>
<?php if ($meldung || $fehler): ?><p class="ed-hinweis<?= $fehler ? ' ed-hinweis--fehler' : '' ?>" role="status"><?= $e($fehler ?: $meldung) ?></p><?php endif ?>
<div class="ed-ansicht" id="ansicht">
  <nav class="ed-nav" id="nav" aria-label="Seiten und Bereiche">
    <label class="ed-suche"><span class="sr">Texte suchen</span><input type="search" id="suche" placeholder="Text auf der Website suchen …" autocomplete="off"></label>
    <div id="nav-liste"></div>
  </nav>
  <main class="ed-bearbeiten" id="bearbeiten" tabindex="-1"></main>
  <section class="ed-vorschau" id="vorschau" aria-label="Vorschau">
    <div class="ed-vorschau__leiste">
      <p class="ed-vorschau__titel"><strong>Vorschau</strong> <span id="vorschau-pfad"></span></p>
      <div class="ed-geraete" role="group" aria-label="Ansicht">
        <button type="button" data-geraet="desktop" aria-pressed="true">Computer</button>
        <button type="button" data-geraet="handy" aria-pressed="false">Handy</button>
      </div>
      <button type="button" class="ed-symbol" id="neu-laden" title="Vorschau neu laden" aria-label="Vorschau neu laden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/></svg></button>
    </div>
    <div class="ed-rahmen" id="rahmen"><iframe id="frame" title="Vorschau der Website"></iframe></div>
    <p class="ed-vorschau__fuss">Die Vorschau zeigt den Entwurf. Besucher sehen die Änderungen erst nach „Veröffentlichen“. Klicken Sie in der Vorschau auf einen Text oder ein Bild, um ihn links zu bearbeiten.</p>
  </section>
</div>
<div class="ed-umschalter" role="group" aria-label="Ansicht wechseln">
  <button type="button" data-zeige="bearbeiten" aria-pressed="true">Bearbeiten</button>
  <button type="button" data-zeige="vorschau" aria-pressed="false">Vorschau</button>
</div>
<dialog class="ed-dialog" id="passwort-dialog">
  <h2>Passwort ändern</h2>
  <?= $passwortFormular ?>
  <form method="dialog"><button class="leise">Schließen</button></form>
</dialog>
<dialog class="ed-dialog" id="frage"><p id="frage-text"></p><div class="ed-dialog__knoepfe"><button type="button" class="leise" value="nein">Abbrechen</button><button type="button" value="ja" id="frage-ja">OK</button></div></dialog>
<div class="ed-toast" id="toast" role="status" aria-live="polite"></div>
</body>
<?php else: ?>
<body>
<header class="kopf"><img src="/assets/img/logo-funk.png" alt="Pflegedienst Funk GmbH" width="170"><?php if ($angemeldet): ?><nav><form method="post" action="/admin/"><?= $csrf ?><button class="leise" name="aktion" value="abmelden">Abmelden</button></form></nav><?php endif ?></header>
<main>
<?php if ($meldung): ?><p class="meldung" role="status"><?= $e($meldung) ?></p><?php endif ?>
<?php if ($fehler): ?><p class="meldung meldung--fehler" role="alert"><?= $e($fehler) ?></p><?php endif ?>
<?php if (!$config): ?>
<h1>Admin-Bereich</h1><p>Der Zugang ist noch nicht eingerichtet. Es fehlt die Datei admin/config.php.</p>
<?php elseif (!$angemeldet): ?>
<h1>Anmelden</h1>
<form method="post" action="/admin/" class="schmal"><?= $csrf ?><input type="hidden" name="aktion" value="anmelden"><label class="feld"><span>Passwort</span><input type="password" name="passwort" autocomplete="current-password" required autofocus></label><button>Anmelden</button></form>
<?php else: ?>
<h1>Willkommen</h1><p class="einleitung">Bitte legen Sie zuerst Ihr eigenes Passwort fest.</p>
<h2>Passwort festlegen</h2>
<?= $passwortFormular ?>
<?php endif ?>
</main>
</body>
<?php endif ?>
</html>
