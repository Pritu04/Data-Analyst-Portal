<?php
declare(strict_types=1);

ini_set('display_errors', '0');

/**
 * Data Analyst Internship Portal - PHP 8 API Backend for Hostinger PHP/HTML Hosting
 * Mirrors all endpoints from server.ts & server/portalStore.ts with atomic JSON storage.
 */

const CURRENT_SEED_VERSION = 4;
const DEFAULT_PROGRAM_ID = 'prog_data_analyst_2026';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTENSIONS = [
    'xlsx', 'xls', 'csv', 'sql', 'ipynb', 'pdf', 'json', 'txt', 'pbix', 'py', 'twb', 'twbx',
];

$configPath = __DIR__ . '/config.php';
$config = file_exists($configPath) ? (require $configPath) : [];
if (!is_array($config)) {
    $config = [];
}

function cfg(string $key, mixed $default = ''): mixed
{
    global $config;
    $env = getenv($key);
    if ($env !== false && $env !== '') {
        return $env;
    }
    return $config[$key] ?? $default;
}

$DATA_DIR = rtrim((string)cfg('DATA_DIR', __DIR__ . '/../data'), '/\\');
$UPLOADS_DIR = rtrim((string)cfg('UPLOADS_DIR', __DIR__ . '/../uploads'), '/\\');
$DB_FILE = $DATA_DIR . DIRECTORY_SEPARATOR . 'portal-db.json';
$LOCK_FILE = $DATA_DIR . DIRECTORY_SEPARATOR . '.portal-db.lock';
$SECRET_FILE = $DATA_DIR . DIRECTORY_SEPARATOR . '.session-secret';

if (!is_dir($DATA_DIR)) {
    @mkdir($DATA_DIR, 0755, true);
}
if (!is_dir($UPLOADS_DIR)) {
    @mkdir($UPLOADS_DIR, 0755, true);
}

// --- Response & Utility Helpers ---

function send_json(int $status, mixed $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function send_error(int $status, string $message): never
{
    send_json($status, ['error' => $message]);
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function now_iso(): string
{
    return gmdate('Y-m-d\TH:i:s.000\Z');
}

function make_safe_id(string $prefix): string
{
    $rand = bin2hex(random_bytes(4));
    $ms = (int)round(microtime(true) * 1000);
    return preg_replace('/[^a-zA-Z0-9_\-]/', '_', "{$prefix}_{$ms}_{$rand}") ?? "{$prefix}_{$ms}";
}

function normalize_email(string $raw): string
{
    return substr(strtolower(trim($raw)), 0, 160);
}

function extract_phone_digits(mixed $raw): string
{
    if (!is_string($raw)) {
        return '';
    }
    $trimmed = trim($raw);
    if ($trimmed === '' || strtolower($trimmed) === 'not provided') {
        return '';
    }
    return (string)preg_replace('/\D/', '', $trimmed);
}

function normalize_phone_number_input(mixed $raw, bool $allowEmpty = true): string
{
    if (!is_string($raw)) {
        if ($allowEmpty) {
            return 'Not provided';
        }
        send_error(400, 'Please enter a valid mobile number (7 to 15 digits).');
    }
    $trimmed = substr((string)preg_replace('/\s+/', ' ', trim($raw)), 0, 30);
    if ($trimmed === '' || strtolower($trimmed) === 'not provided') {
        if ($allowEmpty) {
            return 'Not provided';
        }
        send_error(400, 'Please enter a valid mobile number (7 to 15 digits).');
    }
    if (!preg_match('/^[+\d\s().-]+$/', $trimmed)) {
        send_error(400, 'Mobile number can only contain digits, +, spaces, dashes, or parentheses.');
    }
    $digits = extract_phone_digits($trimmed);
    if (strlen($digits) < 7 || strlen($digits) > 15) {
        send_error(400, 'Please enter a valid mobile number (7 to 15 digits).');
    }
    return $trimmed;
}

function assert_unique_phone_number(array $state, string $phoneNumber, ?string $excludeUid = null): void
{
    $digits = extract_phone_digits($phoneNumber);
    if ($digits === '') {
        return;
    }
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') !== $excludeUid && extract_phone_digits($p['phoneNumber'] ?? '') === $digits) {
            send_error(409, 'This mobile number is already registered to another account.');
        }
    }
}

function to_self_profile(?array $user, array $profile): array
{
    unset($profile['hasRecoveryPin']);
    $profile['hasRecoveryPin'] = !empty($user['recoveryPinHash']);
    return $profile;
}

function normalize_optional_recovery_pin_hash(mixed $raw): ?string
{
    if (!is_string($raw)) {
        return null;
    }
    $trimmed = trim($raw);
    if ($trimmed === '') {
        return null;
    }
    if (!preg_match('/^\d{4,8}$/', $trimmed)) {
        send_error(400, 'Recovery PIN must be 4 to 8 digits.');
    }
    return password_hash($trimmed, PASSWORD_DEFAULT);
}

function sanitize_reset_request(array $req): array
{
    unset($req['resetCodeHash'], $req['resetCode']);
    return $req;
}

function normalize_bounded_string(mixed $raw, int $minLen, int $maxLen, string $fallback): string
{
    if (!is_string($raw)) {
        return $fallback;
    }
    $cleaned = mb_substr(trim($raw), 0, $maxLen, 'UTF-8');
    return mb_strlen($cleaned, 'UTF-8') >= $minLen ? $cleaned : $fallback;
}

function sanitize_safe_url(mixed $raw): string
{
    if (!is_string($raw)) {
        return '';
    }
    $trimmed = substr(trim($raw), 0, 600);
    if ($trimmed === '') {
        return '';
    }
    if (
        str_starts_with($trimmed, '/api/files/') ||
        str_starts_with($trimmed, '/api/datasets/') ||
        str_starts_with($trimmed, 'https://') ||
        str_starts_with($trimmed, 'http://')
    ) {
        return $trimmed;
    }
    return '';
}

function base64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string|false
{
    $remainder = strlen($data) % 4;
    if ($remainder !== 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'), true);
}

function get_session_secret(): string
{
    global $DATA_DIR, $SECRET_FILE;
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }

    $envSecret = trim((string)cfg('SESSION_SECRET', ''));
    if (strlen($envSecret) >= 16) {
        $cached = $envSecret;
        return $cached;
    }

    if (file_exists($SECRET_FILE)) {
        $persisted = trim((string)@file_get_contents($SECRET_FILE));
        if (strlen($persisted) >= 32) {
            $cached = $persisted;
            return $cached;
        }
    }

    if (!is_dir($DATA_DIR)) {
        @mkdir($DATA_DIR, 0755, true);
    }
    $generated = bin2hex(random_bytes(32));
    @file_put_contents($SECRET_FILE, $generated, LOCK_EX);
    @chmod($SECRET_FILE, 0600);
    $cached = $generated;
    return $cached;
}

function sign_session_token(array $user): string
{
    $nowMs = (int)round(microtime(true) * 1000);
    $payload = [
        'uid' => $user['uid'],
        'email' => $user['email'],
        'role' => $user['role'],
        'iat' => $nowMs,
        'exp' => $nowMs + SESSION_TTL_MS,
    ];
    $payloadB64 = base64url_encode((string)json_encode($payload, JSON_UNESCAPED_SLASHES));
    $sig = base64url_encode(hash_hmac('sha256', $payloadB64, get_session_secret(), true));
    return "{$payloadB64}.{$sig}";
}

function get_bearer_token(): ?string
{
    $header = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = (string)$_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = (string)$_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower((string)$k) === 'authorization') {
                $header = (string)$v;
                break;
            }
        }
    }
    if (stripos($header, 'Bearer ') === 0) {
        return trim(substr($header, 7));
    }
    return null;
}

function verify_session_token_payload(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return null;
    }
    [$payloadB64, $sigB64] = $parts;
    if ($payloadB64 === '' || $sigB64 === '') {
        return null;
    }
    $expectedSig = base64url_encode(hash_hmac('sha256', $payloadB64, get_session_secret(), true));
    if (!hash_equals($expectedSig, $sigB64)) {
        return null;
    }
    $raw = base64url_decode($payloadB64);
    if ($raw === false) {
        return null;
    }
    $parsed = json_decode($raw, true);
    if (!is_array($parsed)) {
        return null;
    }
    if (empty($parsed['uid']) || empty($parsed['email']) || empty($parsed['role']) || !isset($parsed['exp'])) {
        return null;
    }
    $nowMs = (int)round(microtime(true) * 1000);
    if ($nowMs > (int)$parsed['exp']) {
        return null;
    }
    return $parsed;
}

function get_credential_vault_key(): string
{
    return hash('sha256', get_session_secret() . ':credential-vault-v1', true);
}

function encrypt_credential_password(string $plainPassword): string
{
    if (!function_exists('openssl_encrypt') || $plainPassword === '') {
        return '';
    }
    $iv = random_bytes(12);
    $tag = '';
    $encrypted = openssl_encrypt(
        $plainPassword,
        'aes-256-gcm',
        get_credential_vault_key(),
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );
    if ($encrypted === false || $tag === '') {
        return '';
    }
    return base64_encode($iv) . ':' . base64_encode($tag) . ':' . base64_encode($encrypted);
}

function decrypt_credential_password(?string $payload): ?string
{
    if (!is_string($payload) || $payload === '' || !function_exists('openssl_decrypt')) {
        return null;
    }
    $parts = explode(':', $payload);
    if (count($parts) !== 3) {
        return null;
    }
    $iv = base64_decode($parts[0], true);
    $tag = base64_decode($parts[1], true);
    $data = base64_decode($parts[2], true);
    if ($iv === false || $tag === false || $data === false || strlen($iv) !== 12 || strlen($tag) !== 16) {
        return null;
    }
    $decrypted = openssl_decrypt(
        $data,
        'aes-256-gcm',
        get_credential_vault_key(),
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );
    return $decrypted === false ? null : $decrypted;
}

function generate_readable_password(int $length = 12): string
{
    $upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    $lower = 'abcdefghijkmnpqrstuvwxyz';
    $digits = '23456789';
    $symbols = '@#$%*!';
    $all = $upper . $lower . $digits . $symbols;
    $chars = [
        $upper[random_int(0, strlen($upper) - 1)],
        $lower[random_int(0, strlen($lower) - 1)],
        $digits[random_int(0, strlen($digits) - 1)],
        $symbols[random_int(0, strlen($symbols) - 1)],
    ];
    $allMax = strlen($all) - 1;
    for ($i = count($chars); $i < $length; $i++) {
        $chars[] = $all[random_int(0, $allMax)];
    }
    for ($i = count($chars) - 1; $i > 0; $i--) {
        $j = random_int(0, $i);
        $tmp = $chars[$i];
        $chars[$i] = $chars[$j];
        $chars[$j] = $tmp;
    }
    return implode('', $chars);
}

function generate_reset_code(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $maxIdx = strlen($alphabet) - 1;
    $code = '';
    for ($i = 0; $i < 6; $i++) {
        $code .= $alphabet[random_int(0, $maxIdx)];
    }
    return $code;
}

function timing_safe_string_equal(string $a, string $b): bool
{
    return hash_equals(hash('sha256', $a, true), hash('sha256', $b, true));
}

const MAX_RECOVERY_ATTEMPTS = 5;
const RECOVERY_LOCKOUT_MS = 15 * 60 * 1000;

function ensure_lockouts_map(array &$state): array
{
    if (!isset($state['recoveryLockouts']) || !is_array($state['recoveryLockouts'])) {
        $state['recoveryLockouts'] = [];
    }
    return $state['recoveryLockouts'];
}

function build_recovery_lockout_keys(?string $uid, ?string $email, ?string $phoneDigits): array
{
    $keys = [];
    if ($uid) {
        $keys[] = "uid:{$uid}";
    }
    if ($email) {
        $keys[] = "email:{$email}";
    }
    if ($phoneDigits) {
        $keys[] = "phone:{$phoneDigits}";
    }
    return $keys;
}

function assert_recovery_not_locked(array $state, array $keys, ?array $user = null): void
{
    $now = (int)round(microtime(true) * 1000);
    $lockouts = is_array($state['recoveryLockouts'] ?? null) ? $state['recoveryLockouts'] : [];
    $activeUntilMs = 0;

    if (!empty($user['recoveryLockedUntil'])) {
        $ts = strtotime((string)$user['recoveryLockedUntil']);
        $ms = $ts !== false ? $ts * 1000 : 0;
        if ($ms > $now) {
            $activeUntilMs = max($activeUntilMs, $ms);
        }
    }

    foreach ($keys as $key) {
        $entry = $lockouts[$key] ?? null;
        if (is_array($entry) && !empty($entry['lockedUntil'])) {
            $ts = strtotime((string)$entry['lockedUntil']);
            $ms = $ts !== false ? $ts * 1000 : 0;
            if ($ms > $now) {
                $activeUntilMs = max($activeUntilMs, $ms);
            }
        }
    }

    if ($activeUntilMs > $now) {
        $mins = max(1, (int)ceil(($activeUntilMs - $now) / 60000));
        $plural = $mins === 1 ? '' : 's';
        send_error(
            429,
            "Too many invalid verification attempts. Password recovery is locked for {$mins} minute{$plural}. Please try again later or ask a Super Admin to reset your password."
        );
    }
}

function record_recovery_failure(array &$state, array $keys, ?int $userIdx = null): array
{
    $now = (int)round(microtime(true) * 1000);
    ensure_lockouts_map($state);
    $maxAttempts = 0;

    if ($userIdx !== null && isset($state['users'][$userIdx])) {
        $u = $state['users'][$userIdx];
        $prevLockedTs = !empty($u['recoveryLockedUntil']) ? strtotime((string)$u['recoveryLockedUntil']) : false;
        $prevLockedMs = $prevLockedTs !== false ? $prevLockedTs * 1000 : 0;
        $baseAttempts = ($prevLockedMs > 0 && $prevLockedMs <= $now) ? 0 : (int)($u['recoveryFailedAttempts'] ?? 0);
        $nextAttempts = $baseAttempts + 1;
        $state['users'][$userIdx]['recoveryFailedAttempts'] = $nextAttempts;
        if ($nextAttempts >= MAX_RECOVERY_ATTEMPTS) {
            $state['users'][$userIdx]['recoveryLockedUntil'] = gmdate('Y-m-d\TH:i:s.000\Z', (int)round(($now + RECOVERY_LOCKOUT_MS) / 1000));
        } else {
            unset($state['users'][$userIdx]['recoveryLockedUntil']);
        }
        $maxAttempts = max($maxAttempts, $nextAttempts);
    }

    foreach ($keys as $key) {
        $existing = $state['recoveryLockouts'][$key] ?? null;
        $prevLockedTs = (is_array($existing) && !empty($existing['lockedUntil'])) ? strtotime((string)$existing['lockedUntil']) : false;
        $prevLockedMs = $prevLockedTs !== false ? $prevLockedTs * 1000 : 0;
        $baseAttempts = ($prevLockedMs > 0 && $prevLockedMs <= $now) ? 0 : (int)($existing['failedAttempts'] ?? 0);
        $nextAttempts = $baseAttempts + 1;
        if ($nextAttempts >= MAX_RECOVERY_ATTEMPTS) {
            $state['recoveryLockouts'][$key] = [
                'failedAttempts' => $nextAttempts,
                'lockedUntil' => gmdate('Y-m-d\TH:i:s.000\Z', (int)round(($now + RECOVERY_LOCKOUT_MS) / 1000)),
            ];
        } else {
            $state['recoveryLockouts'][$key] = ['failedAttempts' => $nextAttempts];
        }
        $maxAttempts = max($maxAttempts, $nextAttempts);
    }

    write_db_atomic($state);
    return [
        'locked' => $maxAttempts >= MAX_RECOVERY_ATTEMPTS,
        'remaining' => max(0, MAX_RECOVERY_ATTEMPTS - $maxAttempts),
    ];
}

function clear_recovery_failures(array &$state, array $keys, ?int $userIdx = null): void
{
    ensure_lockouts_map($state);
    foreach ($keys as $key) {
        unset($state['recoveryLockouts'][$key]);
    }
    if ($userIdx !== null && isset($state['users'][$userIdx])) {
        $state['users'][$userIdx]['recoveryFailedAttempts'] = 0;
        unset($state['users'][$userIdx]['recoveryLockedUntil']);
        $uid = (string)($state['users'][$userIdx]['uid'] ?? '');
        $email = (string)($state['users'][$userIdx]['email'] ?? '');
        if ($uid !== '') {
            unset($state['recoveryLockouts']["uid:{$uid}"]);
        }
        if ($email !== '') {
            unset($state['recoveryLockouts']["email:{$email}"]);
        }
    }
}

function parse_recovery_identifier(array $state, string $rawIdentifier): array
{
    $trimmed = trim($rawIdentifier);
    if ($trimmed === '') {
        send_error(400, 'Please enter your registered Email ID or Mobile Number.');
    }

    if (str_contains($trimmed, '@')) {
        $email = normalize_email($trimmed);
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid Email ID.');
        }
        $userIdx = null;
        $user = null;
        foreach ($state['users'] as $idx => $u) {
            if (($u['email'] ?? '') === $email) {
                $userIdx = $idx;
                $user = $u;
                break;
            }
        }
        $profile = $user ? find_profile_by_uid($state, (string)$user['uid']) : null;
        return ['kind' => 'email', 'normalized' => $email, 'userIdx' => $userIdx, 'user' => $user, 'profile' => $profile];
    }

    $digits = extract_phone_digits($trimmed);
    if (strlen($digits) < 7 || strlen($digits) > 15 || !preg_match('/^[+\d\s().-]+$/', $trimmed)) {
        send_error(400, 'Please enter a valid registered Email ID or Mobile Number (7 to 15 digits).');
    }
    $profile = null;
    foreach ($state['profiles'] as $p) {
        if (extract_phone_digits($p['phoneNumber'] ?? '') === $digits) {
            $profile = $p;
            break;
        }
    }
    $userIdx = null;
    $user = null;
    if ($profile) {
        foreach ($state['users'] as $idx => $u) {
            if (($u['uid'] ?? '') === ($profile['uid'] ?? '')) {
                $userIdx = $idx;
                $user = $u;
                break;
            }
        }
    }
    return ['kind' => 'phone', 'normalized' => $digits, 'userIdx' => $userIdx, 'user' => $user, 'profile' => $profile];
}

function sanitize_email_header_value(string $raw): string
{
    return trim((string)preg_replace('/[\r\n\0]+/', '', $raw));
}

function smtp_read_response($fp): array
{
    $lines = '';
    $code = 0;
    while (!feof($fp)) {
        $line = fgets($fp, 2048);
        if ($line === false) {
            break;
        }
        $lines .= $line;
        if (preg_match('/^(\d{3})([\s-])/', $line, $matches)) {
            $code = (int)$matches[1];
            if ($matches[2] === ' ') {
                break;
            }
        } else {
            break;
        }
    }
    return [$code, trim($lines)];
}

function smtp_send_command($fp, string $command, array $expectedCodes): array
{
    fwrite($fp, $command . "\r\n");
    [$code, $msg] = smtp_read_response($fp);
    return [in_array($code, $expectedCodes, true), $code, $msg];
}

