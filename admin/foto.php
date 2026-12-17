<?php
/* Hochgeladenes Foto prüfen, drehen, verkleinern und neu speichern.
   Durch das Neuspeichern werden GPS-Daten und alle anderen Zusatzinfos entfernt. */
function foto_speichern(array $datei, string $ordner = '', string $url = '/inhalte/team', int $max = 1200): string {
  $fehler = $datei['error'] ?? UPLOAD_ERR_NO_FILE;
  if ($fehler === UPLOAD_ERR_INI_SIZE || $fehler === UPLOAD_ERR_FORM_SIZE) throw new RuntimeException('Das Foto ist zu groß.');
  if ($fehler !== UPLOAD_ERR_OK || !is_uploaded_file($datei['tmp_name'])) throw new RuntimeException('Das Foto konnte nicht hochgeladen werden.');
  return foto_verarbeiten($datei['tmp_name'], (int) $datei['size'], $ordner, $url, $max);
}

function foto_verarbeiten(string $pfad, int $groesse, string $ordner = '', string $url = '/inhalte/team', int $max = 1200): string {
  $ordner = $ordner !== '' ? $ordner : TEAM_BILDER;
  if ($groesse > 12 * 1024 * 1024) throw new RuntimeException('Das Foto ist größer als 12 MB.');
  $info = @getimagesize($pfad);
  $lesen = [IMAGETYPE_JPEG => 'imagecreatefromjpeg', IMAGETYPE_PNG => 'imagecreatefrompng', IMAGETYPE_WEBP => 'imagecreatefromwebp'];
  if (!$info || !isset($lesen[$info[2]])) throw new RuntimeException('Bitte nur Fotos als JPG, PNG oder WebP hochladen.');
  [$b, $h] = $info;
  if ($b < 300 || $h < 300) throw new RuntimeException('Das Foto ist zu klein (mindestens 300 × 300 Pixel).');
  if ($b * $h > 40000000) throw new RuntimeException('Das Foto hat zu viele Pixel. Bitte verkleinern Sie es auf höchstens 6000 × 6000.');
  @ini_set('memory_limit', '384M');
  $quelle = @$lesen[$info[2]]($pfad);
  if (!$quelle) throw new RuntimeException('Das Foto konnte nicht gelesen werden.');
  $f = min(1, $max / max($b, $h));
  $nb = max(1, (int) round($b * $f));
  $nh = max(1, (int) round($h * $f));
  $ziel = imagecreatetruecolor($nb, $nh);
  imagefill($ziel, 0, 0, imagecolorallocate($ziel, 254, 254, 254));
  imagecopyresampled($ziel, $quelle, 0, 0, 0, 0, $nb, $nh, $b, $h);
  // Handyfotos richtig herum drehen
  if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
    $lage = (int) ((@exif_read_data($pfad) ?: [])['Orientation'] ?? 1);
    $winkel = [3 => 180, 6 => -90, 8 => 90][$lage] ?? 0;
    if ($winkel) $ziel = imagerotate($ziel, $winkel, 0);
  }
  if (!is_dir($ordner) && !@mkdir($ordner, 0755, true)) throw new RuntimeException('Der Ordner „inhalte“ ist nicht beschreibbar.');
  $webp = function_exists('imagewebp');
  $name = bin2hex(random_bytes(10)) . ($webp ? '.webp' : '.jpg');
  $ok = $webp ? imagewebp($ziel, $ordner . "/$name", 84) : imagejpeg($ziel, $ordner . "/$name", 86);
  if (!$ok) throw new RuntimeException('Das Foto konnte nicht gespeichert werden.');
  return "$url/$name";
}

/** Nicht mehr verwendete hochgeladene Fotos löschen */
function fotos_aufraeumen(array $d): void {
  if (!is_dir(TEAM_BILDER)) return;
  $benutzt = [];
  foreach (['leitung', 'team'] as $g) foreach ($d[$g] as $e) foreach ($e['fotos'] as $f) $benutzt[basename($f['src'])] = true;
  foreach (scandir(TEAM_BILDER) ?: [] as $n) if (preg_match('/^[a-f0-9]{20}\.(webp|jpg)$/', $n) && !isset($benutzt[$n])) @unlink(TEAM_BILDER . '/' . $n);
}
