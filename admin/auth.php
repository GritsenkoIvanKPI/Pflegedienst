<?php
/* Anmeldung: Passwort-Hash in config.php (nicht im Repository), Sperre nach Fehlversuchen, CSRF-Schutz */
const CONFIG_DATEI = __DIR__ . '/config.php';
const SPERRE_DATEI = __DIR__ . '/sperre.php';

function sitzung_starten(): void {
  $https = ($_SERVER['HTTPS'] ?? '') !== '' && ($_SERVER['HTTPS'] ?? '') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  session_name('funk_admin');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $https]);
  ini_set('session.use_strict_mode', '1');
  // früheres Cookie nur für /admin/ entfernen (sonst zwei Sitzungen nebeneinander)
  if (str_starts_with((string) ($_SERVER['REQUEST_URI'] ?? ''), '/admin/')) setcookie('funk_admin', '', ['expires' => 1, 'path' => '/admin/']);
  session_start();
  if (!empty($_SESSION['ok']) && time() - ($_SESSION['zeit'] ?? 0) > 7200) { $_SESSION = []; session_regenerate_id(true); }
  $_SESSION['zeit'] = time();
  $_SESSION['csrf'] ??= bin2hex(random_bytes(24));
}

function config(): ?array {
  if (!is_file(CONFIG_DATEI)) return null;
  $c = include CONFIG_DATEI;
  return is_array($c) && !empty($c['hash']) ? $c : null;
}

function php_schreiben(string $datei, array $werte): void {
  $tmp = $datei . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
  if (file_put_contents($tmp, "<?php\nreturn " . var_export($werte, true) . ";\n", LOCK_EX) === false || !rename($tmp, $datei)) throw new RuntimeException('Der Ordner „admin“ ist nicht beschreibbar.');
  if (function_exists('opcache_invalidate')) @opcache_invalidate($datei, true);
}

function sperren(): array {
  clearstatcache();
  $s = is_file(SPERRE_DATEI) ? include SPERRE_DATEI : [];
  return array_filter(is_array($s) ? $s : [], fn($e) => ($e['zeit'] ?? 0) > time() - 900);
}

/** Gibt bei Erfolg true zurück, sonst eine Fehlermeldung */
function anmelden(string $passwort): bool|string {
  $ip = substr(hash('sha256', 'funk' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);
  $s = sperren();
  if (($s[$ip]['n'] ?? 0) >= 5) return 'Zu viele Fehlversuche. Bitte warten Sie 15 Minuten.';
  $c = config();
  if ($c && password_verify($passwort, $c['hash'])) {
    unset($s[$ip]);
    php_schreiben(SPERRE_DATEI, $s);
    session_regenerate_id(true);
    $_SESSION['ok'] = true;
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return true;
  }
  $s[$ip] = ['n' => ($s[$ip]['n'] ?? 0) + 1, 'zeit' => time()];
  php_schreiben(SPERRE_DATEI, $s);
  return 'Das Passwort ist nicht richtig.';
}

function csrf_ok(): bool {
  $t = $_SERVER['HTTP_X_CSRF'] ?? $_POST['csrf'] ?? null;
  return is_string($t) && hash_equals($_SESSION['csrf'], $t);
}