function send_smtp_mail(
    string $host,
    int $port,
    string $secure,
    string $user,
    string $pass,
    string $fromEmail,
    string $toEmail,
    string $subject,
    string $headersBlock,
    string $mimeBody
): array {
    $cleanHost = preg_replace('/[^a-zA-Z0-9.\-]/', '', $host) ?: '';
    if ($cleanHost === '' || $port <= 0 || $port > 65535) {
        return ['sent' => false, 'error' => 'Invalid SMTP host or port.'];
    }

    $protocol = ($secure === 'ssl' || $port === 465) ? 'ssl' : 'tcp';
    $remote = "{$protocol}://{$cleanHost}:{$port}";
    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'allow_self_signed' => false,
        ],
    ]);

    $errno = 0;
    $errstr = '';
    $fp = @stream_socket_client($remote, $errno, $errstr, 12, STREAM_CLIENT_CONNECT, $context);
    if (!$fp) {
        return ['sent' => false, 'error' => "SMTP connection failed ({$errno}): {$errstr}"];
    }

    stream_set_timeout($fp, 12);

    try {
        [$greetCode, $greetMsg] = smtp_read_response($fp);
        if ($greetCode !== 220) {
            return ['sent' => false, 'error' => "SMTP greeting failed: {$greetMsg}"];
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.\-]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost')) ?: 'localhost';
        [$ok, , $msg] = smtp_send_command($fp, "EHLO {$ehloHost}", [250]);
        if (!$ok) {
            return ['sent' => false, 'error' => "SMTP EHLO failed: {$msg}"];
        }

        if ($protocol === 'tcp' && ($secure === 'tls' || $secure === 'starttls' || $port === 587)) {
            [$okTls, , $tlsMsg] = smtp_send_command($fp, 'STARTTLS', [220]);
            if (!$okTls) {
                return ['sent' => false, 'error' => "SMTP STARTTLS failed: {$tlsMsg}"];
            }
            $cryptoMethod = defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')
                ? (STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)
                : STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
            if (!@stream_socket_enable_crypto($fp, true, $cryptoMethod)) {
                return ['sent' => false, 'error' => 'Failed to negotiate TLS encryption with SMTP server.'];
            }
            [$okEhlo2, , $msg2] = smtp_send_command($fp, "EHLO {$ehloHost}", [250]);
            if (!$okEhlo2) {
                return ['sent' => false, 'error' => "SMTP post-TLS EHLO failed: {$msg2}"];
            }
        }

        [$okAuth, , $authMsg] = smtp_send_command($fp, 'AUTH LOGIN', [334]);
        if (!$okAuth) {
            return ['sent' => false, 'error' => "SMTP AUTH LOGIN failed: {$authMsg}"];
        }
        [$okUser, , $userMsg] = smtp_send_command($fp, base64_encode($user), [334]);
        if (!$okUser) {
            return ['sent' => false, 'error' => "SMTP username rejected: {$userMsg}"];
        }
        [$okPass, , $passMsg] = smtp_send_command($fp, base64_encode($pass), [235]);
        if (!$okPass) {
            return ['sent' => false, 'error' => "SMTP authentication failed: {$passMsg}"];
        }

        [$okFrom, , $fromMsg] = smtp_send_command($fp, "MAIL FROM:<{$fromEmail}>", [250]);
        if (!$okFrom) {
            return ['sent' => false, 'error' => "SMTP MAIL FROM rejected: {$fromMsg}"];
        }
        [$okTo, , $toMsg] = smtp_send_command($fp, "RCPT TO:<{$toEmail}>", [250, 251]);
        if (!$okTo) {
            return ['sent' => false, 'error' => "SMTP RCPT TO rejected: {$toMsg}"];
        }
        [$okData, , $dataMsg] = smtp_send_command($fp, 'DATA', [354]);
        if (!$okData) {
            return ['sent' => false, 'error' => "SMTP DATA rejected: {$dataMsg}"];
        }

        $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
        $rawMessage = "To: <{$toEmail}>\r\n"
            . "Subject: {$encodedSubject}\r\n"
            . $headersBlock . "\r\n\r\n"
            . $mimeBody;
        $normalized = str_replace(["\r\n", "\r"], "\n", $rawMessage);
        $crlfMessage = str_replace("\n", "\r\n", $normalized);
        $stuffed = (string)preg_replace('/^\./m', '..', $crlfMessage);

        fwrite($fp, $stuffed . "\r\n.\r\n");
        [$sendCode, $sendMsg] = smtp_read_response($fp);
        @fwrite($fp, "QUIT\r\n");

        if ($sendCode !== 250) {
            return ['sent' => false, 'error' => "SMTP message send failed: {$sendMsg}"];
        }
        return ['sent' => true];
    } finally {
        @fclose($fp);
    }
}

