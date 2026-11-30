<?php
/* Liefert die fertige Seite aus. Wurden im Admin-Bereich Leitung/Team bearbeitet
   (inhalte/team.json), werden nur diese beiden Abschnitte ersetzt. */
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
$html = (string) file_get_contents(__DIR__ . '/index.html');
try {
  require __DIR__ . '/../admin/team-lib.php';
  if (is_file(TEAM_DATEI)) {
    $d = team_laden();
    $html = team_einsetzen($html, 'leitung', leitung_html($d['leitung']));
    $html = team_einsetzen($html, 'team', team_html($d['team']));
  }
} catch (Throwable $e) {
  error_log('Über uns, Team: ' . $e->getMessage()); // Seite erscheint dann mit den Standardtexten
}
echo $html;
