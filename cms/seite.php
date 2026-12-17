<?php
/* Liefert jede Seite aus: Vorlage + veröffentlichte Änderungen (zwischengespeichert).
   ?vorschau=1 (nur angemeldet im Admin-Bereich): Entwurf mit Markierungen für die Vorschau. */
require __DIR__ . '/lib.php';

$pfad = cms_normpfad((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
$vorschau = false;
if (isset($_GET['vorschau']) && isset($_COOKIE['funk_admin'])) {
  require __DIR__ . '/../admin/auth.php';
  sitzung_starten();
  $vorschau = !empty($_SESSION['ok']);
  session_write_close();
}

header('Content-Type: text/html; charset=utf-8');
if ($vorschau) {
  header('Cache-Control: no-store');
  header('X-Robots-Tag: noindex');
  header('X-Frame-Options: SAMEORIGIN');
  $r = cms_rendern($pfad, cms_daten(true), true);
  if ($r === null) { http_response_code(404); $r = [404, cms_anwenden((string) file_get_contents(CMS_VORLAGEN . '/_404.html'), '/404/', cms_daten(true), true)]; }
  echo $r[1];
  exit;
}

// Zwischenspeicher: gültig, solange Vorlagen und Inhalte unverändert sind
$stand = max(@filemtime(CMS_LIVE) ?: 0, @filemtime(CMS_DATEN . '/felder.json') ?: 0, @filemtime(CMS_INHALTE . '/team.json') ?: 0);
$datei = CMS_CACHE . '/' . md5($pfad) . '.html';
if (is_file($datei) && filemtime($datei) >= $stand) { header('X-Cache: hit'); readfile($datei); exit; }

try {
  $r = cms_rendern($pfad, cms_daten());
} catch (Throwable $e) {
  error_log('Seite ' . $pfad . ': ' . $e->getMessage());
  $r = null;
  // Notfall: statische Seite aus dem Build
  $statisch = __DIR__ . '/..' . $pfad . 'index.html';
  if (is_file($statisch) && !str_contains(realpath($statisch) ?: '', '..')) { readfile($statisch); exit; }
}
if ($r === null) {
  http_response_code(404);
  $f = CMS_CACHE . '/_404.html';
  if (is_file($f) && filemtime($f) >= $stand) { readfile($f); exit; }
  $html = cms_anwenden((string) file_get_contents(CMS_VORLAGEN . '/_404.html'), '/404/', cms_daten(), false);
  if (is_dir(CMS_CACHE) || @mkdir(CMS_CACHE, 0755, true)) @file_put_contents($f, $html, LOCK_EX);
  echo $html;
  exit;
}
if (is_dir(CMS_CACHE) || @mkdir(CMS_CACHE, 0755, true)) @file_put_contents($datei, $r[1], LOCK_EX);
echo $r[1];