function send_password_reset_code_email(string $toEmail, string $fullName, string $resetCode, string $roleLabel): array
{
    $cleanTo = sanitize_email_header_value($toEmail);
    if (!filter_var($cleanTo, FILTER_VALIDATE_EMAIL)) {
        return ['sent' => false, 'smtpConfigured' => false, 'error' => 'Invalid recipient email address.'];
    }

    $smtpHost = trim((string)cfg('SMTP_HOST', ''));
    $smtpUser = trim((string)cfg('SMTP_USER', ''));
    $smtpPass = (string)cfg('SMTP_PASS', '');
    $smtpPort = (int)cfg('SMTP_PORT', 465);
    if ($smtpPort <= 0) {
        $smtpPort = 465;
    }
    $smtpSecure = strtolower(trim((string)cfg('SMTP_SECURE', $smtpPort === 465 ? 'ssl' : 'tls')));

    $rawHost = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? '')));
    $cleanDomain = preg_replace('/:\d+$/', '', $rawHost);
    $cleanDomain = preg_replace('/[^a-z0-9.\-]/', '', (string)$cleanDomain);
    $defaultFrom = ($cleanDomain && str_contains($cleanDomain, '.'))
        ? "no-reply@{$cleanDomain}"
        : 'no-reply@datacraft.academy';

    $configuredFrom = sanitize_email_header_value((string)cfg('SMTP_FROM', ''));
    $fromEmail = filter_var($configuredFrom, FILTER_VALIDATE_EMAIL)
        ? $configuredFrom
        : (filter_var($smtpUser, FILTER_VALIDATE_EMAIL) ? $smtpUser : $defaultFrom);

    $cleanName = sanitize_email_header_value($fullName !== '' ? $fullName : 'Portal Administrator');
    $safeNameHtml = htmlspecialchars($cleanName, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $safeRoleHtml = htmlspecialchars($roleLabel, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $safeEmailHtml = htmlspecialchars($cleanTo, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $safeCodeHtml = htmlspecialchars($resetCode, ENT_QUOTES | ENT_HTML5, 'UTF-8');

    $subject = 'Data Analyst Portal - Password Reset Verification Code';

    $textBody = implode("\r\n", [
        "Hello {$cleanName},",
        '',
        "A password reset was requested for your {$roleLabel} account ({$cleanTo}).",
        '',
        "Your 6-character verification code is: {$resetCode}",
        '',
        'This code expires in 30 minutes.',
        'Open the portal "Forgot password?" -> "2. Enter Reset Code" screen and enter this code along with your new password.',
        '',
        'If you did not request this reset, you can safely ignore this email.',
    ]);

    $htmlBody = '<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a; line-height: 1.6;">'
        . '<h2 style="color: #1649c8; margin-bottom: 8px;">Password Reset Verification Code</h2>'
        . "<p>Hello {$safeNameHtml},</p>"
        . "<p>A password reset was requested for your <strong>{$safeRoleHtml}</strong> account ({$safeEmailHtml}).</p>"
        . '<div style="margin: 20px 0; padding: 16px 20px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; text-align: center;">'
        . '<div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #1e40af; font-weight: bold;">Verification Code</div>'
        . "<div style=\"font-size: 28px; font-family: monospace; font-weight: bold; letter-spacing: 6px; color: #0f172a; margin-top: 6px;\">{$safeCodeHtml}</div>"
        . '</div>'
        . '<p style="font-size: 13px; color: #475569;">This code expires in <strong>30 minutes</strong>. Enter it under <strong>Forgot password? &rarr; 2. Enter Reset Code</strong> to set your new password.</p>'
        . '<p style="font-size: 12px; color: #64748b;">If you did not request this reset, please ignore this email.</p>'
        . '</div>';

    $boundary = '=_PortalReset_' . bin2hex(random_bytes(8));
    $headersBlock = implode("\r\n", [
        "From: Data Analyst Portal <{$fromEmail}>",
        "Reply-To: {$fromEmail}",
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
    ]);

    $mimeBody = "--{$boundary}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($textBody)) . "\r\n"
        . "--{$boundary}\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($htmlBody)) . "\r\n"
        . "--{$boundary}--\r\n";

    $smtpConfigured = ($smtpHost !== '' && $smtpUser !== '' && $smtpPass !== '');
    if ($smtpConfigured) {
        $smtpRes = send_smtp_mail(
            $smtpHost,
            $smtpPort,
            $smtpSecure,
            $smtpUser,
            $smtpPass,
            $fromEmail,
            $cleanTo,
            $subject,
            $headersBlock,
            $mimeBody
        );
        $smtpRes['smtpConfigured'] = true;
        return $smtpRes;
    }

    if (function_exists('mail')) {
        $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
        $sent = @mail($cleanTo, $encodedSubject, $mimeBody, $headersBlock, "-f{$fromEmail}");
        if (!$sent) {
            $sent = @mail($cleanTo, $encodedSubject, $mimeBody, $headersBlock);
        }
        return [
            'sent' => (bool)$sent,
            'smtpConfigured' => false,
            'error' => $sent ? '' : 'PHP mail() could not deliver the verification email.',
        ];
    }

    return [
        'sent' => false,
        'smtpConfigured' => false,
        'error' => 'Mail transport unavailable on this PHP server.',
    ];
}

// --- Rich Text Sanitizer (mirrors src/lib/richTextSanitizer.ts) ---

function sanitize_link_href(string $rawHref): string
{
    $decoded = html_entity_decode($rawHref, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $decoded = trim((string)preg_replace('/[\x00-\x1F\x7F\s]+/', ' ', $decoded));
    if ($decoded === '') {
        return '';
    }
    $parts = parse_url($decoded);
    if (!is_array($parts) || empty($parts['scheme'])) {
        return '';
    }
    $scheme = strtolower($parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') {
        return '';
    }
    return substr($decoded, 0, 600);
}

function sanitize_rich_text_html(mixed $rawHtml, int $maxCleanLength = 30000): array
{
    if (!is_string($rawHtml)) {
        return ['html' => '', 'plainText' => ''];
    }
    $working = mb_substr($rawHtml, 0, max($maxCleanLength * 2, 60000), 'UTF-8');
    $working = (string)preg_replace('/<!--[\s\S]*?-->/', '', $working);

    $dangerous = ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template'];
    foreach ($dangerous as $tag) {
        $working = (string)preg_replace('/<\s*' . $tag . '\b[^>]*>[\s\S]*?<\/\s*' . $tag . '\s*>/i', '', $working);
        $working = (string)preg_replace('/<\s*\/?\s*' . $tag . '\b[^>]*>/i', '', $working);
    }

    $allowed = array_flip([
        'p', 'br', 'div', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
        'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a',
    ]);

    $clean = preg_replace_callback('/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/', function ($m) use ($allowed) {
        $isClosing = $m[1] === '/';
        $tagName = strtolower($m[2]);
        $attrText = $m[3] ?? '';
        if (!isset($allowed[$tagName])) {
            return '';
        }
        if ($tagName === 'br') {
            return $isClosing ? '' : '<br />';
        }
        if ($isClosing) {
            return "</{$tagName}>";
        }
        if ($tagName === 'a') {
            $safeHref = '';
            if (preg_match_all('/([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+))/', $attrText, $attrMatches, PREG_SET_ORDER)) {
                foreach ($attrMatches as $am) {
                    if (strtolower($am[1]) === 'href') {
                        $val = ($am[2] ?? '') !== '' ? $am[2] : (($am[3] ?? '') !== '' ? $am[3] : ($am[4] ?? ''));
                        $safeHref = sanitize_link_href($val);
                        break;
                    }
                }
            }
            if ($safeHref !== '') {
                $escaped = htmlspecialchars($safeHref, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                return "<a href=\"{$escaped}\" target=\"_blank\" rel=\"noopener noreferrer\">";
            }
            return '<a>';
        }
        return "<{$tagName}>";
    }, $working);

    $cleanHtml = mb_substr(trim((string)$clean), 0, $maxCleanLength, 'UTF-8');
    $withBreaks = (string)preg_replace('/<\s*br\s*\/?>/i', "\n", $cleanHtml);
    $withBreaks = (string)preg_replace('/<\/\s*(p|div|h[1-4]|li|blockquote|pre)\s*>/i', "\n", $withBreaks);
    $plain = strip_tags($withBreaks);
    $plain = html_entity_decode($plain, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $plain = str_replace("\xC2\xA0", ' ', $plain);
    $plain = (string)preg_replace("/[ \t]+\n/", "\n", $plain);
    $plain = (string)preg_replace("/\n{3,}/", "\n\n", $plain);
    $plain = trim($plain);

    if ($plain === '') {
        return ['html' => '', 'plainText' => ''];
    }
    return ['html' => $cleanHtml, 'plainText' => $plain];
}

// --- Database State & Seeding ---

function empty_db_state(): array
{
    return [
        'users' => [],
        'profiles' => [],
        'programs' => [],
        'modules' => [],
        'lessons' => [],
        'resources' => [],
        'lessonProgress' => [],
        'lessonNotes' => [],
        'assignments' => [],
        'assignmentFiles' => [],
        'assignmentSubmissions' => [],
        'evaluations' => [],
        'projects' => [],
        'projectSubmissions' => [],
        'quizzes' => [],
        'quizQuestions' => [],
        'quizAttempts' => [],
        'announcements' => [],
        'certificates' => [],
        'leaderboard' => [],
        'passwordResetRequests' => [],
        'recoveryLockouts' => [],
        'meta' => [
            'version' => CURRENT_SEED_VERSION,
            'curriculumSeeded' => false,
        ],
    ];
}

function upsert_by_id(array &$target, array $incoming): void
{
    $indexMap = [];
    foreach ($target as $idx => $item) {
        if (isset($item['id'])) {
            $indexMap[$item['id']] = $idx;
        }
    }
    foreach ($incoming as $item) {
        $id = $item['id'] ?? null;
        if ($id !== null && isset($indexMap[$id])) {
            $existingIdx = $indexMap[$id];
            $existing = $target[$existingIdx];
            $merged = array_merge($existing, $item);
            if (isset($existing['createdAt'])) {
                $merged['createdAt'] = $existing['createdAt'];
            }
            $target[$existingIdx] = $merged;
        } else {
            $target[] = $item;
            if ($id !== null) {
                $indexMap[$id] = count($target) - 1;
            }
        }
    }
    $target = array_values($target);
}

function apply_seed_curriculum(array &$state): array
{
    $seedFile = __DIR__ . '/seed-curriculum.json';
    if (!file_exists($seedFile)) {
        return ['programs' => [], 'modules' => [], 'lessons' => [], 'assignments' => [], 'projects' => [], 'quizzes' => []];
    }
    $bundle = json_decode((string)file_get_contents($seedFile), true);
    if (!is_array($bundle)) {
        return ['programs' => [], 'modules' => [], 'lessons' => [], 'assignments' => [], 'projects' => [], 'quizzes' => []];
    }

    $collections = [
        'programs', 'modules', 'lessons', 'resources', 'assignments',
        'assignmentFiles', 'projects', 'quizzes', 'quizQuestions', 'announcements',
    ];
    foreach ($collections as $key) {
        if (!empty($bundle[$key]) && is_array($bundle[$key])) {
            upsert_by_id($state[$key], $bundle[$key]);
        }
    }

    $state['meta']['version'] = CURRENT_SEED_VERSION;
    $state['meta']['curriculumSeeded'] = true;
    $state['meta']['seededAt'] = now_iso();
    return $bundle;
}

function write_db_atomic(array $state): void
{
    global $DATA_DIR, $DB_FILE;
    if (!is_dir($DATA_DIR)) {
        @mkdir($DATA_DIR, 0755, true);
    }
    $tmp = $DB_FILE . '.' . getmypid() . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $encoded = json_encode($state, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($encoded === false) {
        throw new RuntimeException('Failed to encode database state.');
    }
    file_put_contents($tmp, $encoded, LOCK_EX);
    rename($tmp, $DB_FILE);
}

function with_db(callable $callback, bool $write = false): mixed
{
    global $DATA_DIR, $DB_FILE, $LOCK_FILE;
    if (!is_dir($DATA_DIR)) {
        @mkdir($DATA_DIR, 0755, true);
    }
    $lockFp = fopen($LOCK_FILE, 'c+');
    if ($lockFp === false) {
        send_error(500, 'Unable to open database lock.');
    }
    flock($lockFp, $write ? LOCK_EX : LOCK_SH);
    try {
        $state = empty_db_state();
        $needsSeed = false;
        if (file_exists($DB_FILE)) {
            $raw = file_get_contents($DB_FILE);
            $parsed = is_string($raw) ? json_decode($raw, true) : null;
            if (is_array($parsed)) {
                $state = array_merge($state, $parsed);
                if (!isset($state['meta']) || !is_array($state['meta'])) {
                    $state['meta'] = ['version' => 1, 'curriculumSeeded' => false];
                }
            }
        }
        if (
            empty($state['meta']['curriculumSeeded']) ||
            (int)($state['meta']['version'] ?? 1) < CURRENT_SEED_VERSION ||
            empty($state['programs']) ||
            empty($state['modules'])
        ) {
            apply_seed_curriculum($state);
            $needsSeed = true;
        }

        $purgedDemo = purge_demo_accounts_if_needed($state);
        $promotedLegacy = promote_legacy_admin_if_needed($state);

        $changed = false;
        $result = $callback($state, $changed);

        if ($write || $needsSeed || $purgedDemo || $promotedLegacy || $changed) {
            write_db_atomic($state);
        }
        return $result;
    } finally {
        flock($lockFp, LOCK_UN);
        fclose($lockFp);
    }
}

// --- Leaderboard & Demo Helpers ---

function compute_leaderboard_score(array $entry): int
{
    return (int)round(((float)($entry['completedLessons'] ?? 0)) * 10 + (float)($entry['totalAssignmentMarks'] ?? 0));
}

function recalculate_leaderboard_entry(array &$state, string $studentUid): void
{
    $profile = null;
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') === $studentUid) {
            $profile = $p;
            break;
        }
    }
    if (!$profile || ($profile['role'] ?? '') !== 'student') {
        return;
    }

    $publishedLessonIds = [];
    foreach ($state['lessons'] as $l) {
        if (!empty($l['isPublished'])) {
            $publishedLessonIds[$l['id']] = true;
        }
    }

    $completedCount = 0;
    foreach ($state['lessonProgress'] as $lp) {
        if (
            ($lp['studentUid'] ?? '') === $studentUid &&
            !empty($lp['completed']) &&
            isset($publishedLessonIds[$lp['lessonId'] ?? ''])
        ) {
            $completedCount++;
        }
    }
    $completedLessons = min(1000, $completedCount);

    $asgnEvals = array_values(array_filter($state['evaluations'], function ($e) use ($studentUid) {
        return ($e['studentUid'] ?? '') === $studentUid && ($e['targetType'] ?? '') === 'assignment';
    }));
    $evaluatedAssignments = min(500, count($asgnEvals));

    $marksSum = 0.0;
    $pctSum = 0.0;
    foreach ($asgnEvals as $e) {
        $m = (float)($e['marks'] ?? 0);
        $max = (float)($e['maxMarks'] ?? 0);
        $marksSum += $m;
        $pctSum += $max > 0 ? ($m / $max) * 100.0 : 0.0;
    }
    $totalAssignmentMarks = min(100000, (int)round($marksSum));
    $avgAssignmentScore = count($asgnEvals) > 0
        ? min(100, max(0, (int)round($pctSum / count($asgnEvals))))
        : 0;

    $entry = [
        'id' => $studentUid,
        'studentUid' => $studentUid,
        'displayName' => normalize_bounded_string($profile['fullName'] ?? '', 2, 120, 'Intern Candidate'),
        'completedLessons' => $completedLessons,
        'evaluatedAssignments' => $evaluatedAssignments,
        'totalAssignmentMarks' => $totalAssignmentMarks,
        'avgAssignmentScore' => $avgAssignmentScore,
        'isActive' => in_array($profile['internshipStatus'] ?? 'Active', ['Active', 'Completed'], true),
        'updatedAt' => now_iso(),
    ];

    $foundIdx = -1;
    foreach ($state['leaderboard'] as $idx => $l) {
        if (($l['studentUid'] ?? '') === $studentUid) {
            $foundIdx = $idx;
            break;
        }
    }
    if ($foundIdx >= 0) {
        $state['leaderboard'][$foundIdx] = $entry;
    } else {
        $state['leaderboard'][] = $entry;
    }
}

function purge_demo_accounts_if_needed(array &$state): bool
{
    $demoUids = [
        'demo_student_01' => true,
        'demo_admin_01' => true,
        'demo_super_admin_01' => true,
    ];
    foreach ($state['users'] as $u) {
        if (!empty($u['isDemo']) && !empty($u['uid'])) {
            $demoUids[(string)$u['uid']] = true;
        }
    }

    $beforeUsers = count($state['users']);
    $beforeProfiles = count($state['profiles']);
    $beforeLeaderboard = count($state['leaderboard']);

    $state['users'] = array_values(array_filter($state['users'], fn($u) => !isset($demoUids[(string)($u['uid'] ?? '')])));
    $state['profiles'] = array_values(array_filter($state['profiles'], fn($p) => !isset($demoUids[(string)($p['uid'] ?? '')])));
    $state['lessonProgress'] = array_values(array_filter($state['lessonProgress'], fn($lp) => !isset($demoUids[(string)($lp['studentUid'] ?? '')])));
    $state['lessonNotes'] = array_values(array_filter($state['lessonNotes'], fn($ln) => !isset($demoUids[(string)($ln['studentUid'] ?? '')])));
    $state['assignmentSubmissions'] = array_values(array_filter($state['assignmentSubmissions'], fn($s) => !isset($demoUids[(string)($s['studentUid'] ?? '')])));
    $state['projectSubmissions'] = array_values(array_filter($state['projectSubmissions'], fn($s) => !isset($demoUids[(string)($s['studentUid'] ?? '')])));
    $state['evaluations'] = array_values(array_filter($state['evaluations'], fn($e) => !isset($demoUids[(string)($e['studentUid'] ?? '')])));
    $state['quizAttempts'] = array_values(array_filter($state['quizAttempts'], fn($qa) => !isset($demoUids[(string)($qa['studentUid'] ?? '')])));
    $state['certificates'] = array_values(array_filter($state['certificates'], fn($c) => !isset($demoUids[(string)($c['studentUid'] ?? '')])));
    $state['leaderboard'] = array_values(array_filter($state['leaderboard'], fn($l) => !isset($demoUids[(string)($l['studentUid'] ?? '')])));
    $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
    $state['passwordResetRequests'] = array_values(array_filter($requests, fn($r) => !isset($demoUids[(string)($r['uid'] ?? '')])));

    return count($state['users']) !== $beforeUsers ||
        count($state['profiles']) !== $beforeProfiles ||
        count($state['leaderboard']) !== $beforeLeaderboard;
}

function is_staff_role(?string $role): bool
{
    return $role === 'admin' || $role === 'super_admin';
}

function promote_legacy_admin_if_needed(array &$state): bool
{
    foreach ($state['users'] as $u) {
        if (($u['role'] ?? '') === 'super_admin') {
            return false;
        }
    }
    foreach ($state['users'] as $i => $u) {
        $uid = (string)($u['uid'] ?? '');
        if (($u['role'] ?? '') === 'admin' && !str_starts_with($uid, 'faculty_')) {
            $state['users'][$i]['role'] = 'super_admin';
            foreach ($state['profiles'] as $j => $p) {
                if (($p['uid'] ?? '') === $uid) {
                    $state['profiles'][$j]['role'] = 'super_admin';
                    if (empty($p['degree']) || $p['degree'] === 'Program Director') {
                        $state['profiles'][$j]['degree'] = 'Super Administrator';
                    }
                    $state['profiles'][$j]['updatedAt'] = now_iso();
                    break;
                }
            }
            return true;
        }
    }
    return false;
}

function prefer_v2_records(array $items, callable $isV2, callable $isDeprecatedV1): array
{
    $hasV2 = false;
    foreach ($items as $item) {
        if ($isV2((string)($item['id'] ?? ''))) {
            $hasV2 = true;
            break;
        }
    }
    if (!$hasV2) {
        return array_values($items);
    }
    return array_values(array_filter($items, fn($item) => !$isDeprecatedV1((string)($item['id'] ?? ''))));
}

function build_bootstrap_data(array $state, string $uid, bool $isAdmin): array
{
    $programs = prefer_v2_records(
        $isAdmin ? $state['programs'] : array_values(array_filter($state['programs'], fn($p) => !empty($p['isActive']))),
        fn($id) => $id === 'prog_data_analyst_v2',
        fn($id) => $id === 'prog_data_analyst_2026'
    );

    $modules = prefer_v2_records(
        $isAdmin ? $state['modules'] : array_values(array_filter($state['modules'], fn($m) => !empty($m['isPublished']))),
        fn($id) => str_starts_with($id, 'mod_m'),
        fn($id) => str_starts_with($id, 'mod_week_')
    );
    usort($modules, fn($a, $b) => ((int)($a['orderIndex'] ?? 0) <=> (int)($b['orderIndex'] ?? 0)) ?: ((int)($a['weekNumber'] ?? 0) <=> (int)($b['weekNumber'] ?? 0)));

    $lessons = prefer_v2_records(
        $isAdmin ? $state['lessons'] : array_values(array_filter($state['lessons'], fn($l) => !empty($l['isPublished']))),
        fn($id) => str_starts_with($id, 'les_m'),
        fn($id) => str_starts_with($id, 'les_w')
    );
    usort($lessons, fn($a, $b) => ((int)($a['weekNumber'] ?? 0) <=> (int)($b['weekNumber'] ?? 0)) ?: ((int)($a['orderIndex'] ?? 0) <=> (int)($b['orderIndex'] ?? 0)));

    $resources = prefer_v2_records(
        $isAdmin ? $state['resources'] : array_values(array_filter($state['resources'], fn($r) => !empty($r['isPublished']))),
        fn($id) => str_starts_with($id, 'res_m'),
        fn($id) => str_starts_with($id, 'res_w')
    );

    $lessonProgress = $isAdmin
        ? array_values($state['lessonProgress'])
        : array_values(array_filter($state['lessonProgress'], fn($lp) => ($lp['studentUid'] ?? '') === $uid));

    $lessonNotes = array_values(array_filter($state['lessonNotes'], fn($ln) => ($ln['studentUid'] ?? '') === $uid));

    $assignments = prefer_v2_records(
        $isAdmin
            ? $state['assignments']
            : array_values(array_filter($state['assignments'], function ($a) use ($uid) {
                return !empty($a['isPublished']) &&
                    (!empty($a['assignedToAll']) || in_array($uid, $a['assignedStudentUids'] ?? [], true));
            })),
        fn($id) => str_starts_with($id, 'asgn_v2_'),
        fn($id) => (bool)preg_match('/^asgn_0\d_/', $id)
    );
    usort($assignments, fn($a, $b) => (int)($a['weekNumber'] ?? 0) <=> (int)($b['weekNumber'] ?? 0));

    $assignmentFiles = prefer_v2_records(
        $isAdmin ? $state['assignmentFiles'] : array_values(array_filter($state['assignmentFiles'], fn($af) => !empty($af['isPublished']))),
        fn($id) => str_starts_with($id, 'asgn_v2_'),
        fn($id) => (bool)preg_match('/^asgn_0\d_/', $id)
    );

    $assignmentSubmissions = $isAdmin
        ? array_values($state['assignmentSubmissions'])
        : array_values(array_filter($state['assignmentSubmissions'], fn($s) => ($s['studentUid'] ?? '') === $uid));

    $evaluations = $isAdmin
        ? array_values($state['evaluations'])
        : array_values(array_filter($state['evaluations'], fn($e) => ($e['studentUid'] ?? '') === $uid));

    $projects = prefer_v2_records(
        $isAdmin ? $state['projects'] : array_values(array_filter($state['projects'], fn($p) => !empty($p['isPublished']))),
        fn($id) => str_starts_with($id, 'proj_v2_'),
        fn($id) => (bool)preg_match('/^proj_0[1-3]_/', $id)
    );
    usort($projects, fn($a, $b) => strcmp((string)($a['id'] ?? ''), (string)($b['id'] ?? '')));

    $projectSubmissions = $isAdmin
        ? array_values($state['projectSubmissions'])
        : array_values(array_filter($state['projectSubmissions'], fn($s) => ($s['studentUid'] ?? '') === $uid));

    $quizzes = prefer_v2_records(
        $isAdmin ? $state['quizzes'] : array_values(array_filter($state['quizzes'], fn($q) => !empty($q['isPublished']))),
        fn($id) => str_starts_with($id, 'quiz_v2_'),
        fn($id) => (bool)preg_match('/^quiz_0[1-3]_/', $id)
    );
    usort($quizzes, fn($a, $b) => (int)($a['weekNumber'] ?? 0) <=> (int)($b['weekNumber'] ?? 0));

    $quizQuestions = prefer_v2_records(
        $isAdmin ? $state['quizQuestions'] : array_values(array_filter($state['quizQuestions'], fn($qq) => !empty($qq['isPublished']))),
        fn($id) => str_starts_with($id, 'qq_v2_'),
        fn($id) => (bool)preg_match('/^q_0[1-3]_/', $id)
    );
    usort($quizQuestions, fn($a, $b) => (int)($a['orderIndex'] ?? 0) <=> (int)($b['orderIndex'] ?? 0));

    $quizAttempts = $isAdmin
        ? array_values($state['quizAttempts'])
        : array_values(array_filter($state['quizAttempts'], fn($qa) => ($qa['studentUid'] ?? '') === $uid));

    $announcements = prefer_v2_records(
        $isAdmin ? $state['announcements'] : array_values(array_filter($state['announcements'], fn($a) => !empty($a['isPublished']))),
        fn($id) => str_starts_with($id, 'ann_v2_'),
        fn($id) => (bool)preg_match('/^ann_0[1-3]_/', $id)
    );

    $certificates = $isAdmin
        ? array_values($state['certificates'])
        : array_values(array_filter($state['certificates'], fn($c) => ($c['studentUid'] ?? '') === $uid));

    $students = [];
    if ($isAdmin) {
        foreach ($state['profiles'] as $p) {
            if (($p['role'] ?? '') === 'student') {
                $cleanStudent = $p;
                unset($cleanStudent['hasRecoveryPin']);
                $students[] = $cleanStudent;
            }
        }
    }

    $staffProfiles = [];
    if ($isAdmin) {
        foreach ($state['profiles'] as $p) {
            if (!is_staff_role($p['role'] ?? '')) continue;
            $pRole = ($p['role'] ?? '') === 'super_admin' ? 'super_admin' : 'admin';
            $staffProfiles[] = [
                'uid' => $p['uid'],
                'fullName' => $p['fullName'] ?? ($pRole === 'super_admin' ? 'Super Administrator' : 'Faculty Member'),
                'email' => $p['email'] ?? '',
                'role' => $pRole,
                'degree' => $p['degree'] ?? ($pRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'),
                'internshipStatus' => $p['internshipStatus'] ?? 'Active',
            ];
        }
        usort($staffProfiles, fn($a, $b) => strcmp((string)$a['fullName'], (string)$b['fullName']));
    }

    $rawLeaderboard = $isAdmin
        ? array_values($state['leaderboard'])
        : array_values(array_filter($state['leaderboard'], fn($e) => ($e['isActive'] ?? true) !== false));
    $leaderboard = array_map(fn($e) => [
        'id' => $e['id'] ?? ($e['studentUid'] ?? ''),
        'studentUid' => $e['studentUid'] ?? '',
        'displayName' => $e['displayName'] ?? 'Intern Candidate',
        'completedLessons' => (int)($e['completedLessons'] ?? 0),
        'evaluatedAssignments' => (int)($e['evaluatedAssignments'] ?? 0),
        'totalAssignmentMarks' => (int)($e['totalAssignmentMarks'] ?? 0),
        'avgAssignmentScore' => (int)($e['avgAssignmentScore'] ?? 0),
        'isActive' => $e['isActive'] ?? true,
        'updatedAt' => $e['updatedAt'] ?? now_iso(),
    ], $rawLeaderboard);

    usort($leaderboard, function ($a, $b) {
        $scoreDiff = compute_leaderboard_score($b) <=> compute_leaderboard_score($a);
        if ($scoreDiff !== 0) return $scoreDiff;
        $avgDiff = (int)($b['avgAssignmentScore'] ?? 0) <=> (int)($a['avgAssignmentScore'] ?? 0);
        if ($avgDiff !== 0) return $avgDiff;
        $lesDiff = (int)($b['completedLessons'] ?? 0) <=> (int)($a['completedLessons'] ?? 0);
        if ($lesDiff !== 0) return $lesDiff;
        return strcmp((string)($a['displayName'] ?? ''), (string)($b['displayName'] ?? ''));
    });

    return [
        'programs' => $programs,
        'modules' => $modules,
        'lessons' => $lessons,
        'resources' => $resources,
        'lessonProgress' => $lessonProgress,
        'lessonNotes' => $lessonNotes,
        'assignments' => $assignments,
        'assignmentFiles' => $assignmentFiles,
        'assignmentSubmissions' => $assignmentSubmissions,
        'evaluations' => $evaluations,
        'projects' => $projects,
        'projectSubmissions' => $projectSubmissions,
        'quizzes' => $quizzes,
        'quizQuestions' => $quizQuestions,
        'quizAttempts' => $quizAttempts,
        'announcements' => $announcements,
        'certificates' => $certificates,
        'students' => $students,
        'staffProfiles' => $staffProfiles,
        'leaderboard' => $leaderboard,
    ];
}

function require_auth_user(array &$state, bool &$changed): array
{
    $token = get_bearer_token();
    if (!$token) {
        send_error(401, 'Unauthorized: Missing authentication token');
    }
    $parsed = verify_session_token_payload($token);
    if (!$parsed) {
        send_error(401, 'Unauthorized: Invalid or expired session');
    }
    $user = null;
    foreach ($state['users'] as $u) {
        if (($u['uid'] ?? '') === $parsed['uid']) {
            $user = $u;
            break;
        }
    }
    if (!$user || ($user['role'] ?? '') !== $parsed['role']) {
        send_error(401, 'Unauthorized: Invalid or expired session');
    }
    $prof = find_profile_by_uid($state, (string)$user['uid']);
    if (!$prof) {
        send_error(401, 'Unauthorized: Invalid or expired session');
    }
    $status = (string)($prof['internshipStatus'] ?? '');
    if ($status === 'Pending') {
        send_error(401, 'Unauthorized: Account awaiting Super Admin approval');
    }
    if ($status === 'Suspended') {
        send_error(401, 'Unauthorized: Account suspended');
    }
    return $parsed;
}

function require_admin_user(array $authUser): void
{
    if (!is_staff_role($authUser['role'] ?? '')) {
        send_error(403, 'Forbidden: Faculty or Administrator privileges required');
    }
}

function require_super_admin_user(array $authUser): void
{
    if (($authUser['role'] ?? '') !== 'super_admin') {
        send_error(403, 'Forbidden: Super Admin privileges required');
    }
}

function find_profile_by_uid(array $state, string $uid): ?array
{
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') === $uid) {
            return $p;
        }
    }
    return null;
}

function resolve_staff_member(array $state, mixed $facultyUid): ?array
{
    if (!is_string($facultyUid)) {
        return null;
    }
    $clean = trim($facultyUid);
    if ($clean === '') {
        return null;
    }
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') === $clean && is_staff_role($p['role'] ?? '')) {
            return ['uid' => (string)$p['uid'], 'fullName' => (string)($p['fullName'] ?? 'Faculty Member')];
        }
    }
    send_error(400, 'Selected faculty member was not found.');
}

// --- Route Matching ---

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/';

// Handle subdirectory installs gracefully if script isn't at domain root
$scriptDir = dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'));
if ($scriptDir !== '/' && $scriptDir !== '\\' && $scriptDir !== '.' && str_starts_with($uriPath, $scriptDir)) {
    $uriPath = substr($uriPath, strlen($scriptDir));
}
if ($uriPath === '') {
    $uriPath = '/';
}

// --- Public Routes ---

if ($method === 'GET' && ($uriPath === '/api/health' || $uriPath === '/healthz')) {
    send_json(200, ['status' => 'ok', 'storage' => 'php-file', 'uptime' => 0]);
}

if ($method === 'GET' && preg_match('#^/api/datasets/([^/]+)$#', $uriPath, $m)) {
    $slug = urldecode($m[1]);
    $dsFile = __DIR__ . '/sample-datasets.json';
    $datasets = file_exists($dsFile) ? json_decode((string)file_get_contents($dsFile), true) : [];
    if (!is_array($datasets) || !isset($datasets[$slug])) {
        send_error(404, 'Dataset not found');
    }
    $ds = $datasets[$slug];
    header('Content-Type: ' . ($ds['contentType'] ?? 'text/plain; charset=utf-8'));
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', (string)($ds['fileName'] ?? 'dataset.csv')) . '"');
    echo (string)($ds['content'] ?? '');
    exit;
}

if ($method === 'GET' && preg_match('#^/api/certificates/verify/([^/]+)$#', $uriPath, $m)) {
    $certId = trim(urldecode($m[1]));
    if ($certId === '' || !preg_match('/^[a-zA-Z0-9_\-]+$/', $certId)) {
        send_json(404, ['certificate' => null]);
    }
    $cert = with_db(function (array $state) use ($certId) {
        foreach ($state['certificates'] as $c) {
            if (($c['certificateId'] ?? '') === $certId || ($c['id'] ?? '') === $certId) {
                return $c;
            }
        }
        return null;
    }, false);
    if (!$cert) {
        send_json(404, ['certificate' => null]);
    }
    send_json(200, ['certificate' => $cert]);
}

// --- Auth Routes ---

if ($method === 'GET' && $uriPath === '/api/auth/status') {
    $status = with_db(function (array &$state, bool &$changed) {
        if (promote_legacy_admin_if_needed($state)) {
            $changed = true;
        }
        $superAdminCount = 0;
        $hasStaff = false;
        foreach ($state['users'] as $u) {
            $role = (string)($u['role'] ?? '');
            if ($role === 'super_admin') {
                $superAdminCount++;
            }
            if (is_staff_role($role)) {
                $hasStaff = true;
            }
        }
        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        return [
            'adminClaimed' => $superAdminCount > 0 || $hasStaff,
            'envAdminConfigured' => strlen($envPass) >= 6,
            'superAdminCount' => $superAdminCount,
        ];
    }, false);
    send_json(200, $status);
}

if ($method === 'POST' && $uriPath === '/api/auth/register') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $rawRole = (string)($body['role'] ?? 'student');
        $targetRole = $rawRole === 'super_admin'
            ? 'super_admin'
            : ($rawRole === 'admin' ? 'admin' : 'student');

        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid email address.');
        }

        $minPasswordLen = $targetRole === 'student' ? 6 : 8;
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < $minPasswordLen) {
            send_error(400, "Password must be at least {$minPasswordLen} characters long.");
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'An account with this email already exists. Please sign in instead.');
            }
        }

        $phoneNumber = normalize_phone_number_input($body['phoneNumber'] ?? null, true);
        assert_unique_phone_number($state, $phoneNumber);
        $recoveryPinHash = normalize_optional_recovery_pin_hash($body['recoveryPin'] ?? null);

        $activeSuperAdmins = [];
        foreach ($state['users'] as $u) {
            if (($u['role'] ?? '') !== 'super_admin') {
                continue;
            }
            $prof = find_profile_by_uid($state, (string)($u['uid'] ?? ''));
            if (!$prof || ($prof['internshipStatus'] ?? '') === 'Active') {
                $activeSuperAdmins[] = $u;
            }
        }
        $hasActiveSuperAdmin = count($activeSuperAdmins) > 0;

        $authorizedByExistingSuperAdmin = false;
        if ($targetRole === 'super_admin' && $hasActiveSuperAdmin) {
            $passcode = is_string($body['superAdminAuthPasscode'] ?? null)
                ? $body['superAdminAuthPasscode']
                : '';
            if (trim($passcode) !== '') {
                $envPasscode = trim((string)cfg('ADMIN_PASSCODE', ''));
                $matchesEnv = strlen($envPasscode) >= 6 && timing_safe_string_equal($passcode, $envPasscode);
                $matchesActiveAdmin = false;
                foreach ($activeSuperAdmins as $sa) {
                    if (password_verify($passcode, (string)($sa['passwordHash'] ?? ''))) {
                        $matchesActiveAdmin = true;
                        break;
                    }
                }
                if (!$matchesEnv && !$matchesActiveAdmin) {
                    send_error(
                        403,
                        'Invalid Super Admin Authorization Passcode. Enter an active Super Admin password or leave it blank to request manual approval.'
                    );
                }
                $authorizedByExistingSuperAdmin = true;
            }
        }

        $autoActivateAccount = $targetRole === 'super_admin' && (!$hasActiveSuperAdmin || $authorizedByExistingSuperAdmin);

        $cleanUsername = '';
        if (is_string($body['username'] ?? null) && trim($body['username']) !== '') {
            $cleanUsername = substr((string)preg_replace('/[^a-zA-Z0-9._\-]/', '', trim($body['username'])), 0, 40);
        }

        $uid = make_safe_id(
            $targetRole === 'super_admin'
                ? 'superadmin'
                : ($targetRole === 'admin' ? 'faculty' : 'stu')
        );
        $now = now_iso();
        $rawYear = is_numeric($body['graduationYear'] ?? null) ? (int)round((float)$body['graduationYear']) : 2026;
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : 2026;

        $internshipStatus = $autoActivateAccount ? 'Active' : 'Pending';
        $defaultTitle = $targetRole === 'super_admin'
            ? 'Super Administrator'
            : ($targetRole === 'admin' ? 'Analytics Faculty' : 'B.Tech / B.Sc');
        $defaultName = $targetRole === 'super_admin'
            ? 'Super Administrator'
            : ($targetRole === 'admin' ? 'Analytics Faculty' : 'Intern Candidate');

        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => $targetRole,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'encryptedPassword' => encrypt_credential_password($password),
            'createdAt' => $now,
        ];
        if ($recoveryPinHash !== null) {
            $user['recoveryPinHash'] = $recoveryPinHash;
        }
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => normalize_bounded_string($body['fullName'] ?? '', 2, 120, $defaultName),
            'email' => $email,
            'phoneNumber' => $phoneNumber,
            'collegeName' => normalize_bounded_string(
                $body['collegeName'] ?? '',
                2,
                160,
                $targetRole === 'student' ? 'Partner University' : 'DataCraft Analytics Academy'
            ),
            'degree' => normalize_bounded_string($body['degree'] ?? '', 2, 120, $defaultTitle),
            'graduationYear' => $graduationYear,
            'role' => $targetRole,
            'internshipStatus' => $internshipStatus,
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        if ($cleanUsername !== '') {
            $profile['username'] = $cleanUsername;
        }

        $state['users'][] = $user;
        $state['profiles'][] = $profile;
        if ($targetRole === 'student') {
            recalculate_leaderboard_entry($state, $uid);
        }
        $changed = true;

        if ($autoActivateAccount) {
            return [
                'pendingApproval' => false,
                'token' => sign_session_token($user),
                'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
                'profile' => to_self_profile($user, $profile),
                'message' => $authorizedByExistingSuperAdmin
                    ? 'Super Admin account authorized and activated.'
                    : 'Primary Super Admin account created and activated.',
            ];
        }

        $roleLabel = $targetRole === 'super_admin'
            ? 'Super Admin'
            : ($targetRole === 'admin' ? 'Faculty / Admin' : 'Student');

        return [
            'pendingApproval' => true,
            'message' => "Your {$roleLabel} registration has been submitted! A Super Admin must approve your account before you can sign in.",
            'account' => [
                'uid' => $user['uid'],
                'email' => $user['email'],
                'role' => $user['role'],
                'fullName' => $profile['fullName'],
                'status' => 'Pending',
            ],
        ];
    }, true);
    send_json(201, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/admin-setup') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        promote_legacy_admin_if_needed($state);
        foreach ($state['users'] as $u) {
            if (($u['role'] ?? '') === 'super_admin') {
                send_error(403, 'Super Admin account has already been configured. Please sign in or register for approval.');
            }
        }
        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        if (strlen($envPass) >= 6) {
            send_error(403, 'Administrator access is managed by environment passcode. Use Super Admin Sign In.');
        }

        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please provide a valid administrator email address.');
        }
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < 8) {
            send_error(400, 'Super Admin password must be at least 8 characters long.');
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'An account with this email already exists.');
            }
        }

        $phoneNumber = normalize_phone_number_input($body['phoneNumber'] ?? null, true);
        assert_unique_phone_number($state, $phoneNumber);
        $recoveryPinHash = normalize_optional_recovery_pin_hash($body['recoveryPin'] ?? null);

        $uid = make_safe_id('superadmin');
        $now = now_iso();
        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => 'super_admin',
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'encryptedPassword' => encrypt_credential_password($password),
            'createdAt' => $now,
        ];
        if ($recoveryPinHash !== null) {
            $user['recoveryPinHash'] = $recoveryPinHash;
        }
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => normalize_bounded_string($body['fullName'] ?? '', 2, 120, 'Super Administrator'),
            'email' => $email,
            'phoneNumber' => $phoneNumber,
            'collegeName' => 'DataCraft Analytics Academy',
            'degree' => 'Super Administrator',
            'graduationYear' => 2026,
            'role' => 'super_admin',
            'internshipStatus' => 'Active',
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];

        $state['users'][] = $user;
        $state['profiles'][] = $profile;
        $changed = true;

        return [
            'token' => sign_session_token($user),
            'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
            'profile' => to_self_profile($user, $profile),
        ];
    }, true);
    send_json(201, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/login') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        if (promote_legacy_admin_if_needed($state)) {
            $changed = true;
        }
        $email = normalize_email((string)($body['email'] ?? ''));
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        $rawExpected = $body['expectedRole'] ?? '';
        $expectedRole = in_array($rawExpected, ['admin', 'student', 'super_admin', 'staff'], true)
            ? (string)$rawExpected
            : null;

        if ($email === '' || $password === '') {
            send_error(400, 'Email and password are required.');
        }

        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        $envAdminEmail = cfg('ADMIN_EMAIL', '') !== '' ? normalize_email((string)cfg('ADMIN_EMAIL', '')) : '';

        if (
            in_array($expectedRole, ['admin', 'super_admin', 'staff'], true) &&
            strlen($envPass) >= 6 &&
            timing_safe_string_equal($password, $envPass) &&
            ($envAdminEmail === '' || $email === $envAdminEmail)
        ) {
            $user = null;
            foreach ($state['users'] as $u) {
                if (($u['email'] ?? '') === $email) {
                    $user = $u;
                    break;
                }
            }
            if ($user && !is_staff_role($user['role'] ?? '')) {
                send_error(403, 'This email belongs to a student account.');
            }
            if (!$user) {
                $uid = make_safe_id('superadmin');
                $now = now_iso();
                $user = [
                    'uid' => $uid,
                    'email' => $email,
                    'role' => 'super_admin',
                    'passwordHash' => password_hash($envPass, PASSWORD_DEFAULT),
                    'encryptedPassword' => encrypt_credential_password($envPass),
                    'createdAt' => $now,
                ];
                $profile = [
                    'id' => $uid,
                    'uid' => $uid,
                    'fullName' => 'Super Administrator',
                    'email' => $email,
                    'phoneNumber' => 'Not provided',
                    'collegeName' => 'DataCraft Analytics Academy',
                    'degree' => 'Super Administrator',
                    'graduationYear' => 2026,
                    'role' => 'super_admin',
                    'internshipStatus' => 'Active',
                    'programId' => DEFAULT_PROGRAM_ID,
                    'createdAt' => $now,
                    'updatedAt' => $now,
                ];
                $state['users'][] = $user;
                $state['profiles'][] = $profile;
                $changed = true;
            }
            $profile = find_profile_by_uid($state, $user['uid']);
            if (!$profile) {
                send_error(500, 'Administrator profile missing.');
            }
            if (($profile['internshipStatus'] ?? '') === 'Suspended') {
                send_error(403, 'This account has been suspended. Contact a Super Admin.');
            }
            return [
                'token' => sign_session_token($user),
                'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
                'profile' => to_self_profile($user, $profile),
            ];
        }

        $uIdx = -1;
        foreach ($state['users'] as $idx => $u) {
            if (($u['email'] ?? '') === $email) {
                $uIdx = $idx;
                break;
            }
        }
        $user = $uIdx >= 0 ? $state['users'][$uIdx] : null;
        if (!$user || !password_verify($password, (string)($user['passwordHash'] ?? ''))) {
            send_error(401, 'Invalid email or password.');
        }

        if (empty($user['encryptedPassword'])) {
            $enc = encrypt_credential_password($password);
            if ($enc !== '') {
                $state['users'][$uIdx]['encryptedPassword'] = $enc;
                $changed = true;
            }
        }

        if ($expectedRole !== null) {
            $uRole = (string)($user['role'] ?? '');
            if ($expectedRole === 'student' && $uRole !== 'student') {
                send_error(403, 'This account is a Faculty / Admin account. Please select the matching sign-in role.');
            }
            if ($expectedRole === 'admin' && $uRole !== 'admin') {
                send_error(
                    403,
                    $uRole === 'super_admin'
                        ? 'This account is a Super Admin account. Please select Super Admin Sign In.'
                        : 'This account does not have Faculty / Admin privileges. Please use Student Sign In.'
                );
            }
            if ($expectedRole === 'staff' && !is_staff_role($uRole)) {
                send_error(403, 'This account does not have Faculty or Super Admin privileges. Please use Student Sign In.');
            }
            if ($expectedRole === 'super_admin' && $uRole !== 'super_admin') {
                send_error(403, 'This account does not have Super Admin privileges.');
            }
        }

        $profile = find_profile_by_uid($state, $user['uid']);
        if (!$profile) {
            send_error(404, 'Account profile not found.');
        }
        if (($profile['internshipStatus'] ?? '') === 'Pending') {
            send_error(403, 'Your account is awaiting Super Admin approval. You will be able to sign in once approved.');
        }
        if (($profile['internshipStatus'] ?? '') === 'Suspended') {
            send_error(403, 'This account has been suspended or declined. Please contact a Super Admin.');
        }

        return [
            'token' => sign_session_token($user),
            'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
            'profile' => to_self_profile($user, $profile),
        ];
    }, true);
    send_json(200, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/forgot-password/lookup') {
    $body = read_json_body();
    $result = with_db(function (array $state) use ($body) {
        $parsed = parse_recovery_identifier($state, (string)($body['identifier'] ?? ($body['email'] ?? '')));
        return [
            'ok' => true,
            'identifierType' => $parsed['kind'],
            'message' => 'Account lookup ready. Reset immediately using Inbuilt (Email & Mobile) verification or request a one-time code from the Super Admin Console.',
        ];
    }, false);
    send_json(200, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/forgot-password') {
    $body = read_json_body();
    $Outcome = with_db(function (array &$state, bool &$changed) use ($body) {
        $parsed = parse_recovery_identifier($state, (string)($body['identifier'] ?? ($body['email'] ?? '')));
        $genericMessage = 'If an account matches those details, a one-time reset request has been logged for the Super Admin Console. You can also reset immediately via Inbuilt (Email & Mobile) verification.';

        $user = $parsed['user'];
        if (!$user) {
            return ['response' => ['ok' => true, 'message' => $genericMessage], 'emailTask' => null];
        }

        $profile = $parsed['profile'] ?: find_profile_by_uid($state, (string)$user['uid']);
        if (!isset($state['passwordResetRequests']) || !is_array($state['passwordResetRequests'])) {
            $state['passwordResetRequests'] = [];
        }

        $now = now_iso();
        $cleanNote = normalize_bounded_string($body['note'] ?? '', 0, 300, '');
        $existingIdx = -1;
        foreach ($state['passwordResetRequests'] as $idx => $r) {
            if (($r['uid'] ?? '') === $user['uid'] && ($r['status'] ?? '') !== 'Completed') {
                $existingIdx = $idx;
                break;
            }
        }

        $isSuperAdmin = ($user['role'] ?? '') === 'super_admin';
        $generatedCode = $isSuperAdmin ? generate_reset_code() : null;
        $resetCodeHash = $generatedCode !== null ? password_hash($generatedCode, PASSWORD_DEFAULT) : null;
        $expiresAt = $isSuperAdmin ? gmdate('Y-m-d\TH:i:s.000\Z', time() + 30 * 60) : null;
        $fallbackName = $isSuperAdmin ? 'Super Administrator' : 'Portal User';

        if ($existingIdx >= 0) {
            $state['passwordResetRequests'][$existingIdx]['fullName'] = $profile['fullName'] ?? ($state['passwordResetRequests'][$existingIdx]['fullName'] ?? $fallbackName);
            if ($cleanNote !== '') {
                $state['passwordResetRequests'][$existingIdx]['note'] = $cleanNote;
            }
            $state['passwordResetRequests'][$existingIdx]['requestedAt'] = $now;
            if ($isSuperAdmin && $resetCodeHash !== null) {
                $state['passwordResetRequests'][$existingIdx]['status'] = 'Code Issued';
                $state['passwordResetRequests'][$existingIdx]['resetCodeHash'] = $resetCodeHash;
                unset($state['passwordResetRequests'][$existingIdx]['resetCode']);
                $state['passwordResetRequests'][$existingIdx]['expiresAt'] = $expiresAt;
            }
        } else {
            $newReq = [
                'id' => make_safe_id('pwr'),
                'uid' => $user['uid'],
                'email' => $user['email'],
                'fullName' => $profile['fullName'] ?? $fallbackName,
                'role' => $user['role'],
                'status' => $isSuperAdmin ? 'Code Issued' : 'Requested',
                'requestedAt' => $now,
            ];
            if ($isSuperAdmin && $resetCodeHash !== null) {
                $newReq['resetCodeHash'] = $resetCodeHash;
                $newReq['expiresAt'] = $expiresAt;
            }
            if ($cleanNote !== '') {
                $newReq['note'] = $cleanNote;
            }
            $state['passwordResetRequests'][] = $newReq;
        }

        $changed = true;
        $emailTask = ($isSuperAdmin && $generatedCode !== null)
            ? [
                'toEmail' => (string)$user['email'],
                'fullName' => (string)($profile['fullName'] ?? 'Super Administrator'),
                'resetCode' => $generatedCode,
                'roleLabel' => 'Super Admin',
            ]
            : null;

        return ['response' => ['ok' => true, 'message' => $genericMessage], 'emailTask' => $emailTask];
    }, true);

    if (!empty($Outcome['emailTask']) && is_array($Outcome['emailTask'])) {
        $task = $Outcome['emailTask'];
        $dispatch = send_password_reset_code_email(
            $task['toEmail'],
            $task['fullName'],
            $task['resetCode'],
            $task['roleLabel']
        );
        if (empty($dispatch['sent']) && !empty($dispatch['smtpConfigured'])) {
            send_error(502, 'Unable to send verification email. Please check your SMTP settings in api/config.php.');
        }
    }

    send_json(200, $Outcome['response']);
}

if ($method === 'POST' && $uriPath === '/api/auth/reset-password-inbuilt') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid registered Email ID.');
        }

        $normalizedPhone = normalize_phone_number_input($body['phoneNumber'] ?? null, false);
        $phoneDigits = extract_phone_digits($normalizedPhone);
        $newPassword = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';
        if (strlen($newPassword) < 6) {
            send_error(400, 'New password must be at least 6 characters long.');
        }

        $uIdx = null;
        $user = null;
        foreach ($state['users'] as $idx => $u) {
            if (($u['email'] ?? '') === $email) {
                $uIdx = $idx;
                $user = $u;
                break;
            }
        }
        $profile = $user ? find_profile_by_uid($state, (string)$user['uid']) : null;

        $lockoutKeys = build_recovery_lockout_keys(
            $user['uid'] ?? null,
            $email,
            $phoneDigits
        );
        assert_recovery_not_locked($state, $lockoutKeys, $user);

        if ($profile && ($profile['internshipStatus'] ?? '') === 'Suspended') {
            send_error(403, 'This account has been suspended. Contact a Super Admin for assistance.');
        }

        $storedDigits = $profile ? extract_phone_digits($profile['phoneNumber'] ?? '') : '';
        $phoneMatches = $user && $profile && strlen($storedDigits) >= 7 && timing_safe_string_equal($phoneDigits, $storedDigits);

        $providedPin = is_string($body['recoveryPin'] ?? null) ? trim($body['recoveryPin']) : '';
        $pinMatches = true;
        if (!empty($user['recoveryPinHash'])) {
            $pinMatches = preg_match('/^\d{4,8}$/', $providedPin) === 1
                && password_verify($providedPin, (string)$user['recoveryPinHash']);
        } elseif ($providedPin !== '') {
            $pinMatches = false;
        }

        if (!$user || $uIdx === null || !$profile || !$phoneMatches || !$pinMatches) {
            $failure = record_recovery_failure($state, $lockoutKeys, $uIdx);
            if (!empty($failure['locked'])) {
                send_error(429, 'Too many invalid verification attempts. Password recovery is locked for 15 minutes.');
            }
            $rem = (int)($failure['remaining'] ?? 0);
            $plural = $rem === 1 ? '' : 's';
            send_error(400, "Unable to verify your Email ID, Mobile Number, or Recovery PIN. {$rem} attempt{$plural} remaining before temporary lockout.");
        }

        $minLen = ($user['role'] ?? '') === 'student' ? 6 : 8;
        if (strlen($newPassword) < $minLen) {
            send_error(400, "New password must be at least {$minLen} characters long.");
        }

        clear_recovery_failures($state, $lockoutKeys, $uIdx);
        $state['users'][$uIdx]['passwordHash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        $state['users'][$uIdx]['encryptedPassword'] = encrypt_credential_password($newPassword);
        mark_user_reset_requests_completed($state, (string)$user['uid']);
        $changed = true;

        if (($profile['internshipStatus'] ?? '') === 'Pending') {
            return [
                'ok' => true,
                'message' => 'Password updated via Inbuilt Verification! Note that your account is still awaiting Super Admin approval before you can sign in.',
            ];
        }
        return [
            'ok' => true,
            'message' => 'Password updated successfully! You can now sign in with your new password.',
        ];
    }, true);
    send_json(200, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/reset-password') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $parsed = parse_recovery_identifier($state, (string)($body['identifier'] ?? ($body['email'] ?? '')));
        $code = is_string($body['resetCode'] ?? null) ? strtoupper(trim($body['resetCode'])) : '';
        $newPassword = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';

        if (strlen($code) < 4) {
            send_error(400, 'Please enter the verification code issued by your Super Admin.');
        }
        if (strlen($newPassword) < 6) {
            send_error(400, 'New password must be at least 6 characters long.');
        }

        $user = $parsed['user'];
        $uIdx = $parsed['userIdx'];
        $lockoutKeys = build_recovery_lockout_keys(
            $user['uid'] ?? null,
            $parsed['kind'] === 'email' ? $parsed['normalized'] : ($user['email'] ?? null),
            $parsed['kind'] === 'phone' ? $parsed['normalized'] : null
        );
        assert_recovery_not_locked($state, $lockoutKeys, $user);

        $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
        $reqIdx = -1;
        if ($user) {
            foreach ($requests as $idx => $r) {
                if (($r['uid'] ?? '') === $user['uid'] && ($r['status'] ?? '') === 'Code Issued' && (!empty($r['resetCodeHash']) || !empty($r['resetCode']))) {
                    $reqIdx = $idx;
                    break;
                }
            }
        }

        $resetReq = $reqIdx >= 0 ? $requests[$reqIdx] : null;
        $notExpired = $resetReq !== null && (empty($resetReq['expiresAt']) || (strtotime((string)$resetReq['expiresAt']) ?: 0) >= time());
        $codeMatches = false;
        if ($resetReq !== null && $notExpired) {
            if (!empty($resetReq['resetCodeHash'])) {
                $codeMatches = password_verify($code, (string)$resetReq['resetCodeHash']);
            } elseif (!empty($resetReq['resetCode'])) {
                $codeMatches = timing_safe_string_equal($code, strtoupper((string)$resetReq['resetCode']));
            }
        }

        if (!$user || $uIdx === null || $resetReq === null || !$codeMatches) {
            $failure = record_recovery_failure($state, $lockoutKeys, $uIdx);
            if (!empty($failure['locked'])) {
                send_error(429, 'Too many invalid recovery-code attempts. Password recovery is locked for 15 minutes.');
            }
            $rem = (int)($failure['remaining'] ?? 0);
            $plural = $rem === 1 ? '' : 's';
            send_error(400, "Invalid or expired password reset verification code. {$rem} attempt{$plural} remaining before temporary lockout.");
        }

        $minLen = ($user['role'] ?? '') === 'student' ? 6 : 8;
        if (strlen($newPassword) < $minLen) {
            send_error(400, "New password must be at least {$minLen} characters long.");
        }

        clear_recovery_failures($state, $lockoutKeys, $uIdx);
        $state['users'][$uIdx]['passwordHash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        $state['users'][$uIdx]['encryptedPassword'] = encrypt_credential_password($newPassword);
        mark_user_reset_requests_completed($state, (string)$user['uid']);
        $changed = true;

        $profile = find_profile_by_uid($state, (string)$user['uid']);
        if ($profile && ($profile['internshipStatus'] ?? '') === 'Pending') {
            return [
                'ok' => true,
                'message' => 'Password updated! Note that your account is still awaiting Super Admin approval before you can sign in.',
            ];
        }
        return [
            'ok' => true,
            'message' => 'Password updated successfully! You can now sign in with your new password.',
        ];
    }, true);
    send_json(200, $result);
}

