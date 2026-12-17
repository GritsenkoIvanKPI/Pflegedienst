<?php
/* Admin-Bereich – Leitung und Team (Seite „Über uns“). Anmeldung und Passwort: admin/index.php */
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
if (!$angemeldet || !empty($config['start'])) { header('Location: /admin/', true, 303); exit; }

$weiter = function (string $ziel = '', string $meldung = '') {
  if ($meldung !== '') $_SESSION['meldung'] = $meldung;
  header('Location: /admin/team.php' . $ziel, true, 303);
  exit;
};

if ($post && !csrf_ok()) {
  // auch der Fall: Dateien größer als das Server-Limit → PHP verwirft das ganze Formular
  $fehler = (empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0)
    ? 'Фото разом завеликі. Завантажуйте менше фото за раз.'
    : 'Сесія завершилася. Спробуйте ще раз.';
} elseif ($post) {
  $aktion = $_POST['aktion'] ?? '';
  try {
    if ($aktion === 'speichern') {
      $d = team_laden();
      $gruppe = $_POST['gruppe'] ?? '';
      $id = $_POST['id'] ?? '';
      $felder = ['leitung' => ['name' => 80, 'rolle' => 100, 'zitat' => 400], 'team' => ['titel' => 80, 'text' => 220]];
      $i = is_string($gruppe) && isset($felder[$gruppe]) ? array_search($id, array_column($d[$gruppe], 'id'), true) : false;
      if ($i === false) throw new RuntimeException('Запис не знайдено.');
      $e = &$d[$gruppe][$i];
      foreach ($felder[$gruppe] as $k => $max) {
        $w = is_string($_POST[$k] ?? null) ? $_POST[$k] : '';
        $w = trim(preg_replace('/[\r\n\t]+| {2,}/u', ' ', mb_scrub($w)) ?? '');
        if ($w === '' && $k !== 'kurztext') throw new RuntimeException('Заповніть, будь ласка, усі текстові поля.');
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
          if (count($fotos) >= $max) throw new RuntimeException("Можна щонайбільше $max фото. Спочатку видаліть одне фото.");
          $fotos[] = ['src' => foto_speichern(['tmp_name' => $up['tmp_name'][$n], 'error' => $up['error'][$n], 'size' => $up['size'][$n]]), 'name' => $name($_POST['neuname'] ?? '')];
        }
      }
      $e['fotos'] = $fotos;
      if ($gruppe === 'leitung' && array_column($fotos, 'src') !== array_column($e_alt_fotos, 'src')) $e['avatar'] = '';
      unset($e);
      team_speichern($d);
      fotos_aufraeumen($d);
      $weiter('#e-' . $id, 'Збережено. Зміна вже видна на сторінці «Über uns».');
    }
  } catch (RuntimeException $x) {
    $fehler = $x->getMessage();
  } catch (Throwable $x) {
    error_log('Admin: ' . $x->getMessage());
    $fehler = 'Сталася помилка. Спробуйте ще раз.';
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
    $fotos .= '<li class="foto"><img src="' . esc($f['src']) . '" alt=""><div><label class="feld"><span>Ім’я під фото (необов’язково)</span><input name="fotoname[' . $n . ']" maxlength="60" value="' . esc($f['name'] ?? '') . '"></label><label class="haken"><input type="checkbox" name="loeschen[' . $n . ']" value="1"> Видалити фото</label></div></li>';
  }
  $texte = $gruppe === 'leitung'
    ? $feld('name', 'Ім’я', $e['name'], 80) . $feld('rolle', 'Посада', $e['rolle'], 100) . $feld('zitat', 'Цитата на сторінці', $e['zitat'], 400, 4)
    : $feld('titel', 'Напрям', $e['titel'], 80) . $feld('text', 'Текст на сторінці', $e['text'], 220, 3)
      . '<label class="feld"><span>Кількість людей у цьому напрямі</span><input type="number" name="personen" min="1" max="' . MAX_FOTOS . '" value="' . (int) ($e['personen'] ?? 1) . '"><small>Відсутні фото показуються в галереї як «Foto folgt in Kürze» (фото незабаром).</small></label>';
  $status = $e['fotos'] ? count($e['fotos']) . ' фото' : 'Фото ще немає';
  $mehr = $gruppe === 'team';
  $upload = $mehr && count($e['fotos']) >= MAX_FOTOS ? '<p class="hinweis">Уже є ' . MAX_FOTOS . ' фото. Видаліть одне й збережіть, щоб додати нове.</p>'
    : '<label class="feld"><span>' . ($mehr ? 'Додати нові фото (щонайбільше ' . (MAX_FOTOS - count($e['fotos'])) . ')' : ($e['fotos'] ? 'Замінити фото' : 'Завантажити фото')) . '</span><input type="file" name="foto[]" accept="image/jpeg,image/png,image/webp"' . ($mehr ? ' multiple' : '') . '><small>JPG, PNG або WebP, до 12 МБ на фото. Розмір підлаштовується автоматично.' . ($mehr ? ' Після натискання фото відкривається великим; кілька фото гортаються стрілками.' : '') . '</small></label>';
  return '<details class="eintrag" id="e-' . esc($e['id']) . '"><summary><strong>' . esc($titel) . '</strong><em' . ($e['fotos'] ? '' : ' class="leer"') . '>' . $status . '</em></summary><form method="post" action="/admin/team.php" enctype="multipart/form-data">' . $csrf . '<input type="hidden" name="aktion" value="speichern"><input type="hidden" name="gruppe" value="' . $gruppe . '"><input type="hidden" name="id" value="' . esc($e['id']) . '">' . $texte . ($fotos ? "<ul class=\"fotos\">$fotos</ul>" : '') . $upload . '<button>Зберегти</button></form></details>';
};
?><!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Керівництво і команда – адмін-панель</title>
<link rel="icon" href="/assets/img/favicon-72.png">
<link rel="stylesheet" href="/admin/admin.css">
<script src="/admin/admin.js" defer></script>
</head>
<body>
<header class="kopf"><img src="/assets/img/logo-funk.png" alt="Pflegedienst Funk GmbH" width="170"><nav><a href="/admin/">Назад до редактора</a><a href="/ueber-uns/#leitung" target="_blank" rel="noopener">Переглянути сторінку</a></nav></header>
<main>
<?php if ($meldung): ?><p class="meldung" role="status"><?= esc($meldung) ?></p><?php endif ?>
<?php if ($fehler): ?><p class="meldung meldung--fehler" role="alert"><?= esc($fehler) ?></p><?php endif ?>
<?php $d = team_laden(); ?>
<h1>Керівництво і команда</h1>
<p class="einleitung">Тут змінюються фото й тексти блоків «Unsere Leitung» і «Unser Team» на сторінці «Über uns», а також контактні особи на сторінці «Kontakt». Збережені зміни одразу видно на сайті. Поки фото немає, на картці написано «Foto folgt in Kürze». Публікуйте лише фото людей, які на це погодилися. Тексти пишіть німецькою.</p>
<h2>Керівництво (Unsere Leitung)</h2>
<?php foreach ($d['leitung'] as $e) echo $formular('leitung', $e); ?>
<h2>Команда (Unser Team)</h2>
<?php foreach ($d['team'] as $e) echo $formular('team', $e); ?>
</main>
</body>
</html>
