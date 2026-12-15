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

function esc($s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function icon_svg(string $n): string { return '<svg class="icon"><use href="#i-' . esc($n) . '"/></svg>'; }

function initialen(string $name): string {
  $teile = array_slice(preg_split('/\s+/u', trim($name)) ?: [], 0, 2);
  return implode('', array_map(fn($w) => mb_substr($w, 0, 1), $teile));
}

function fotos_html(array $fotos, string $titel, int $personen = 1): string {
  $leer = '<span class="profile__empty">' . icon_svg('camera') . 'Foto folgt in Kürze</span>';
  if (!$fotos) return '<div class="profile__photos profile__photos--0">' . $leer . '</div>';
  $fotos = array_values(array_slice($fotos, 0, MAX_FOTOS));
  $n = min(max(count($fotos), $personen, 1), MAX_FOTOS);
  $out = '';
  foreach ($fotos as $i => $f) {
    $name = $f['name'] ?? '';
    $out .= '<figure' . ($n > 1 && $i === 0 ? ' class="is-active"' : '') . '><img src="' . esc($f['src']) . '" alt="' . esc($name ?: $titel) . '" width="800" height="476" loading="lazy">' . ($name ? '<figcaption>' . esc($name) . '</figcaption>' : '') . '</figure>';
  }
  for ($i = count($fotos); $i < $n; $i++) $out .= '<figure class="profile__slot">' . $leer . '</figure>';
  if ($n === 1) return '<div class="profile__photos profile__photos--1">' . $out . '</div>';
  $dots = '';
  for ($i = 0; $i < $n; $i++) $dots .= '<i' . ($i === 0 ? ' class="is-active"' : '') . '></i>';
  return '<div class="profile__photos profile__photos--slides" data-slides>' . $out . '<span class="profile__dots" aria-hidden="true">' . $dots . '</span></div>';
}

/** Kreis: eigenes Porträt, sonst erstes Foto, sonst Initialen */
function avatar_html(array $l): string {
  $src = ($l['avatar'] ?? '') ?: ($l['fotos'][0]['src'] ?? '');
  if ($src === '') return '<span class="member__avatar" aria-hidden="true">' . esc(initialen($l['name'])) . '</span>';
  return '<span class="member__avatar member__avatar--photo' . (($l['avatar'] ?? '') ? '' : ' member__avatar--cover') . '" aria-hidden="true"><img src="' . esc($src) . '" alt="" width="240" height="240" loading="lazy"></span>';
}

function profil_html(string $id, string $titel, string $rolle, string $text, array $fotos, int $personen = 1): string {
  return '<div class="profile" id="profil-' . esc($id) . '" data-profile-card>' . fotos_html($fotos, $titel, $personen)
    . '<div class="profile__body"><strong class="profile__name">' . esc($titel) . '</strong>'
    . ($rolle !== '' ? '<span class="profile__role">' . esc($rolle) . '</span>' : '')
    . ($text !== '' ? '<span class="profile__text">' . esc($text) . '</span>' : '') . '</div></div>';
}

function leitung_html(array $liste): string {
  $out = '<ul class="quotes" role="list">';
  foreach ($liste as $l) {
    $out .= "\n" . '<li class="quote-card" data-reveal><p>„' . esc($l['zitat']) . '“</p><footer class="has-profile" data-profile><button class="profile-btn" type="button" aria-expanded="false" aria-controls="profil-' . esc($l['id']) . '">' . avatar_html($l) . '<span class="profile-btn__text"><strong>' . esc($l['name']) . '</strong><small>' . esc($l['rolle']) . '</small></span><span class="profile-btn__plus">' . icon_svg('plus') . '</span></button>' . profil_html($l['id'], $l['name'], $l['rolle'], $l['kurztext'], $l['fotos']) . '</footer></li>';
  }
  return $out . "\n</ul>";
}

function team_html(array $liste): string {
  $out = '<ul class="features features--3" role="list">';
  foreach ($liste as $t) {
    $out .= "\n" . '<li class="feature has-profile" data-reveal data-profile><span class="feature__icon">' . icon_svg($t['icon']) . '</span><div class="feature__main"><h3><button class="profile-btn" type="button" aria-expanded="false" aria-controls="profil-' . esc($t['id']) . '"><span class="profile-btn__text">' . esc($t['titel']) . '</span><span class="profile-btn__plus">' . icon_svg('plus') . '</span></button></h3><p>' . esc($t['text']) . '</p></div>' . profil_html($t['id'], $t['titel'], '', $t['kurztext'], $t['fotos'], (int) ($t['personen'] ?? 1)) . '</li>';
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