if ($method === 'GET' && $uriPath === '/api/auth/me') {
    $result = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        $profile = find_profile_by_uid($state, $auth['uid']);
        if (!$profile) {
            send_error(404, 'Profile not found');
        }
        $user = null;
        foreach ($state['users'] as $u) {
            if (($u['uid'] ?? '') === $auth['uid']) {
                $user = $u;
                break;
            }
        }
        return [
            'user' => ['uid' => $auth['uid'], 'email' => $auth['email'], 'role' => $auth['role']],
            'profile' => to_self_profile($user, $profile),
        ];
    }, false);
    send_json(200, $result);
}

// --- File Upload & Download ---

if ($method === 'POST' && $uriPath === '/api/files/upload') {
    with_db(function (array &$state, bool &$changed) {
        require_auth_user($state, $changed);
    }, false);

    if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
        send_error(400, 'No file uploaded');
    }
    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        send_error(400, 'File upload failed');
    }
    if ((int)($file['size'] ?? 0) > MAX_UPLOAD_BYTES) {
        send_error(400, 'File exceeds 15 MB limit.');
    }

    $originalName = (string)($file['name'] ?? 'file');
    $ext = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
    if (!in_array($ext, ALLOWED_UPLOAD_EXTENSIONS, true)) {
        send_error(400, 'Unsupported file format. Allowed: XLSX, XLS, CSV, SQL, IPYNB, PY, PDF, PBIX, TWB, TWBX, JSON, TXT.');
    }

    $ms = (int)round(microtime(true) * 1000);
    $storedName = "{$ms}_" . bin2hex(random_bytes(8)) . ".{$ext}";
    $destPath = $UPLOADS_DIR . DIRECTORY_SEPARATOR . $storedName;

    if (!move_uploaded_file((string)$file['tmp_name'], $destPath)) {
        send_error(500, 'Unable to save uploaded file.');
    }

    send_json(200, [
        'fileName' => mb_substr($originalName, 0, 180, 'UTF-8'),
        'storedName' => $storedName,
        'fileUrl' => "/api/files/{$storedName}",
        'fileType' => strtoupper($ext ?: 'FILE'),
        'fileSize' => (int)($file['size'] ?? 0),
    ]);
}

