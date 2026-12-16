<?php
/* Gemeinsame Funktionen: Teamdaten laden, speichern, ausgeben.
   Gleiches Markup wie build/team.mjs – Änderungen immer in beiden Dateien vornehmen. */

const TEAM_DATEI    = __DIR__ . '/../inhalte/team.json';
const TEAM_STANDARD = __DIR__ . '/team-standard.json';
const TEAM_BILDER   = __DIR__ . '/../inhalte/team';
const MAX_FOTOS     = 6;

/** Ausgangsdaten plus gespeicherte Änderungen; Einträge und Reihenfolge sind fest vorgegeben. */
function team_laden(): array {
  $basis = json_decode((string) file_get_contents(TEAM_STANDARD), true, 32, JSON_THROW_ON_ERROR);
  if (!is_file(TEAM_DATEI)) return $basis;
  $neu = json_decode((string) file_get_contents(TEAM_DATEI), true, 32, JSON_THROW_ON_ERROR);
  foreach (['leitung', 'team'] as $gruppe) {
    $nach = array_column($neu[$gruppe] ?? [], null, 'id');
    foreach ($basis[$gruppe] as &$eintrag) {
      foreach ($nach[$eintrag['id']] ?? [] as $k => $v) {
        if ($k !== 'id' && $k !== 'icon' && array_key_exists($k, $eintrag) && gettype($v) === gettype($eintrag[$k])) $eintrag[$k] = $v;
      }
      if (isset($eintrag['avatar']) && !preg_match('#^/(inhalte/team|assets/img)/[A-Za-z0-9._-]+\.(webp|jpg)$#', (string) $eintrag['avatar'])) $eintrag['avatar'] = '';
      $eintrag['fotos'] = array_values(array_filter($eintrag['fotos'], fn($f) => is_array($f) && preg_match('#^/(inhalte/team|assets/img)/[A-Za-z0-9._-]+\.(webp|jpg)$#', (string) ($f['src'] ?? ''))));
    }
    unset($eintrag);
  }
  return $basis;
}

function team_speichern(array $d): void {
  $json = json_encode($d, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
  $tmp = TEAM_DATEI . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, $json, LOCK_EX) === false || !rename($tmp, TEAM_DATEI)) throw new RuntimeException('Der Ordner „inhalte“ ist nicht beschreibbar.');
}

define('PLUS', '<span class="profile-btn__plus"><svg class="icon"><use href="#i-plus"/></svg></span>');
function esc($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function icon_svg(string $n): string { return '<svg class="icon"><use href="#i-' . esc($n) . '"/></svg>'; }

function initialen(string $name): string {
  $teile = array_slice(preg_split('/\s+/u', trim($name)) ?: [], 0, 2);
  return implode('', array_map(fn($w) => mb_substr($w, 0, 1), $teile));
}

/* Fotos einer Karte – werden beim Antippen groß in der Fotoansicht gezeigt (assets/js/main.js).
   Gleiche Ausgabe wie build/team.mjs. */
function folie_html(string $src, string $alt, string $cap, string $sub): string {
  $leer = '<span class="profile__empty">' . icon_svg('camera') . 'Foto folgt in Kürze</span>';
  return '<figure class="profile__slide' . ($src === '' ? ' profile__slide--empty' : '') . '" data-caption="' . esc($cap) . '" data-sub="' . esc($sub) . '">'
    . ($src === '' ? $leer : '<img src="' . esc($src) . '" alt="' . esc($alt) . '" width="1000" height="1250" loading="lazy">') . '</figure>';
}

function leitung_folien(array $l): string {
  if (!$l['fotos']) return folie_html('', '', $l['name'], $l['rolle']);
  $out = '';
  foreach (array_slice($l['fotos'], 0, MAX_FOTOS) as $f) {
    $name = $f['name'] ?? '';
    $out .= folie_html($f['src'], $name ?: $l['name'] . ', ' . $l['rolle'], $name ?: $l['name'], $l['rolle']);
  }
  return $out;
}

function team_folien(array $t): string {
  $fotos = array_values(array_slice($t['fotos'], 0, MAX_FOTOS));
  $n = min(max(count($fotos), (int) ($t['personen'] ?? 1), 1), MAX_FOTOS);
  $out = '';
  foreach ($fotos as $f) {
    $name = $f['name'] ?? '';
    $out .= folie_html($f['src'], $name ? $name . ' – ' . $t['titel'] : $t['titel'], $name ?: $t['titel'], $name ? $t['titel'] : '');
  }
  for ($i = count($fotos); $i < $n; $i++) $out .= folie_html('', '', $t['titel'], '');
  return $out;
}

function profil_html(string $id, string $folien): string {
  return '<div class="profile" id="profil-' . esc($id) . '" data-profile-card>' . $folien . '</div>';
}

/** Kreis: eigenes Porträt, sonst erstes Foto, sonst Initialen */
function avatar_html(array $l): string {
  $src = ($l['avatar'] ?? '') ?: ($l['fotos'][0]['src'] ?? '');
  if ($src === '') return '<span class="member__avatar" aria-hidden="true">' . esc(initialen($l['name'])) . '</span>';
  return '<span class="member__avatar member__avatar--photo' . (($l['avatar'] ?? '') ? '' : ' member__avatar--cover') . '" aria-hidden="true"><img src="' . esc($src) . '" alt="" width="240" height="240" loading="lazy"></span>';
}

function leitung_html(array $liste): string {
  $out = '<ul class="quotes" role="list" data-profile-group>';
  foreach ($liste as $l) {
    $out .= "\n" . '<li class="quote-card" data-reveal><p>„' . esc($l['zitat']) . '“</p><footer class="has-profile" data-profile><button class="profile-btn" type="button" aria-haspopup="dialog">' . avatar_html($l) . '<span class="profile-btn__text"><strong>' . esc($l['name']) . '</strong><small>' . esc($l['rolle']) . '</small></span>' . PLUS . '</button>' . profil_html($l['id'], leitung_folien($l)) . '</footer></li>';
  }
  return $out . "\n</ul>";
}

function team_html(array $liste): string {
  $out = '<ul class="features features--3" role="list">';
  foreach ($liste as $t) {
    $out .= "\n" . '<li class="feature has-profile" data-reveal data-profile><span class="feature__icon">' . icon_svg($t['icon']) . '</span><div class="feature__main"><h3><button class="profile-btn" type="button" aria-haspopup="dialog"><span class="profile-btn__text">' . esc($t['titel']) . '</span>' . PLUS . '</button></h3><p>' . esc($t['text']) . '</p></div>' . profil_html($t['id'], team_folien($t)) . '</li>';
  }
  return $out . "\n</ul>";
}

function team_einsetzen(string $html, string $marke, string $neu): string {
  $a = "<!--team:$marke-->";
  $b = "<!--/team:$marke-->";
  $von = strpos($html, $a);
  $bis = strpos($html, $b);
  if ($von === false || $bis === false || $bis < $von) return $html;
  return substr($html, 0, $von + strlen($a)) . $neu . substr($html, $bis);
}