if ($method === 'GET' && preg_match('#^/api/files/([^/]+)$#', $uriPath, $m)) {
    with_db(function (array &$state, bool &$changed) {
        require_auth_user($state, $changed);
    }, false);

    $storedName = urldecode($m[1]);
    if ($storedName === '' || !preg_match('/^[a-zA-Z0-9_.\-]+$/', $storedName)) {
        send_error(400, 'Invalid file identifier');
    }
    $realUploads = realpath($UPLOADS_DIR);
    $resolved = realpath($UPLOADS_DIR . DIRECTORY_SEPARATOR . $storedName);
    if ($realUploads === false || $resolved === false || !str_starts_with($resolved, $realUploads . DIRECTORY_SEPARATOR) || !is_file($resolved)) {
        send_error(404, 'File not found');
    }

    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . $storedName . '"');
    header('Content-Length: ' . filesize($resolved));
    readfile($resolved);
    exit;
}

// --- Portal Authenticated Routes ---

if ($method === 'GET' && $uriPath === '/api/portal/bootstrap') {
    $data = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        return build_bootstrap_data($state, $auth['uid'], is_staff_role($auth['role'] ?? ''));
    }, false);
    send_json(200, $data);
}

if ($method === 'PUT' && $uriPath === '/api/profile') {
    $body = read_json_body();
    $profile = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        $uIdx = -1;
        foreach ($state['users'] as $i => $u) {
            if (($u['uid'] ?? '') === $auth['uid']) {
                $uIdx = $i;
                break;
            }
        }
        $idx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $auth['uid']) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0 || $uIdx < 0) {
            send_error(404, 'Profile not found.');
        }

        $existing = $state['profiles'][$idx];
        $user = $state['users'][$uIdx];

        $nextPhone = $existing['phoneNumber'] ?? 'Not provided';
        if (array_key_exists('phoneNumber', $body)) {
            $nextPhone = normalize_phone_number_input($body['phoneNumber'], true);
            assert_unique_phone_number($state, $nextPhone, $auth['uid']);
        }

        if (!empty($body['clearRecoveryPin'])) {
            unset($user['recoveryPinHash']);
        } elseif (is_string($body['recoveryPin'] ?? null) && trim($body['recoveryPin']) !== '') {
            $cleanPin = trim($body['recoveryPin']);
            if (!preg_match('/^\d{4,8}$/', $cleanPin)) {
                send_error(400, 'Recovery PIN must be 4 to 8 digits.');
            }
            $user['recoveryPinHash'] = password_hash($cleanPin, PASSWORD_DEFAULT);
        }

        $rawYear = array_key_exists('graduationYear', $body) && is_numeric($body['graduationYear'])
            ? (int)round((float)$body['graduationYear'])
            : (int)($existing['graduationYear'] ?? 2026);
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : (int)($existing['graduationYear'] ?? 2026);
        $cleanName = array_key_exists('fullName', $body)
            ? normalize_bounded_string($body['fullName'], 2, 120, (string)($existing['fullName'] ?? 'Intern Candidate'))
            : (string)($existing['fullName'] ?? 'Intern Candidate');

        $state['users'][$uIdx] = $user;
        $state['profiles'][$idx] = array_merge($existing, [
            'fullName' => $cleanName,
            'phoneNumber' => $nextPhone,
            'collegeName' => array_key_exists('collegeName', $body)
                ? normalize_bounded_string($body['collegeName'], 2, 160, (string)($existing['collegeName'] ?? 'Partner University'))
                : ($existing['collegeName'] ?? 'Partner University'),
            'degree' => array_key_exists('degree', $body)
                ? normalize_bounded_string($body['degree'], 2, 120, (string)($existing['degree'] ?? 'B.Tech / B.Sc'))
                : ($existing['degree'] ?? 'B.Tech / B.Sc'),
            'graduationYear' => $graduationYear,
            'updatedAt' => now_iso(),
        ]);

        foreach ($state['leaderboard'] as $lbIdx => $l) {
            if (($l['studentUid'] ?? '') === $auth['uid']) {
                $state['leaderboard'][$lbIdx]['displayName'] = $cleanName;
                $state['leaderboard'][$lbIdx]['updatedAt'] = now_iso();
                break;
            }
        }

        $changed = true;
        return to_self_profile($state['users'][$uIdx], $state['profiles'][$idx]);
    }, true);
    send_json(200, ['profile' => $profile]);
}

if ($method === 'POST' && $uriPath === '/api/lesson-progress/toggle') {
    $body = read_json_body();
    $record = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        $lessonId = (string)($body['lessonId'] ?? '');
        $completed = !empty($body['completed']);

        $lesson = null;
        foreach ($state['lessons'] as $l) {
            if (($l['id'] ?? '') === $lessonId && !empty($l['isPublished'])) {
                $lesson = $l;
                break;
            }
        }
        if (!$lesson) {
            send_error(404, 'Lesson not found.');
        }

        $id = "{$auth['uid']}_{$lesson['id']}";
        $now = now_iso();
        $existingIdx = -1;
        foreach ($state['lessonProgress'] as $i => $lp) {
            if (($lp['id'] ?? '') === $id) {
                $existingIdx = $i;
                break;
            }
        }

        if ($existingIdx >= 0) {
            $record = array_merge($state['lessonProgress'][$existingIdx], [
                'completed' => $completed,
                'completedAt' => $completed ? $now : ($state['lessonProgress'][$existingIdx]['completedAt'] ?? null),
                'updatedAt' => $now,
            ]);
            if ($record['completedAt'] === null) unset($record['completedAt']);
            $state['lessonProgress'][$existingIdx] = $record;
        } else {
            $record = [
                'id' => $id,
                'studentUid' => $auth['uid'],
                'lessonId' => $lesson['id'],
                'moduleId' => $lesson['moduleId'],
                'completed' => $completed,
                'updatedAt' => $now,
            ];
            if ($completed) {
                $record['completedAt'] = $now;
            }
            $state['lessonProgress'][] = $record;
        }

        recalculate_leaderboard_entry($state, $auth['uid']);
        $changed = true;
        return $record;
    }, true);
    send_json(200, ['lessonProgress' => $record]);
}

if ($method === 'POST' && $uriPath === '/api/lesson-notes') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        $lessonId = (string)($body['lessonId'] ?? '');
        $moduleId = (string)($body['moduleId'] ?? '');

        $lesson = null;
        foreach ($state['lessons'] as $l) {
            if (($l['id'] ?? '') === $lessonId && !empty($l['isPublished'])) {
                $lesson = $l;
                break;
            }
        }
        if (!$lesson) {
            send_error(404, 'Lesson not found.');
        }

        $sanitized = sanitize_rich_text_html($body['contentHtml'] ?? '', 30000);
        $id = "{$auth['uid']}_{$lesson['id']}";
        $existingIdx = -1;
        foreach ($state['lessonNotes'] as $i => $ln) {
            if (($ln['id'] ?? '') === $id && ($ln['studentUid'] ?? '') === $auth['uid']) {
                $existingIdx = $i;
                break;
            }
        }

        if ($sanitized['plainText'] === '') {
            if ($existingIdx >= 0) {
                array_splice($state['lessonNotes'], $existingIdx, 1);
                $changed = true;
            }
            return ['lessonNote' => null, 'deleted' => true];
        }

        $now = now_iso();
        $cleanTitle = normalize_bounded_string($body['title'] ?? $lesson['title'], 1, 180, (string)$lesson['title']);
        $record = [
            'id' => $id,
            'studentUid' => $auth['uid'],
            'lessonId' => $lesson['id'],
            'moduleId' => ($lesson['moduleId'] ?? '') !== '' ? $lesson['moduleId'] : $moduleId,
            'title' => $cleanTitle,
            'contentHtml' => $sanitized['html'],
            'plainText' => $sanitized['plainText'],
            'createdAt' => $existingIdx >= 0 ? ($state['lessonNotes'][$existingIdx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];

        if ($existingIdx >= 0) {
            $state['lessonNotes'][$existingIdx] = $record;
        } else {
            $state['lessonNotes'][] = $record;
        }
        $changed = true;
        return ['lessonNote' => $record, 'deleted' => false];
    }, true);
    send_json(200, $result);
}

if ($method === 'DELETE' && preg_match('#^/api/lesson-notes/([^/]+)$#', $uriPath, $m)) {
    $lessonId = urldecode($m[1]);
    $deleted = with_db(function (array &$state, bool &$changed) use ($lessonId) {
        $auth = require_auth_user($state, $changed);
        $id = "{$auth['uid']}_{$lessonId}";
        $before = count($state['lessonNotes']);
        $state['lessonNotes'] = array_values(array_filter(
            $state['lessonNotes'],
            fn($ln) => !(($ln['id'] ?? '') === $id && ($ln['studentUid'] ?? '') === $auth['uid'])
        ));
        if (count($state['lessonNotes']) !== $before) {
            $changed = true;
            return true;
        }
        return false;
    }, true);
    send_json(200, ['ok' => true, 'deleted' => $deleted]);
}

if ($method === 'POST' && $uriPath === '/api/leaderboard/sync-own') {
    $leaderboard = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        recalculate_leaderboard_entry($state, $auth['uid']);
        $changed = true;
        return build_bootstrap_data($state, $auth['uid'], false)['leaderboard'];
    }, true);
    send_json(200, ['leaderboard' => $leaderboard]);
}

if ($method === 'POST' && preg_match('#^/api/assignments/([^/]+)/submit$#', $uriPath, $m)) {
    $assignmentId = urldecode($m[1]);
    $body = read_json_body();
    $submission = with_db(function (array &$state, bool &$changed) use ($assignmentId, $body) {
        $auth = require_auth_user($state, $changed);
        $profile = find_profile_by_uid($state, $auth['uid']);
        $studentName = $profile['fullName'] ?? $auth['email'];

        $assignment = null;
        foreach ($state['assignments'] as $a) {
            if (($a['id'] ?? '') === $assignmentId && !empty($a['isPublished'])) {
                $assignment = $a;
                break;
            }
        }
        if (!$assignment) {
            send_error(404, 'Assignment not found.');
        }
        if (empty($assignment['submissionsEnabled'])) {
            send_error(403, 'Submissions are currently closed for this assignment.');
        }
        if (empty($assignment['assignedToAll']) && !in_array($auth['uid'], $assignment['assignedStudentUids'] ?? [], true)) {
            send_error(403, 'You are not assigned to this assignment.');
        }

        $safeStatus = ($body['status'] ?? '') === 'In Progress' ? 'In Progress' : 'Submitted';
        $id = "{$assignment['id']}_{$auth['uid']}";
        $now = now_iso();
        $existingIdx = -1;
        foreach ($state['assignmentSubmissions'] as $i => $s) {
            if (($s['id'] ?? '') === $id) {
                $existingIdx = $i;
                break;
            }
        }

        $existingSub = $existingIdx >= 0 ? $state['assignmentSubmissions'][$existingIdx] : null;
        $priorHistory = [];
        if ($existingSub !== null) {
            if (!empty($existingSub['submissionHistory']) && is_array($existingSub['submissionHistory'])) {
                $priorHistory = $existingSub['submissionHistory'];
            } else {
                $priorHistory = [[
                    'id' => make_safe_id('hist'),
                    'status' => $existingSub['status'] ?? 'Submitted',
                    'fileName' => (string)($existingSub['fileName'] ?? ''),
                    'fileUrl' => (string)($existingSub['fileUrl'] ?? ''),
                    'fileType' => (string)($existingSub['fileType'] ?? ''),
                    'fileSize' => max(0, (int)($existingSub['fileSize'] ?? 0)),
                    'notes' => (string)($existingSub['notes'] ?? ''),
                    'timestamp' => (string)($existingSub['updatedAt'] ?? $existingSub['submittedAt'] ?? $now),
                    'eventType' => ($existingSub['status'] ?? '') === 'In Progress' ? 'draft' : 'submitted',
                    'actorUid' => (string)($existingSub['studentUid'] ?? $auth['uid']),
                ]];
            }
        }

        $cleanFileName = normalize_bounded_string($body['fileName'] ?? '', 0, 200, '');
        $cleanFileUrl = sanitize_safe_url($body['fileUrl'] ?? '');
        $cleanFileType = normalize_bounded_string($body['fileType'] ?? '', 0, 80, '');
        $cleanFileSize = max(0, (int)($body['fileSize'] ?? 0));
        $cleanNotes = normalize_bounded_string($body['notes'] ?? '', 0, 2000, '');

        $newEvent = [
            'id' => make_safe_id('hist'),
            'status' => $safeStatus,
            'fileName' => $cleanFileName,
            'fileUrl' => $cleanFileUrl,
            'fileType' => $cleanFileType,
            'fileSize' => $cleanFileSize,
            'notes' => $cleanNotes,
            'timestamp' => $now,
            'eventType' => $safeStatus === 'In Progress' ? 'draft' : 'submitted',
            'actorUid' => $auth['uid'],
        ];
        $history = array_slice(array_merge($priorHistory, [$newEvent]), -50);

        $record = [
            'id' => $id,
            'assignmentId' => $assignment['id'],
            'studentUid' => $auth['uid'],
            'studentName' => normalize_bounded_string($studentName, 2, 120, 'Intern Candidate'),
            'status' => $safeStatus,
            'fileName' => $cleanFileName,
            'fileUrl' => $cleanFileUrl,
            'fileType' => $cleanFileType,
            'fileSize' => $cleanFileSize,
            'notes' => $cleanNotes,
            'submittedAt' => $existingSub !== null ? ($existingSub['submittedAt'] ?? $now) : $now,
            'updatedAt' => $now,
            'submissionHistory' => $history,
        ];
        if ($safeStatus === 'Submitted') {
            $record['completedAt'] = $now;
        } elseif ($existingSub !== null && !empty($existingSub['completedAt'])) {
            $record['completedAt'] = $existingSub['completedAt'];
        }

        if ($existingIdx >= 0) {
            $state['assignmentSubmissions'][$existingIdx] = $record;
        } else {
            $state['assignmentSubmissions'][] = $record;
        }
        $changed = true;
        return $record;
    }, true);
    send_json(200, ['submission' => $submission]);
}

if ($method === 'POST' && preg_match('#^/api/projects/([^/]+)/submit$#', $uriPath, $m)) {
    $projectId = urldecode($m[1]);
    $body = read_json_body();
    $submission = with_db(function (array &$state, bool &$changed) use ($projectId, $body) {
        $auth = require_auth_user($state, $changed);
        $profile = find_profile_by_uid($state, $auth['uid']);
        $studentName = $profile['fullName'] ?? $auth['email'];

        $project = null;
        foreach ($state['projects'] as $p) {
            if (($p['id'] ?? '') === $projectId && !empty($p['isPublished'])) {
                $project = $p;
                break;
            }
        }
        if (!$project) {
            send_error(404, 'Project not found.');
        }

        $id = "{$project['id']}_{$auth['uid']}";
        $now = now_iso();
        $existingIdx = -1;
        foreach ($state['projectSubmissions'] as $i => $s) {
            if (($s['id'] ?? '') === $id) {
                $existingIdx = $i;
                break;
            }
        }

        $record = [
            'id' => $id,
            'projectId' => $project['id'],
            'studentUid' => $auth['uid'],
            'studentName' => normalize_bounded_string($studentName, 2, 120, 'Intern Candidate'),
            'status' => 'Submitted',
            'fileName' => normalize_bounded_string($body['fileName'] ?? '', 0, 200, ''),
            'fileUrl' => sanitize_safe_url($body['fileUrl'] ?? ''),
            'fileType' => normalize_bounded_string($body['fileType'] ?? '', 0, 80, ''),
            'repoOrDashboardUrl' => sanitize_safe_url($body['repoOrDashboardUrl'] ?? ''),
            'notes' => normalize_bounded_string($body['notes'] ?? '', 0, 2000, ''),
            'submittedAt' => $existingIdx >= 0 ? ($state['projectSubmissions'][$existingIdx]['submittedAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];

        if ($existingIdx >= 0) {
            $state['projectSubmissions'][$existingIdx] = $record;
        } else {
            $state['projectSubmissions'][] = $record;
        }
        $changed = true;
        return $record;
    }, true);
    send_json(200, ['submission' => $submission]);
}

if ($method === 'POST' && preg_match('#^/api/quizzes/([^/]+)/attempt$#', $uriPath, $m)) {
    $quizId = urldecode($m[1]);
    $body = read_json_body();
    $attempt = with_db(function (array &$state, bool &$changed) use ($quizId, $body) {
        $auth = require_auth_user($state, $changed);
        $profile = find_profile_by_uid($state, $auth['uid']);
        $studentName = $profile['fullName'] ?? $auth['email'];

        $quiz = null;
        foreach ($state['quizzes'] as $q) {
            if (($q['id'] ?? '') === $quizId && !empty($q['isPublished'])) {
                $quiz = $q;
                break;
            }
        }
        if (!$quiz) {
            send_error(404, 'Quiz not found.');
        }

        $questions = array_values(array_filter(
            $state['quizQuestions'],
            fn($qq) => ($qq['quizId'] ?? '') === $quiz['id'] && !empty($qq['isPublished'])
        ));
        usort($questions, fn($a, $b) => (int)($a['orderIndex'] ?? 0) <=> (int)($b['orderIndex'] ?? 0));

        $rawAnswers = is_array($body['answers'] ?? null) ? array_slice($body['answers'], 0, 100) : [];
        $answers = array_map(fn($a) => is_int($a) ? $a : -1, $rawAnswers);

        $score = 0;
        $totalPoints = 0;
        foreach ($questions as $idx => $q) {
            $pts = max(0, (int)($q['points'] ?? 10));
            $totalPoints += $pts;
            if (($answers[$idx] ?? -1) === (int)($q['correctIndex'] ?? -2)) {
                $score += $pts;
            }
        }

        $percentage = $totalPoints > 0 ? (int)round(($score / $totalPoints) * 100) : 0;
        $passingPct = (int)($quiz['passingPercentage'] ?? 70);
        if ($passingPct <= 0) $passingPct = 70;
        $passed = $percentage >= $passingPct;

        $attempt = [
            'id' => make_safe_id('qa'),
            'quizId' => $quiz['id'],
            'quizTitle' => mb_substr((string)$quiz['title'], 0, 180, 'UTF-8'),
            'studentUid' => $auth['uid'],
            'studentName' => normalize_bounded_string($studentName, 2, 120, 'Intern Candidate'),
            'answers' => array_values($answers),
            'score' => $score,
            'totalPoints' => $totalPoints,
            'percentage' => $percentage,
            'passed' => $passed,
            'timeSpentSeconds' => max(0, min(36000, (int)round((float)($body['timeSpentSeconds'] ?? 0)))),
            'completedAt' => now_iso(),
        ];

        $state['quizAttempts'][] = $attempt;
        $changed = true;
        return $attempt;
    }, true);
    send_json(200, ['attempt' => $attempt]);
}

// --- Admin Routes ---

if ($method === 'PUT' && preg_match('#^/api/admin/students/([^/]+)/status$#', $uriPath, $m)) {
    $studentUid = urldecode($m[1]);
    $body = read_json_body();
    with_db(function (array &$state, bool &$changed) use ($studentUid, $body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $allowed = ['Active', 'Completed', 'Suspended', 'Pending'];
        $status = (string)($body['internshipStatus'] ?? '');
        if (!in_array($status, $allowed, true)) {
            send_error(400, 'Invalid internship status.');
        }
        $idx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $studentUid) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Student profile not found.');
        }
        $currentStatus = (string)($state['profiles'][$idx]['internshipStatus'] ?? '');
        if (($auth['role'] ?? '') !== 'super_admin' && ($currentStatus === 'Pending' || $status === 'Pending')) {
            send_error(403, 'Only a Super Admin can approve or manage pending registrations.');
        }
        $state['profiles'][$idx]['internshipStatus'] = $status;
        $state['profiles'][$idx]['updatedAt'] = now_iso();
        recalculate_leaderboard_entry($state, $studentUid);
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/programs') {
    $body = read_json_body();
    $saved = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('prog');
        $now = now_iso();
        $idx = -1;
        foreach ($state['programs'] as $i => $p) {
            if (($p['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 160, 'Internship Program'),
            'description' => normalize_bounded_string($body['description'] ?? '', 0, 2000, ''),
            'durationWeeks' => max(1, min(104, (int)($body['durationWeeks'] ?? 12) ?: 12)),
            'organizationName' => normalize_bounded_string($body['organizationName'] ?? '', 1, 160, 'DataCraft Analytics Academy'),
            'authorizedSignatory' => normalize_bounded_string($body['authorizedSignatory'] ?? '', 1, 160, 'Director'),
            'isActive' => !empty($body['isActive']),
            'createdAt' => $idx >= 0 ? ($state['programs'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($idx >= 0) $state['programs'][$idx] = $record;
        else $state['programs'][] = $record;
        $changed = true;
        return $record;
    }, true);
    send_json(200, ['program' => $saved]);
}

if ($method === 'POST' && $uriPath === '/api/admin/modules') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('mod');
        $now = now_iso();
        $idx = -1;
        foreach ($state['modules'] as $i => $m) {
            if (($m['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $objectives = [];
        if (is_array($body['objectives'] ?? null)) {
            foreach ($body['objectives'] as $o) {
                $t = trim((string)$o);
                if ($t !== '') $objectives[] = $t;
                if (count($objectives) >= 20) break;
            }
        }
        $existingMod = $idx >= 0 ? $state['modules'][$idx] : null;
        $facultyCompleted = array_key_exists('facultyCompleted', $body)
            ? !empty($body['facultyCompleted'])
            : !empty($existingMod['facultyCompleted']);
        $facultyCompletedAt = $facultyCompleted
            ? (string)($body['facultyCompletedAt'] ?? ($existingMod['facultyCompletedAt'] ?? $now))
            : null;

        $assignedFacultyUid = $existingMod['assignedFacultyUid'] ?? null;
        $assignedFacultyName = $existingMod['assignedFacultyName'] ?? null;
        if (array_key_exists('assignedFacultyUid', $body) && (($auth['role'] ?? '') === 'super_admin' || !$existingMod)) {
            $resolved = resolve_staff_member($state, $body['assignedFacultyUid']);
            $assignedFacultyUid = $resolved['uid'] ?? null;
            $assignedFacultyName = $resolved['fullName'] ?? null;
        } elseif (!$existingMod && ($auth['role'] ?? '') === 'admin') {
            $actorProf = find_profile_by_uid($state, $auth['uid']);
            if ($actorProf) {
                $assignedFacultyUid = $actorProf['uid'];
                $assignedFacultyName = $actorProf['fullName'];
            }
        }

        $createdByUid = $existingMod['createdByUid'] ?? $auth['uid'];
        $updatedByUid = $auth['uid'];

        $record = [
            'id' => $id,
            'programId' => !empty($body['programId']) ? (string)$body['programId'] : DEFAULT_PROGRAM_ID,
            'weekNumber' => (int)($body['weekNumber'] ?? 1) ?: 1,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Untitled Module'),
            'description' => normalize_bounded_string($body['description'] ?? '', 0, 2500, ''),
            'objectives' => array_values($objectives),
            'practicalExercise' => normalize_bounded_string($body['practicalExercise'] ?? '', 0, 2500, ''),
            'orderIndex' => (int)($body['orderIndex'] ?? 1) ?: 1,
            'isPublished' => !empty($body['isPublished']),
            'facultyCompleted' => $facultyCompleted,
            'createdByUid' => $createdByUid,
            'updatedByUid' => $updatedByUid,
            'createdAt' => $idx >= 0 ? ($state['modules'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($facultyCompletedAt !== null && $facultyCompletedAt !== '') {
            $record['facultyCompletedAt'] = $facultyCompletedAt;
        }
        if ($assignedFacultyUid) {
            $record['assignedFacultyUid'] = $assignedFacultyUid;
            $record['assignedFacultyName'] = $assignedFacultyName;
        }
        if ($idx >= 0) $state['modules'][$idx] = $record;
        else $state['modules'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/modules/([^/]+)$#', $uriPath, $m)) {
    $moduleId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($moduleId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['modules'] = array_values(array_filter($state['modules'], fn($mod) => ($mod['id'] ?? '') !== $moduleId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/lessons') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('les');
        $now = now_iso();
        $idx = -1;
        foreach ($state['lessons'] as $i => $l) {
            if (($l['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $record = [
            'id' => $id,
            'moduleId' => (string)($body['moduleId'] ?? ''),
            'weekNumber' => (int)($body['weekNumber'] ?? 1) ?: 1,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Untitled Lesson'),
            'summary' => normalize_bounded_string($body['summary'] ?? '', 0, 1000, ''),
            'content' => normalize_bounded_string($body['content'] ?? '', 0, 15000, ''),
            'videoUrl' => sanitize_safe_url($body['videoUrl'] ?? ''),
            'durationMinutes' => (int)($body['durationMinutes'] ?? 30) ?: 30,
            'orderIndex' => (int)($body['orderIndex'] ?? 1) ?: 1,
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => $idx >= 0 ? ($state['lessons'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($idx >= 0) $state['lessons'][$idx] = $record;
        else $state['lessons'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/lessons/([^/]+)$#', $uriPath, $m)) {
    $lessonId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($lessonId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['lessons'] = array_values(array_filter($state['lessons'], fn($l) => ($l['id'] ?? '') !== $lessonId));
        $state['lessonNotes'] = array_values(array_filter($state['lessonNotes'], fn($n) => ($n['lessonId'] ?? '') !== $lessonId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/lesson-resources') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = make_safe_id('res');
        $state['resources'][] = [
            'id' => $id,
            'lessonId' => (string)($body['lessonId'] ?? ''),
            'moduleId' => (string)($body['moduleId'] ?? ''),
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Resource'),
            'resourceType' => (string)($body['resourceType'] ?? 'Guide'),
            'fileUrl' => sanitize_safe_url($body['fileUrl'] ?? ''),
            'fileName' => normalize_bounded_string($body['fileName'] ?? '', 1, 200, 'resource'),
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => now_iso(),
        ];
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/lesson-resources/([^/]+)$#', $uriPath, $m)) {
    $resId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($resId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['resources'] = array_values(array_filter($state['resources'], fn($r) => ($r['id'] ?? '') !== $resId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/assignments') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('asgn');
        $now = now_iso();
        $idx = -1;
        foreach ($state['assignments'] as $i => $a) {
            if (($a['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $tasks = [];
        if (is_array($body['tasks'] ?? null)) {
            foreach ($body['tasks'] as $t) {
                $clean = trim((string)$t);
                if ($clean !== '') $tasks[] = $clean;
                if (count($tasks) >= 25) break;
            }
        }
        $assignedUids = is_array($body['assignedStudentUids'] ?? null)
            ? array_values(array_slice($body['assignedStudentUids'], 0, 200))
            : [];

        $cleanLessonId = normalize_bounded_string($body['lessonId'] ?? '', 0, 120, '');
        $matchedLessonTitle = '';
        if ($cleanLessonId !== '') {
            foreach ($state['lessons'] as $les) {
                if (($les['id'] ?? '') === $cleanLessonId) {
                    $matchedLessonTitle = (string)($les['title'] ?? '');
                    break;
                }
            }
        }
        if ($matchedLessonTitle === '') {
            $matchedLessonTitle = normalize_bounded_string($body['lessonTitle'] ?? '', 0, 180, '');
        }
        $assignmentScope = ($cleanLessonId !== '' || ($body['assignmentScope'] ?? '') === 'chapter') ? 'chapter' : 'module';

        $existingAsgn = $idx >= 0 ? $state['assignments'][$idx] : null;
        $actorProfile = find_profile_by_uid($state, $auth['uid']);
        $createdByUid = $existingAsgn['createdByUid'] ?? $auth['uid'];
        $createdByName = $existingAsgn['createdByName'] ?? ($actorProfile['fullName'] ?? null);

        $assignedFacultyUid = $existingAsgn['assignedFacultyUid'] ?? null;
        $assignedFacultyName = $existingAsgn['assignedFacultyName'] ?? null;
        if (array_key_exists('assignedFacultyUid', $body) && (($auth['role'] ?? '') === 'super_admin' || !$existingAsgn)) {
            $resolved = resolve_staff_member($state, $body['assignedFacultyUid']);
            $assignedFacultyUid = $resolved['uid'] ?? null;
            $assignedFacultyName = $resolved['fullName'] ?? null;
        } elseif (!$existingAsgn && $actorProfile) {
            $assignedFacultyUid = $actorProfile['uid'];
            $assignedFacultyName = $actorProfile['fullName'];
        }

        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Assignment'),
            'instructions' => normalize_bounded_string($body['instructions'] ?? '', 0, 6000, ''),
            'moduleId' => (string)($body['moduleId'] ?? ''),
            'weekNumber' => (int)($body['weekNumber'] ?? 1) ?: 1,
            'assignmentScope' => $assignmentScope,
            'dueDate' => normalize_bounded_string($body['dueDate'] ?? '', 0, 40, ''),
            'maxMarks' => (int)($body['maxMarks'] ?? 100) ?: 100,
            'tasks' => array_values($tasks),
            'submissionsEnabled' => !empty($body['submissionsEnabled']),
            'assignedToAll' => !empty($body['assignedToAll']),
            'assignedStudentUids' => $assignedUids,
            'isPublished' => !empty($body['isPublished']),
            'createdByUid' => $createdByUid,
            'updatedByUid' => $auth['uid'],
            'createdAt' => $idx >= 0 ? ($state['assignments'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($createdByName) {
            $record['createdByName'] = $createdByName;
        }
        if ($assignedFacultyUid) {
            $record['assignedFacultyUid'] = $assignedFacultyUid;
            $record['assignedFacultyName'] = $assignedFacultyName;
        }
        if ($cleanLessonId !== '') {
            $record['lessonId'] = $cleanLessonId;
        }
        if ($matchedLessonTitle !== '') {
            $record['lessonTitle'] = $matchedLessonTitle;
        }
        if ($idx >= 0) $state['assignments'][$idx] = $record;
        else $state['assignments'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/assignments/([^/]+)$#', $uriPath, $m)) {
    $asgnId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($asgnId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['assignments'] = array_values(array_filter($state['assignments'], fn($a) => ($a['id'] ?? '') !== $asgnId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/assignment-files') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = make_safe_id('af');
        $state['assignmentFiles'][] = [
            'id' => $id,
            'assignmentId' => (string)($body['assignmentId'] ?? ''),
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Attachment'),
            'fileName' => normalize_bounded_string($body['fileName'] ?? '', 1, 200, 'file'),
            'fileType' => normalize_bounded_string($body['fileType'] ?? '', 0, 80, ''),
            'fileUrl' => sanitize_safe_url($body['fileUrl'] ?? ''),
            'fileSize' => max(0, (int)($body['fileSize'] ?? 0)),
            'isPublished' => true,
            'createdAt' => now_iso(),
        ];
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'POST' && $uriPath === '/api/admin/evaluations') {
    $body = read_json_body();
    with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);

        $submissionId = (string)($body['submissionId'] ?? '');
        $evalId = "eval_{$submissionId}";
        $now = now_iso();
        $maxMarks = max(1, (int)($body['maxMarks'] ?? 100) ?: 100);
        $marks = max(0, min($maxMarks, (int)($body['marks'] ?? 0)));
        $decision = ($body['decision'] ?? '') === 'Resubmission Required' ? 'Resubmission Required' : 'Evaluated';
        $targetType = ($body['targetType'] ?? '') === 'project' ? 'project' : 'assignment';

        $existingIdx = -1;
        foreach ($state['evaluations'] as $i => $e) {
            if (($e['id'] ?? '') === $evalId) {
                $existingIdx = $i;
                break;
            }
        }

        $evalRecord = [
            'id' => $evalId,
            'targetType' => $targetType,
            'targetId' => (string)($body['targetId'] ?? ''),
            'submissionId' => $submissionId,
            'studentUid' => (string)($body['studentUid'] ?? ''),
            'marks' => $marks,
            'maxMarks' => $maxMarks,
            'feedback' => normalize_bounded_string($body['feedback'] ?? '', 0, 3000, ''),
            'decision' => $decision,
            'evaluatorUid' => $auth['uid'],
            'evaluatedAt' => $existingIdx >= 0 ? ($state['evaluations'][$existingIdx]['evaluatedAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($existingIdx >= 0) $state['evaluations'][$existingIdx] = $evalRecord;
        else $state['evaluations'][] = $evalRecord;

        if ($targetType === 'assignment') {
            foreach ($state['assignmentSubmissions'] as $i => $s) {
                if (($s['id'] ?? '') === $submissionId) {
                    $priorHistory = [];
                    if (!empty($s['submissionHistory']) && is_array($s['submissionHistory'])) {
                        $priorHistory = $s['submissionHistory'];
                    } else {
                        $priorHistory = [[
                            'id' => make_safe_id('hist'),
                            'status' => $s['status'] ?? 'Submitted',
                            'fileName' => (string)($s['fileName'] ?? ''),
                            'fileUrl' => (string)($s['fileUrl'] ?? ''),
                            'fileType' => (string)($s['fileType'] ?? ''),
                            'fileSize' => max(0, (int)($s['fileSize'] ?? 0)),
                            'notes' => (string)($s['notes'] ?? ''),
                            'timestamp' => (string)($s['updatedAt'] ?? $s['submittedAt'] ?? $now),
                            'eventType' => ($s['status'] ?? '') === 'In Progress' ? 'draft' : 'submitted',
                            'actorUid' => (string)($s['studentUid'] ?? ''),
                        ]];
                    }
                    $evalEvent = [
                        'id' => make_safe_id('hist'),
                        'status' => $decision,
                        'fileName' => (string)($s['fileName'] ?? ''),
                        'fileUrl' => (string)($s['fileUrl'] ?? ''),
                        'fileType' => (string)($s['fileType'] ?? ''),
                        'fileSize' => max(0, (int)($s['fileSize'] ?? 0)),
                        'notes' => (string)($s['notes'] ?? ''),
                        'timestamp' => $now,
                        'eventType' => $decision === 'Evaluated' ? 'evaluated' : 'resubmission_requested',
                        'marks' => $marks,
                        'maxMarks' => $maxMarks,
                        'feedback' => $evalRecord['feedback'],
                        'actorUid' => $auth['uid'],
                    ];

                    $state['assignmentSubmissions'][$i]['status'] = $decision;
                    $state['assignmentSubmissions'][$i]['updatedAt'] = $now;
                    if ($decision === 'Evaluated' && empty($state['assignmentSubmissions'][$i]['completedAt'])) {
                        $state['assignmentSubmissions'][$i]['completedAt'] = $s['submittedAt'] ?? $now;
                    }
                    $state['assignmentSubmissions'][$i]['submissionHistory'] = array_slice(
                        array_merge($priorHistory, [$evalEvent]),
                        -50
                    );
                    break;
                }
            }
            recalculate_leaderboard_entry($state, (string)($body['studentUid'] ?? ''));
        } else {
            foreach ($state['projectSubmissions'] as $i => $s) {
                if (($s['id'] ?? '') === $submissionId) {
                    $state['projectSubmissions'][$i]['status'] = $decision;
                    $state['projectSubmissions'][$i]['updatedAt'] = $now;
                    break;
                }
            }
        }

        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/leaderboard/sync') {
    $leaderboard = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        foreach ($state['profiles'] as $p) {
            if (($p['role'] ?? '') === 'student') {
                recalculate_leaderboard_entry($state, (string)$p['uid']);
            }
        }
        $changed = true;
        return build_bootstrap_data($state, '', true)['leaderboard'];
    }, true);
    send_json(200, ['leaderboard' => $leaderboard]);
}

if ($method === 'POST' && $uriPath === '/api/admin/projects') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('proj');
        $now = now_iso();
        $idx = -1;
        foreach ($state['projects'] as $i => $p) {
            if (($p['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $tools = [];
        if (is_array($body['tools'] ?? null)) {
            foreach ($body['tools'] as $t) {
                $c = trim((string)$t);
                if ($c !== '') $tools[] = $c;
                if (count($tools) >= 12) break;
            }
        }
        $deliverables = [];
        if (is_array($body['deliverables'] ?? null)) {
            foreach ($body['deliverables'] as $d) {
                $c = trim((string)$d);
                if ($c !== '') $deliverables[] = $c;
                if (count($deliverables) >= 20) break;
            }
        }
        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Project'),
            'description' => normalize_bounded_string($body['description'] ?? '', 0, 3000, ''),
            'tools' => array_values($tools),
            'deliverables' => array_values($deliverables),
            'datasetUrl' => sanitize_safe_url($body['datasetUrl'] ?? ''),
            'datasetName' => normalize_bounded_string($body['datasetName'] ?? '', 0, 200, ''),
            'dueDate' => normalize_bounded_string($body['dueDate'] ?? '', 0, 40, ''),
            'maxMarks' => (int)($body['maxMarks'] ?? 150) ?: 150,
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => $idx >= 0 ? ($state['projects'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($idx >= 0) $state['projects'][$idx] = $record;
        else $state['projects'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/projects/([^/]+)$#', $uriPath, $m)) {
    $projId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($projId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['projects'] = array_values(array_filter($state['projects'], fn($p) => ($p['id'] ?? '') !== $projId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/quizzes') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('quiz');
        $now = now_iso();
        $idx = -1;
        foreach ($state['quizzes'] as $i => $q) {
            if (($q['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Assessment'),
            'description' => normalize_bounded_string($body['description'] ?? '', 0, 1500, ''),
            'weekNumber' => (int)($body['weekNumber'] ?? 1) ?: 1,
            'moduleId' => (string)($body['moduleId'] ?? ''),
            'durationMinutes' => (int)($body['durationMinutes'] ?? 15) ?: 15,
            'passingPercentage' => (int)($body['passingPercentage'] ?? 70) ?: 70,
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => $idx >= 0 ? ($state['quizzes'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($idx >= 0) $state['quizzes'][$idx] = $record;
        else $state['quizzes'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/quizzes/([^/]+)$#', $uriPath, $m)) {
    $quizId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($quizId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['quizzes'] = array_values(array_filter($state['quizzes'], fn($q) => ($q['id'] ?? '') !== $quizId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/quiz-questions') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('qq');
        $idx = -1;
        foreach ($state['quizQuestions'] as $i => $qq) {
            if (($qq['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $options = [];
        if (is_array($body['options'] ?? null)) {
            foreach ($body['options'] as $o) {
                $c = trim((string)$o);
                if ($c !== '') $options[] = $c;
                if (count($options) >= 6) break;
            }
        }
        $record = [
            'id' => $id,
            'quizId' => (string)($body['quizId'] ?? ''),
            'questionType' => ($body['questionType'] ?? '') === 'true_false' ? 'true_false' : 'mcq',
            'prompt' => normalize_bounded_string($body['prompt'] ?? '', 1, 1500, 'Question'),
            'options' => array_values($options),
            'correctIndex' => (int)($body['correctIndex'] ?? 0),
            'explanation' => normalize_bounded_string($body['explanation'] ?? '', 0, 1500, ''),
            'points' => (int)($body['points'] ?? 10) ?: 10,
            'orderIndex' => (int)($body['orderIndex'] ?? 1) ?: 1,
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => $idx >= 0 ? ($state['quizQuestions'][$idx]['createdAt'] ?? now_iso()) : now_iso(),
        ];
        if ($idx >= 0) $state['quizQuestions'][$idx] = $record;
        else $state['quizQuestions'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/quiz-questions/([^/]+)$#', $uriPath, $m)) {
    $qqId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($qqId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['quizQuestions'] = array_values(array_filter($state['quizQuestions'], fn($q) => ($q['id'] ?? '') !== $qqId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/announcements') {
    $body = read_json_body();
    $savedId = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $id = !empty($body['id']) ? (string)$body['id'] : make_safe_id('ann');
        $now = now_iso();
        $idx = -1;
        foreach ($state['announcements'] as $i => $a) {
            if (($a['id'] ?? '') === $id) {
                $idx = $i;
                break;
            }
        }
        $validCategories = ['General', 'Assignment', 'Deadline', 'Live Session', 'Instructions'];
        $category = in_array($body['category'] ?? '', $validCategories, true) ? (string)$body['category'] : 'General';
        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Announcement'),
            'body' => normalize_bounded_string($body['body'] ?? '', 0, 3000, ''),
            'category' => $category,
            'isPinned' => !empty($body['isPinned']),
            'isPublished' => !empty($body['isPublished']),
            'authorUid' => $auth['uid'],
            'createdAt' => $idx >= 0 ? ($state['announcements'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
        if ($idx >= 0) $state['announcements'][$idx] = $record;
        else $state['announcements'][] = $record;
        $changed = true;
        return $id;
    }, true);
    send_json(200, ['id' => $savedId]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/announcements/([^/]+)$#', $uriPath, $m)) {
    $annId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($annId) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $state['announcements'] = array_values(array_filter($state['announcements'], fn($a) => ($a['id'] ?? '') !== $annId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/certificates/issue') {
    $body = read_json_body();
    $cert = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $certId = preg_replace('/[^a-zA-Z0-9_\-]/', '_', trim((string)($body['certificateId'] ?? ''))) ?? '';
        if ($certId === '') {
            send_error(400, 'Invalid certificate ID.');
        }
        $now = now_iso();
        $cert = [
            'id' => $certId,
            'certificateId' => $certId,
            'studentUid' => (string)($body['studentUid'] ?? ''),
            'studentName' => normalize_bounded_string($body['studentName'] ?? '', 1, 120, 'Intern Candidate'),
            'internshipTitle' => normalize_bounded_string($body['internshipTitle'] ?? '', 1, 180, 'Data Analyst Internship'),
            'duration' => normalize_bounded_string($body['duration'] ?? '', 1, 80, '6 Months'),
            'completionDate' => normalize_bounded_string($body['completionDate'] ?? '', 1, 40, substr($now, 0, 10)),
            'organizationName' => normalize_bounded_string($body['organizationName'] ?? '', 1, 160, 'DataCraft Analytics Academy'),
            'authorizedSignatory' => normalize_bounded_string($body['authorizedSignatory'] ?? '', 1, 160, 'Director'),
            'verificationUrl' => sanitize_safe_url($body['verificationUrl'] ?? ''),
            'status' => 'Issued',
            'issuedByUid' => $auth['uid'],
            'issuedAt' => $now,
        ];

        $idx = -1;
        foreach ($state['certificates'] as $i => $c) {
            if (($c['certificateId'] ?? '') === $certId || ($c['id'] ?? '') === $certId) {
                $idx = $i;
                break;
            }
        }
        if ($idx >= 0) $state['certificates'][$idx] = $cert;
        else $state['certificates'][] = $cert;

        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === ($body['studentUid'] ?? '')) {
                $state['profiles'][$i]['internshipStatus'] = 'Completed';
                $state['profiles'][$i]['updatedAt'] = $now;
                break;
            }
        }

        $changed = true;
        return $cert;
    }, true);
    send_json(200, ['certificate' => $cert]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/certificates/([^/]+)/status$#', $uriPath, $m)) {
    $certId = urldecode($m[1]);
    $body = read_json_body();
    with_db(function (array &$state, bool &$changed) use ($certId, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $idx = -1;
        foreach ($state['certificates'] as $i => $c) {
            if (($c['certificateId'] ?? '') === $certId || ($c['id'] ?? '') === $certId) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Certificate not found.');
        }
        $state['certificates'][$idx]['status'] = ($body['status'] ?? '') === 'Revoked' ? 'Revoked' : 'Issued';
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/certificates/([^/]+)$#', $uriPath, $m)) {
    $certId = urldecode($m[1]);
    $body = read_json_body();
    $updatedCert = with_db(function (array &$state, bool &$changed) use ($certId, $body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
        $idx = -1;
        foreach ($state['certificates'] as $i => $c) {
            if (($c['certificateId'] ?? '') === $certId || ($c['id'] ?? '') === $certId) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Certificate not found.');
        }
        $existing = $state['certificates'][$idx];
        $updated = $existing;
        if (array_key_exists('studentName', $body)) {
            $updated['studentName'] = normalize_bounded_string($body['studentName'], 1, 120, $existing['studentName'] ?? 'Intern Candidate');
        }
        if (array_key_exists('internshipTitle', $body)) {
            $updated['internshipTitle'] = normalize_bounded_string($body['internshipTitle'], 1, 180, $existing['internshipTitle'] ?? 'Data Analyst Internship');
        }
        if (array_key_exists('duration', $body)) {
            $updated['duration'] = normalize_bounded_string($body['duration'], 1, 80, $existing['duration'] ?? '6 Months');
        }
        if (array_key_exists('completionDate', $body)) {
            $updated['completionDate'] = normalize_bounded_string($body['completionDate'], 1, 40, $existing['completionDate'] ?? substr(now_iso(), 0, 10));
        }
        if (array_key_exists('organizationName', $body)) {
            $updated['organizationName'] = normalize_bounded_string($body['organizationName'], 1, 160, $existing['organizationName'] ?? 'DataCraft Analytics Academy');
        }
        if (array_key_exists('authorizedSignatory', $body)) {
            $updated['authorizedSignatory'] = normalize_bounded_string($body['authorizedSignatory'], 1, 160, $existing['authorizedSignatory'] ?? 'Director');
        }
        if (array_key_exists('verificationUrl', $body) && trim((string)$body['verificationUrl']) !== '') {
            $updated['verificationUrl'] = sanitize_safe_url($body['verificationUrl']);
        }
        if (array_key_exists('status', $body) && ($auth['role'] ?? '') === 'super_admin') {
            $updated['status'] = ($body['status'] ?? '') === 'Revoked' ? 'Revoked' : 'Issued';
        }
        $state['certificates'][$idx] = $updated;
        $changed = true;
        return $updated;
    }, true);
    send_json(200, ['certificate' => $updatedCert]);
}

if ($method === 'POST' && $uriPath === '/api/admin/seed') {
    $result = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $bundle = apply_seed_curriculum($state);
        $changed = true;
        return [
            'seeded' => true,
            'message' => sprintf(
                'Synchronized %d programs, %d modules, %d lessons, %d assignments, %d real-world projects, and %d assessments.',
                count($bundle['programs'] ?? []),
                count($bundle['modules'] ?? []),
                count($bundle['lessons'] ?? []),
                count($bundle['assignments'] ?? []),
                count($bundle['projects'] ?? []),
                count($bundle['quizzes'] ?? [])
            ),
        ];
    }, true);
    send_json(200, $result);
}

// --- Super Admin Governance & Credential Vault Helpers ---

function mark_user_reset_requests_completed(array &$state, string $targetUid): void
{
    if (!isset($state['passwordResetRequests']) || !is_array($state['passwordResetRequests'])) {
        $state['passwordResetRequests'] = [];
        return;
    }
    $now = now_iso();
    foreach ($state['passwordResetRequests'] as $idx => $req) {
        if (($req['uid'] ?? '') === $targetUid && ($req['status'] ?? '') !== 'Completed') {
            $state['passwordResetRequests'][$idx]['status'] = 'Completed';
            unset($state['passwordResetRequests'][$idx]['resetCodeHash'], $state['passwordResetRequests'][$idx]['resetCode'], $state['passwordResetRequests'][$idx]['expiresAt']);
            $state['passwordResetRequests'][$idx]['resolvedAt'] = $now;
        }
    }
}

function build_managed_account_summary(array $user, ?array $profile): array
{
    $rawRole = (string)($user['role'] ?? 'student');
    $role = ($rawRole === 'super_admin' || $rawRole === 'admin') ? $rawRole : 'student';
    $defaultName = $role === 'super_admin'
        ? 'Super Administrator'
        : ($role === 'admin' ? 'Analytics Faculty' : 'Intern Candidate');

    $summary = [
        'uid' => $user['uid'],
        'fullName' => $profile['fullName'] ?? $defaultName,
        'email' => $profile['email'] ?? ($user['email'] ?? ''),
        'role' => $role,
        'internshipStatus' => $profile['internshipStatus'] ?? 'Active',
        'visiblePassword' => decrypt_credential_password($user['encryptedPassword'] ?? null),
        'createdAt' => $profile['createdAt'] ?? ($user['createdAt'] ?? now_iso()),
    ];
    if (!empty($profile['username'])) {
        $summary['username'] = $profile['username'];
    }
    if (!empty($profile['phoneNumber'])) {
        $summary['phoneNumber'] = $profile['phoneNumber'];
    }
    if (!empty($profile['collegeName'])) {
        $summary['collegeName'] = $profile['collegeName'];
    }
    if (!empty($profile['degree'])) {
        $summary['degree'] = $profile['degree'];
    }
    if (!empty($profile['assignedFacultyName'])) {
        $summary['assignedFacultyName'] = $profile['assignedFacultyName'];
    }
    if (!empty($profile['updatedAt'])) {
        $summary['updatedAt'] = $profile['updatedAt'];
    }
    return $summary;
}

if ($method === 'GET' && $uriPath === '/api/super-admin/staff') {
    $staff = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $list = [];
        foreach ($state['users'] as $u) {
            $role = (string)($u['role'] ?? '');
            if (!is_staff_role($role)) continue;
            $prof = find_profile_by_uid($state, (string)$u['uid']);
            $list[] = [
                'uid' => $u['uid'],
                'fullName' => $prof['fullName'] ?? ($role === 'super_admin' ? 'Super Administrator' : 'Faculty Member'),
                'email' => $u['email'],
                'role' => $role === 'super_admin' ? 'super_admin' : 'admin',
                'degree' => $prof['degree'] ?? ($role === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'),
                'phoneNumber' => $prof['phoneNumber'] ?? 'Not provided',
                'internshipStatus' => $prof['internshipStatus'] ?? 'Active',
                'visiblePassword' => decrypt_credential_password($u['encryptedPassword'] ?? null),
                'createdAt' => $prof['createdAt'] ?? ($u['createdAt'] ?? now_iso()),
                'updatedAt' => $prof['updatedAt'] ?? ($u['createdAt'] ?? now_iso()),
            ];
        }
        usort($list, function ($a, $b) {
            if ($a['role'] !== $b['role']) {
                return $a['role'] === 'super_admin' ? -1 : 1;
            }
            return strcmp((string)$a['fullName'], (string)$b['fullName']);
        });
        return $list;
    }, false);
    send_json(200, ['staff' => $staff]);
}

if ($method === 'POST' && $uriPath === '/api/super-admin/staff') {
    $body = read_json_body();
    $staff = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid email address.');
        }
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < 8) {
            send_error(400, 'Password must be at least 8 characters long.');
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'An account with this email already exists.');
            }
        }
        $role = ($body['role'] ?? '') === 'super_admin' ? 'super_admin' : 'admin';
        $uid = make_safe_id($role === 'super_admin' ? 'superadmin' : 'faculty');
        $now = now_iso();
        $fullName = normalize_bounded_string(
            $body['fullName'] ?? '',
            2,
            120,
            $role === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'
        );
        $title = normalize_bounded_string(
            $body['title'] ?? '',
            2,
            120,
            $role === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'
        );
        $phone = normalize_phone_number_input($body['phoneNumber'] ?? null, true);
        assert_unique_phone_number($state, $phone);

        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => $role,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'encryptedPassword' => encrypt_credential_password($password),
            'createdAt' => $now,
        ];
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => $fullName,
            'email' => $email,
            'phoneNumber' => $phone,
            'collegeName' => 'DataCraft Analytics Academy',
            'degree' => $title,
            'graduationYear' => 2026,
            'role' => $role,
            'internshipStatus' => 'Active',
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        $state['users'][] = $user;
        $state['profiles'][] = $profile;
        $changed = true;

        return [
            'uid' => $uid,
            'fullName' => $fullName,
            'email' => $email,
            'role' => $role,
            'degree' => $title,
            'phoneNumber' => $phone,
            'internshipStatus' => 'Active',
            'visiblePassword' => $password,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
    }, true);
    send_json(201, ['staff' => $staff]);
}

if ($method === 'PUT' && preg_match('#^/api/super-admin/staff/([^/]+)$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $body = read_json_body();
    $staff = with_db(function (array &$state, bool &$changed) use ($targetUid, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $uIdx = -1;
        foreach ($state['users'] as $i => $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $uIdx = $i;
                break;
            }
        }
        $pIdx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $targetUid) {
                $pIdx = $i;
                break;
            }
        }
        if ($uIdx < 0 || $pIdx < 0) {
            send_error(404, 'Faculty or Admin account not found.');
        }
        $user = $state['users'][$uIdx];
        $profile = $state['profiles'][$pIdx];
        if (!is_staff_role($user['role'] ?? '')) {
            send_error(400, 'Target account is not a Faculty or Admin user.');
        }

        $nextRole = ($body['role'] ?? '') === 'super_admin'
            ? 'super_admin'
            : (($body['role'] ?? '') === 'admin' ? 'admin' : (($user['role'] ?? '') === 'super_admin' ? 'super_admin' : 'admin'));
        $nextStatus = ($body['internshipStatus'] ?? '') === 'Suspended'
            ? 'Suspended'
            : (($body['internshipStatus'] ?? '') === 'Active'
                ? 'Active'
                : (($body['internshipStatus'] ?? '') === 'Pending' ? 'Pending' : ($profile['internshipStatus'] ?? 'Active')));

        if ($targetUid === $auth['uid'] && $nextRole !== 'super_admin') {
            send_error(400, 'You cannot demote your own Super Admin role.');
        }
        if ($targetUid === $auth['uid'] && $nextStatus !== 'Active') {
            send_error(400, 'You cannot suspend or deactivate your own active account.');
        }

        $activeSupersAfter = 0;
        foreach ($state['users'] as $u) {
            $p = find_profile_by_uid($state, (string)$u['uid']);
            $effRole = ($u['uid'] ?? '') === $targetUid ? $nextRole : ($u['role'] ?? '');
            $effStatus = ($u['uid'] ?? '') === $targetUid ? $nextStatus : ($p['internshipStatus'] ?? 'Active');
            if ($effRole === 'super_admin' && $effStatus === 'Active') {
                $activeSupersAfter++;
            }
        }
        if (($user['role'] ?? '') === 'super_admin' && ($profile['internshipStatus'] ?? 'Active') === 'Active' && $activeSupersAfter === 0) {
            send_error(400, 'At least one active Super Admin account must remain.');
        }

        if (is_string($body['newPassword'] ?? null) && strlen($body['newPassword']) > 0) {
            if (strlen($body['newPassword']) < 8) {
                send_error(400, 'New password must be at least 8 characters long.');
            }
            $user['passwordHash'] = password_hash($body['newPassword'], PASSWORD_DEFAULT);
            $user['encryptedPassword'] = encrypt_credential_password($body['newPassword']);
            mark_user_reset_requests_completed($state, $targetUid);
        }

        $now = now_iso();
        $user['role'] = $nextRole;
        $state['users'][$uIdx] = $user;

        $nextFullName = array_key_exists('fullName', $body)
            ? normalize_bounded_string($body['fullName'], 2, 120, $profile['fullName'] ?? 'Analytics Faculty')
            : ($profile['fullName'] ?? 'Analytics Faculty');

        $updatedProfile = $profile;
        $updatedProfile['fullName'] = $nextFullName;
        if (array_key_exists('title', $body)) {
            $updatedProfile['degree'] = normalize_bounded_string($body['title'], 2, 120, $nextRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty');
        }
        if (array_key_exists('phoneNumber', $body)) {
            $nextStaffPhone = normalize_phone_number_input($body['phoneNumber'], true);
            assert_unique_phone_number($state, $nextStaffPhone, $targetUid);
            $updatedProfile['phoneNumber'] = $nextStaffPhone;
        }
        $updatedProfile['role'] = $nextRole;
        $updatedProfile['internshipStatus'] = $nextStatus;
        $updatedProfile['updatedAt'] = $now;
        $state['profiles'][$pIdx] = $updatedProfile;

        if ($nextFullName !== ($profile['fullName'] ?? '')) {
            foreach ($state['profiles'] as $idx => $p) {
                if (($p['assignedFacultyUid'] ?? '') === $targetUid) {
                    $state['profiles'][$idx]['assignedFacultyName'] = $nextFullName;
                }
            }
            foreach ($state['modules'] as $idx => $mItem) {
                if (($mItem['assignedFacultyUid'] ?? '') === $targetUid) {
                    $state['modules'][$idx]['assignedFacultyName'] = $nextFullName;
                }
            }
            foreach ($state['assignments'] as $idx => $aItem) {
                if (($aItem['assignedFacultyUid'] ?? '') === $targetUid) {
                    $state['assignments'][$idx]['assignedFacultyName'] = $nextFullName;
                }
                if (($aItem['createdByUid'] ?? '') === $targetUid) {
                    $state['assignments'][$idx]['createdByName'] = $nextFullName;
                }
            }
        }

        $changed = true;

        return [
            'uid' => $updatedProfile['uid'],
            'fullName' => $updatedProfile['fullName'],
            'email' => $updatedProfile['email'],
            'role' => $nextRole,
            'degree' => $updatedProfile['degree'],
            'phoneNumber' => $updatedProfile['phoneNumber'],
            'internshipStatus' => $updatedProfile['internshipStatus'],
            'visiblePassword' => decrypt_credential_password($user['encryptedPassword'] ?? null),
            'createdAt' => $updatedProfile['createdAt'] ?? $now,
            'updatedAt' => $updatedProfile['updatedAt'],
        ];
    }, true);
    send_json(200, ['staff' => $staff]);
}

if ($method === 'DELETE' && preg_match('#^/api/super-admin/staff/([^/]+)$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($targetUid) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        if ($targetUid === $auth['uid']) {
            send_error(400, 'You cannot remove your own currently signed-in account.');
        }
        $targetUser = null;
        foreach ($state['users'] as $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $targetUser = $u;
                break;
            }
        }
        if (!$targetUser || !is_staff_role($targetUser['role'] ?? '')) {
            send_error(404, 'Faculty or Admin account not found.');
        }
        if (($targetUser['role'] ?? '') === 'super_admin') {
            $remaining = 0;
            foreach ($state['users'] as $u) {
                if (($u['uid'] ?? '') !== $targetUid && ($u['role'] ?? '') === 'super_admin') {
                    $prof = find_profile_by_uid($state, (string)$u['uid']);
                    if (!$prof || ($prof['internshipStatus'] ?? '') === 'Active') {
                        $remaining++;
                    }
                }
            }
            if ($remaining === 0) {
                send_error(400, 'At least one active Super Admin account must remain.');
            }
        }
        $state['users'] = array_values(array_filter($state['users'], fn($u) => ($u['uid'] ?? '') !== $targetUid));
        $state['profiles'] = array_values(array_filter($state['profiles'], fn($p) => ($p['uid'] ?? '') !== $targetUid));
        $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
        $state['passwordResetRequests'] = array_values(array_filter($requests, fn($r) => ($r['uid'] ?? '') !== $targetUid));
        foreach ($state['profiles'] as $idx => $p) {
            if (($p['assignedFacultyUid'] ?? '') === $targetUid) {
                unset($state['profiles'][$idx]['assignedFacultyUid'], $state['profiles'][$idx]['assignedFacultyName']);
            }
        }
        foreach ($state['modules'] as $idx => $mItem) {
            if (($mItem['assignedFacultyUid'] ?? '') === $targetUid) {
                unset($state['modules'][$idx]['assignedFacultyUid'], $state['modules'][$idx]['assignedFacultyName']);
            }
        }
        foreach ($state['assignments'] as $idx => $aItem) {
            if (($aItem['assignedFacultyUid'] ?? '') === $targetUid) {
                unset($state['assignments'][$idx]['assignedFacultyUid'], $state['assignments'][$idx]['assignedFacultyName']);
            }
        }
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/super-admin/students') {
    $body = read_json_body();
    $student = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid student email address.');
        }
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < 6) {
            send_error(400, 'Password must be at least 6 characters long.');
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'An account with this email already exists.');
            }
        }
        $allowedStatuses = ['Active', 'Completed', 'Suspended', 'Pending'];
        $internshipStatus = in_array($body['internshipStatus'] ?? '', $allowedStatuses, true)
            ? (string)$body['internshipStatus']
            : 'Active';
        $resolvedFaculty = resolve_staff_member($state, $body['assignedFacultyUid'] ?? null);
        $rawYear = is_numeric($body['graduationYear'] ?? null) ? (int)round((float)$body['graduationYear']) : 2026;
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : 2026;

        $uid = make_safe_id('stu');
        $now = now_iso();
        $programId = is_string($body['programId'] ?? null) && trim($body['programId']) !== ''
            ? substr(trim($body['programId']), 0, 120)
            : DEFAULT_PROGRAM_ID;

        $stuPhone = normalize_phone_number_input($body['phoneNumber'] ?? null, true);
        assert_unique_phone_number($state, $stuPhone);

        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => 'student',
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'encryptedPassword' => encrypt_credential_password($password),
            'createdAt' => $now,
        ];
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => normalize_bounded_string($body['fullName'] ?? '', 2, 120, 'Intern Candidate'),
            'email' => $email,
            'phoneNumber' => $stuPhone,
            'collegeName' => normalize_bounded_string($body['collegeName'] ?? '', 2, 160, 'Partner University'),
            'degree' => normalize_bounded_string($body['degree'] ?? '', 2, 120, 'B.Tech / B.Sc'),
            'graduationYear' => $graduationYear,
            'role' => 'student',
            'internshipStatus' => $internshipStatus,
            'programId' => $programId,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        if ($resolvedFaculty) {
            $profile['assignedFacultyUid'] = $resolvedFaculty['uid'];
            $profile['assignedFacultyName'] = $resolvedFaculty['fullName'];
        }
        $state['users'][] = $user;
        $state['profiles'][] = $profile;
        recalculate_leaderboard_entry($state, $uid);
        $changed = true;
        return $profile;
    }, true);
    send_json(201, ['student' => $student]);
}

if ($method === 'PUT' && preg_match('#^/api/super-admin/students/([^/]+)$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $body = read_json_body();
    $student = with_db(function (array &$state, bool &$changed) use ($targetUid, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $uIdx = -1;
        foreach ($state['users'] as $i => $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $uIdx = $i;
                break;
            }
        }
        $pIdx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $targetUid) {
                $pIdx = $i;
                break;
            }
        }
        if ($uIdx < 0 || $pIdx < 0) {
            send_error(404, 'Student account not found.');
        }
        $user = $state['users'][$uIdx];
        $profile = $state['profiles'][$pIdx];
        if (($user['role'] ?? '') !== 'student') {
            send_error(400, 'Target account is not a student.');
        }

        $nextEmail = $profile['email'];
        if (is_string($body['email'] ?? null) && trim($body['email']) !== '') {
            $normalized = normalize_email($body['email']);
            if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $normalized)) {
                send_error(400, 'Please enter a valid email address.');
            }
            if ($normalized !== $user['email']) {
                foreach ($state['users'] as $u) {
                    if (($u['email'] ?? '') === $normalized) {
                        send_error(409, 'Another account already uses this email address.');
                    }
                }
            }
            $nextEmail = $normalized;
            $user['email'] = $normalized;
        }

        if (is_string($body['newPassword'] ?? null) && strlen($body['newPassword']) > 0) {
            if (strlen($body['newPassword']) < 6) {
                send_error(400, 'New password must be at least 6 characters long.');
            }
            $user['passwordHash'] = password_hash($body['newPassword'], PASSWORD_DEFAULT);
            $user['encryptedPassword'] = encrypt_credential_password($body['newPassword']);
            mark_user_reset_requests_completed($state, $targetUid);
        }

        $allowedStatuses = ['Active', 'Completed', 'Suspended', 'Pending'];
        $nextStatus = in_array($body['internshipStatus'] ?? '', $allowedStatuses, true)
            ? (string)$body['internshipStatus']
            : ($profile['internshipStatus'] ?? 'Active');

        $rawYear = array_key_exists('graduationYear', $body) && is_numeric($body['graduationYear'])
            ? (int)round((float)$body['graduationYear'])
            : (int)($profile['graduationYear'] ?? 2026);
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : (int)($profile['graduationYear'] ?? 2026);

        $assignedFacultyUid = $profile['assignedFacultyUid'] ?? null;
        $assignedFacultyName = $profile['assignedFacultyName'] ?? null;
        if (array_key_exists('assignedFacultyUid', $body)) {
            $resolved = resolve_staff_member($state, $body['assignedFacultyUid']);
            $assignedFacultyUid = $resolved['uid'] ?? null;
            $assignedFacultyName = $resolved['fullName'] ?? null;
        }

        $nextPhone = $profile['phoneNumber'] ?? 'Not provided';
        if (array_key_exists('phoneNumber', $body)) {
            $nextPhone = normalize_phone_number_input($body['phoneNumber'], true);
            assert_unique_phone_number($state, $nextPhone, $targetUid);
        }

        $nextProfile = $profile;
        $nextProfile['fullName'] = array_key_exists('fullName', $body)
            ? normalize_bounded_string($body['fullName'], 2, 120, $profile['fullName'] ?? 'Intern Candidate')
            : ($profile['fullName'] ?? 'Intern Candidate');
        $nextProfile['email'] = $nextEmail;
        $nextProfile['phoneNumber'] = $nextPhone;
        $nextProfile['collegeName'] = array_key_exists('collegeName', $body)
            ? normalize_bounded_string($body['collegeName'], 2, 160, $profile['collegeName'] ?? 'Partner University')
            : ($profile['collegeName'] ?? 'Partner University');
        $nextProfile['degree'] = array_key_exists('degree', $body)
            ? normalize_bounded_string($body['degree'], 2, 120, $profile['degree'] ?? 'B.Tech / B.Sc')
            : ($profile['degree'] ?? 'B.Tech / B.Sc');
        $nextProfile['graduationYear'] = $graduationYear;
        $nextProfile['internshipStatus'] = $nextStatus;
        $nextProfile['programId'] = is_string($body['programId'] ?? null) && trim($body['programId']) !== ''
            ? substr(trim($body['programId']), 0, 120)
            : ($profile['programId'] ?? DEFAULT_PROGRAM_ID);
        $nextProfile['updatedAt'] = now_iso();

        if ($assignedFacultyUid) {
            $nextProfile['assignedFacultyUid'] = $assignedFacultyUid;
            $nextProfile['assignedFacultyName'] = $assignedFacultyName;
        } else {
            unset($nextProfile['assignedFacultyUid'], $nextProfile['assignedFacultyName']);
        }

        $state['users'][$uIdx] = $user;
        $state['profiles'][$pIdx] = $nextProfile;
        recalculate_leaderboard_entry($state, $targetUid);
        $changed = true;
        return $nextProfile;
    }, true);
    send_json(200, ['student' => $student]);
}

if ($method === 'DELETE' && preg_match('#^/api/super-admin/students/([^/]+)$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($targetUid) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $targetUser = null;
        foreach ($state['users'] as $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $targetUser = $u;
                break;
            }
        }
        if (!$targetUser || ($targetUser['role'] ?? '') !== 'student') {
            send_error(404, 'Student account not found.');
        }

        $state['users'] = array_values(array_filter($state['users'], fn($u) => ($u['uid'] ?? '') !== $targetUid));
        $state['profiles'] = array_values(array_filter($state['profiles'], fn($p) => ($p['uid'] ?? '') !== $targetUid));
        $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
        $state['passwordResetRequests'] = array_values(array_filter($requests, fn($r) => ($r['uid'] ?? '') !== $targetUid));
        $state['lessonProgress'] = array_values(array_filter($state['lessonProgress'], fn($lp) => ($lp['studentUid'] ?? '') !== $targetUid));
        $state['lessonNotes'] = array_values(array_filter($state['lessonNotes'], fn($ln) => ($ln['studentUid'] ?? '') !== $targetUid));
        $state['assignmentSubmissions'] = array_values(array_filter($state['assignmentSubmissions'], fn($s) => ($s['studentUid'] ?? '') !== $targetUid));
        $state['projectSubmissions'] = array_values(array_filter($state['projectSubmissions'], fn($s) => ($s['studentUid'] ?? '') !== $targetUid));
        $state['evaluations'] = array_values(array_filter($state['evaluations'], fn($e) => ($e['studentUid'] ?? '') !== $targetUid));
        $state['quizAttempts'] = array_values(array_filter($state['quizAttempts'], fn($qa) => ($qa['studentUid'] ?? '') !== $targetUid));
        $state['certificates'] = array_values(array_filter($state['certificates'], fn($c) => ($c['studentUid'] ?? '') !== $targetUid));
        $state['leaderboard'] = array_values(array_filter($state['leaderboard'], fn($l) => ($l['studentUid'] ?? '') !== $targetUid));
        foreach ($state['assignments'] as $idx => $a) {
            if (is_array($a['assignedStudentUids'] ?? null) && in_array($targetUid, $a['assignedStudentUids'], true)) {
                $state['assignments'][$idx]['assignedStudentUids'] = array_values(
                    array_filter($a['assignedStudentUids'], fn($id) => $id !== $targetUid)
                );
            }
        }
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'GET' && $uriPath === '/api/super-admin/credentials') {
    $payload = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $accounts = [];
        foreach ($state['users'] as $u) {
            $prof = find_profile_by_uid($state, (string)($u['uid'] ?? ''));
            $accounts[] = build_managed_account_summary($u, $prof);
        }
        $statusRank = static fn(string $s): int => match ($s) {
            'Pending' => 0,
            'Active' => 1,
            'Completed' => 2,
            default => 3,
        };
        $roleRank = static fn(string $r): int => match ($r) {
            'super_admin' => 0,
            'admin' => 1,
            default => 2,
        };
        usort($accounts, function ($a, $b) use ($statusRank, $roleRank) {
            $sDiff = $statusRank((string)$a['internshipStatus']) <=> $statusRank((string)$b['internshipStatus']);
            if ($sDiff !== 0) return $sDiff;
            $rDiff = $roleRank((string)$a['role']) <=> $roleRank((string)$b['role']);
            if ($rDiff !== 0) return $rDiff;
            return strcmp((string)$a['fullName'], (string)$b['fullName']);
        });

        $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
        $requests = array_map('sanitize_reset_request', $requests);
        usort($requests, fn($a, $b) => strcmp((string)($b['requestedAt'] ?? ''), (string)($a['requestedAt'] ?? '')));

        return [
            'accounts' => $accounts,
            'resetRequests' => array_values($requests),
        ];
    }, false);
    send_json(200, $payload);
}

if ($method === 'POST' && preg_match('#^/api/super-admin/approvals/([^/]+)/approve$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $account = with_db(function (array &$state, bool &$changed) use ($targetUid) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $user = null;
        foreach ($state['users'] as $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $user = $u;
                break;
            }
        }
        $pIdx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $targetUid) {
                $pIdx = $i;
                break;
            }
        }
        if (!$user || $pIdx < 0) {
            send_error(404, 'Account not found.');
        }
        $state['profiles'][$pIdx]['internshipStatus'] = 'Active';
        $state['profiles'][$pIdx]['updatedAt'] = now_iso();
        if (($user['role'] ?? '') === 'student') {
            recalculate_leaderboard_entry($state, $targetUid);
        }
        $changed = true;
        return build_managed_account_summary($user, $state['profiles'][$pIdx]);
    }, true);
    send_json(200, ['account' => $account]);
}

if ($method === 'POST' && preg_match('#^/api/super-admin/approvals/([^/]+)/decline$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $account = with_db(function (array &$state, bool &$changed) use ($targetUid) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        if ($targetUid === $auth['uid']) {
            send_error(400, 'You cannot suspend your own currently signed-in account.');
        }
        $user = null;
        foreach ($state['users'] as $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $user = $u;
                break;
            }
        }
        $pIdx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $targetUid) {
                $pIdx = $i;
                break;
            }
        }
        if (!$user || $pIdx < 0) {
            send_error(404, 'Account not found.');
        }
        if (($user['role'] ?? '') === 'super_admin' && ($state['profiles'][$pIdx]['internshipStatus'] ?? '') === 'Active') {
            $remaining = 0;
            foreach ($state['users'] as $u) {
                if (($u['uid'] ?? '') !== $targetUid && ($u['role'] ?? '') === 'super_admin') {
                    $prof = find_profile_by_uid($state, (string)$u['uid']);
                    if (!$prof || ($prof['internshipStatus'] ?? '') === 'Active') {
                        $remaining++;
                    }
                }
            }
            if ($remaining === 0) {
                send_error(400, 'At least one active Super Admin must remain.');
            }
        }
        $state['profiles'][$pIdx]['internshipStatus'] = 'Suspended';
        $state['profiles'][$pIdx]['updatedAt'] = now_iso();
        if (($user['role'] ?? '') === 'student') {
            recalculate_leaderboard_entry($state, $targetUid);
        }
        $changed = true;
        return build_managed_account_summary($user, $state['profiles'][$pIdx]);
    }, true);
    send_json(200, ['account' => $account]);
}

if ($method === 'POST' && preg_match('#^/api/super-admin/accounts/([^/]+)/regenerate-password$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $payload = with_db(function (array &$state, bool &$changed) use ($targetUid) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $uIdx = -1;
        foreach ($state['users'] as $i => $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $uIdx = $i;
                break;
            }
        }
        $profile = find_profile_by_uid($state, $targetUid);
        if ($uIdx < 0 || !$profile) {
            send_error(404, 'Account not found.');
        }
        $newPassword = generate_readable_password(12);
        $state['users'][$uIdx]['passwordHash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        $state['users'][$uIdx]['encryptedPassword'] = encrypt_credential_password($newPassword);
        clear_recovery_failures($state, ["uid:{$targetUid}", 'email:' . ($state['users'][$uIdx]['email'] ?? '')], $uIdx);
        mark_user_reset_requests_completed($state, $targetUid);
        $changed = true;
        return [
            'account' => build_managed_account_summary($state['users'][$uIdx], $profile),
            'newPassword' => $newPassword,
        ];
    }, true);
    send_json(200, $payload);
}

if ($method === 'PUT' && preg_match('#^/api/super-admin/accounts/([^/]+)/password$#', $uriPath, $m)) {
    $targetUid = urldecode($m[1]);
    $body = read_json_body();
    $payload = with_db(function (array &$state, bool &$changed) use ($targetUid, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $uIdx = -1;
        foreach ($state['users'] as $i => $u) {
            if (($u['uid'] ?? '') === $targetUid) {
                $uIdx = $i;
                break;
            }
        }
        $profile = find_profile_by_uid($state, $targetUid);
        if ($uIdx < 0 || !$profile) {
            send_error(404, 'Account not found.');
        }
        $user = $state['users'][$uIdx];
        $minLen = ($user['role'] ?? '') === 'student' ? 6 : 8;
        $newPassword = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';
        if (strlen($newPassword) < $minLen) {
            send_error(400, "Password must be at least {$minLen} characters long for this role.");
        }
        $state['users'][$uIdx]['passwordHash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        $state['users'][$uIdx]['encryptedPassword'] = encrypt_credential_password($newPassword);
        clear_recovery_failures($state, ["uid:{$targetUid}", 'email:' . ($user['email'] ?? '')], $uIdx);
        mark_user_reset_requests_completed($state, $targetUid);
        $changed = true;
        return [
            'account' => build_managed_account_summary($state['users'][$uIdx], $profile),
            'newPassword' => $newPassword,
        ];
    }, true);
    send_json(200, $payload);
}

if ($method === 'POST' && preg_match('#^/api/super-admin/password-resets/([^/]+)/issue-code$#', $uriPath, $m)) {
    $requestId = urldecode($m[1]);
    $outcome = with_db(function (array &$state, bool &$changed) use ($requestId) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        if (!isset($state['passwordResetRequests']) || !is_array($state['passwordResetRequests'])) {
            $state['passwordResetRequests'] = [];
        }
        $idx = -1;
        foreach ($state['passwordResetRequests'] as $i => $r) {
            if (($r['id'] ?? '') === $requestId) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Password reset request not found.');
        }
        $code = generate_reset_code();
        $expiresAt = gmdate('Y-m-d\TH:i:s.000\Z', time() + 30 * 60);
        $state['passwordResetRequests'][$idx]['status'] = 'Code Issued';
        $state['passwordResetRequests'][$idx]['resetCodeHash'] = password_hash($code, PASSWORD_DEFAULT);
        unset($state['passwordResetRequests'][$idx]['resetCode']);
        $state['passwordResetRequests'][$idx]['expiresAt'] = $expiresAt;
        $changed = true;
        return [
            'resetRequest' => sanitize_reset_request($state['passwordResetRequests'][$idx]),
            'issuedCode' => $code,
        ];
    }, true);

    $rr = $outcome['resetRequest'] ?? [];
    if (is_array($rr) && !empty($rr['email']) && !empty($outcome['issuedCode'])) {
        $rRole = (string)($rr['role'] ?? 'student');
        $rLabel = $rRole === 'super_admin' ? 'Super Admin' : ($rRole === 'admin' ? 'Faculty / Admin' : 'Student');
        @send_password_reset_code_email(
            (string)$rr['email'],
            (string)($rr['fullName'] ?? 'Portal User'),
            (string)$outcome['issuedCode'],
            $rLabel
        );
    }

    send_json(200, $outcome);
}

if ($method === 'DELETE' && preg_match('#^/api/super-admin/password-resets/([^/]+)$#', $uriPath, $m)) {
    $requestId = urldecode($m[1]);
    with_db(function (array &$state, bool &$changed) use ($requestId) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $requests = is_array($state['passwordResetRequests'] ?? null) ? $state['passwordResetRequests'] : [];
        $state['passwordResetRequests'] = array_values(array_filter($requests, fn($r) => ($r['id'] ?? '') !== $requestId));
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/super-admin/modules/([^/]+)/faculty$#', $uriPath, $m)) {
    $moduleId = urldecode($m[1]);
    $body = read_json_body();
    $module = with_db(function (array &$state, bool &$changed) use ($moduleId, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $idx = -1;
        foreach ($state['modules'] as $i => $mod) {
            if (($mod['id'] ?? '') === $moduleId) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Module not found.');
        }
        $resolved = resolve_staff_member($state, is_string($body['facultyUid'] ?? null) ? $body['facultyUid'] : '');
        $next = $state['modules'][$idx];
        $next['updatedAt'] = now_iso();
        if ($resolved) {
            $next['assignedFacultyUid'] = $resolved['uid'];
            $next['assignedFacultyName'] = $resolved['fullName'];
        } else {
            unset($next['assignedFacultyUid'], $next['assignedFacultyName']);
        }
        $state['modules'][$idx] = $next;
        $changed = true;
        return $next;
    }, true);
    send_json(200, ['module' => $module]);
}

if ($method === 'PUT' && preg_match('#^/api/super-admin/assignments/([^/]+)/faculty$#', $uriPath, $m)) {
    $assignmentId = urldecode($m[1]);
    $body = read_json_body();
    $assignment = with_db(function (array &$state, bool &$changed) use ($assignmentId, $body) {
        $auth = require_auth_user($state, $changed);
        require_super_admin_user($auth);
        $idx = -1;
        foreach ($state['assignments'] as $i => $asgn) {
            if (($asgn['id'] ?? '') === $assignmentId) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Assignment not found.');
        }
        $resolved = resolve_staff_member($state, is_string($body['facultyUid'] ?? null) ? $body['facultyUid'] : '');
        $next = $state['assignments'][$idx];
        $next['updatedAt'] = now_iso();
        if ($resolved) {
            $next['assignedFacultyUid'] = $resolved['uid'];
            $next['assignedFacultyName'] = $resolved['fullName'];
        } else {
            unset($next['assignedFacultyUid'], $next['assignedFacultyName']);
        }
        $state['assignments'][$idx] = $next;
        $changed = true;
        return $next;
    }, true);
    send_json(200, ['assignment' => $assignment]);
}

send_error(404, 'API route not found');
