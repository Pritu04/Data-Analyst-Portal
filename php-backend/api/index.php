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

        $changed = false;
        $result = $callback($state, $changed);

        if ($write || $needsSeed || $changed) {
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
        'isActive' => ($profile['internshipStatus'] ?? 'Active') !== 'Suspended',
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

function ensure_demo_student_account(array &$state): array
{
    $demoUid = 'demo_student_01';
    $demoEmail = 'demo.student@datacraft.academy';
    $now = now_iso();
    $changed = false;

    $user = null;
    foreach ($state['users'] as $u) {
        if (($u['uid'] ?? '') === $demoUid) {
            $user = $u;
            break;
        }
    }
    if (!$user) {
        $user = [
            'uid' => $demoUid,
            'email' => $demoEmail,
            'role' => 'student',
            'passwordHash' => password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT),
            'isDemo' => true,
            'createdAt' => $now,
        ];
        $state['users'][] = $user;
        $changed = true;
    }

    $profile = null;
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') === $demoUid) {
            $profile = $p;
            break;
        }
    }
    if (!$profile) {
        $profile = [
            'id' => $demoUid,
            'uid' => $demoUid,
            'fullName' => 'Aarav Sharma (Demo)',
            'email' => $demoEmail,
            'phoneNumber' => '+91 98765 01010',
            'collegeName' => 'Pune Institute of Technology',
            'degree' => 'B.Tech Data Science',
            'graduationYear' => 2026,
            'role' => 'student',
            'internshipStatus' => 'Active',
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        $state['profiles'][] = $profile;
        $changed = true;
    }

    $hasProgress = false;
    foreach ($state['lessonProgress'] as $lp) {
        if (($lp['studentUid'] ?? '') === $demoUid) {
            $hasProgress = true;
            break;
        }
    }
    if (!$hasProgress) {
        $samplePrefixes = ['excel_mod_', 'sql_mod_', 'stats_mod_', 'pbi_mod_'];
        foreach ($samplePrefixes as $prefix) {
            foreach ($state['lessons'] as $l) {
                if (!empty($l['isPublished']) && str_starts_with((string)($l['moduleId'] ?? ''), $prefix)) {
                    $state['lessonProgress'][] = [
                        'id' => "{$demoUid}_{$l['id']}",
                        'studentUid' => $demoUid,
                        'lessonId' => $l['id'],
                        'moduleId' => $l['moduleId'],
                        'completed' => true,
                        'completedAt' => $now,
                        'updatedAt' => $now,
                    ];
                    break;
                }
            }
        }
        recalculate_leaderboard_entry($state, $demoUid);
        $changed = true;
    }

    return ['user' => $user, 'profile' => $profile, 'changed' => $changed];
}

function ensure_demo_admin_account(array &$state): array
{
    $adminUid = 'demo_admin_01';
    $adminEmail = 'demo.admin@datacraft.academy';
    $now = now_iso();
    $changed = false;

    $adminUser = null;
    foreach ($state['users'] as $u) {
        if (($u['uid'] ?? '') === $adminUid) {
            $adminUser = $u;
            break;
        }
    }
    if (!$adminUser) {
        $adminUser = [
            'uid' => $adminUid,
            'email' => $adminEmail,
            'role' => 'admin',
            'passwordHash' => password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT),
            'isDemo' => true,
            'createdAt' => $now,
        ];
        $state['users'][] = $adminUser;
        $changed = true;
    }

    $adminProfile = null;
    foreach ($state['profiles'] as $p) {
        if (($p['uid'] ?? '') === $adminUid) {
            $adminProfile = $p;
            break;
        }
    }
    if (!$adminProfile) {
        $adminProfile = [
            'id' => $adminUid,
            'uid' => $adminUid,
            'fullName' => 'Program Director (Demo)',
            'email' => $adminEmail,
            'phoneNumber' => 'Not provided',
            'collegeName' => 'DataCraft Analytics Academy',
            'degree' => 'Program Administrator',
            'graduationYear' => 2026,
            'role' => 'admin',
            'internshipStatus' => 'Active',
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        $state['profiles'][] = $adminProfile;
        $changed = true;
    }

    return ['user' => $adminUser, 'profile' => $adminProfile, 'changed' => $changed];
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

    $students = $isAdmin
        ? array_values(array_filter($state['profiles'], fn($p) => ($p['role'] ?? '') === 'student'))
        : [];

    $leaderboard = $isAdmin
        ? array_values($state['leaderboard'])
        : array_values(array_filter($state['leaderboard'], fn($e) => ($e['isActive'] ?? true) !== false));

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
    if (!$user && $parsed['uid'] === 'demo_student_01' && $parsed['role'] === 'student') {
        $demo = ensure_demo_student_account($state);
        if ($demo['changed']) $changed = true;
        $user = $demo['user'];
    } elseif (!$user && $parsed['uid'] === 'demo_admin_01' && $parsed['role'] === 'admin') {
        $demoAdmin = ensure_demo_admin_account($state);
        if ($demoAdmin['changed']) $changed = true;
        $user = $demoAdmin['user'];
    }
    if (!$user || ($user['role'] ?? '') !== $parsed['role']) {
        send_error(401, 'Unauthorized: Invalid or expired session');
    }
    return $parsed;
}

function require_admin_user(array $authUser): void
{
    if (($authUser['role'] ?? '') !== 'admin') {
        send_error(403, 'Forbidden: Administrator privileges required');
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

function is_demo_disabled(): bool
{
    $val = cfg('DISABLE_DEMO_LOGIN', false);
    return $val === true || $val === 'true' || $val === '1';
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
    $status = with_db(function (array $state) {
        $adminClaimed = false;
        foreach ($state['users'] as $u) {
            if (($u['role'] ?? '') === 'admin' && empty($u['isDemo'])) {
                $adminClaimed = true;
                break;
            }
        }
        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        return [
            'adminClaimed' => $adminClaimed,
            'envAdminConfigured' => strlen($envPass) >= 6,
            'demoAdminEnabled' => !is_demo_disabled(),
        ];
    }, false);
    send_json(200, $status);
}

if ($method === 'POST' && $uriPath === '/api/auth/register') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please enter a valid email address.');
        }
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < 6) {
            send_error(400, 'Password must be at least 6 characters long.');
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'An account with this email already exists. Please sign in instead.');
            }
        }

        $uid = make_safe_id('stu');
        $now = now_iso();
        $rawYear = is_numeric($body['graduationYear'] ?? null) ? (int)round((float)$body['graduationYear']) : 2026;
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : 2026;

        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => 'student',
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'createdAt' => $now,
        ];
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => normalize_bounded_string($body['fullName'] ?? '', 2, 120, 'Intern Candidate'),
            'email' => $email,
            'phoneNumber' => normalize_bounded_string($body['phoneNumber'] ?? '', 5, 30, 'Not provided'),
            'collegeName' => normalize_bounded_string($body['collegeName'] ?? '', 2, 160, 'Partner University'),
            'degree' => normalize_bounded_string($body['degree'] ?? '', 2, 120, 'B.Tech / B.Sc'),
            'graduationYear' => $graduationYear,
            'role' => 'student',
            'internshipStatus' => 'Active',
            'programId' => DEFAULT_PROGRAM_ID,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];

        $state['users'][] = $user;
        $state['profiles'][] = $profile;
        recalculate_leaderboard_entry($state, $uid);
        $changed = true;

        return [
            'token' => sign_session_token($user),
            'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
            'profile' => $profile,
        ];
    }, true);
    send_json(201, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/admin-setup') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        foreach ($state['users'] as $u) {
            if (($u['role'] ?? '') === 'admin' && empty($u['isDemo'])) {
                send_error(403, 'Administrator account has already been configured. Please sign in.');
            }
        }
        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        if (strlen($envPass) >= 6) {
            send_error(403, 'Administrator access is managed by environment passcode. Use Admin Login to sign in.');
        }

        $email = normalize_email((string)($body['email'] ?? ''));
        if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            send_error(400, 'Please provide a valid administrator email address.');
        }
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (strlen($password) < 8) {
            send_error(400, 'Administrator password must be at least 8 characters long.');
        }
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                send_error(409, 'This email is already registered as a student account.');
            }
        }

        $uid = make_safe_id('admin');
        $now = now_iso();
        $user = [
            'uid' => $uid,
            'email' => $email,
            'role' => 'admin',
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'createdAt' => $now,
        ];
        $profile = [
            'id' => $uid,
            'uid' => $uid,
            'fullName' => normalize_bounded_string($body['fullName'] ?? '', 2, 120, 'Program Administrator'),
            'email' => $email,
            'phoneNumber' => 'Not provided',
            'collegeName' => 'DataCraft Analytics Academy',
            'degree' => 'Program Director',
            'graduationYear' => 2026,
            'role' => 'admin',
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
            'profile' => $profile,
        ];
    }, true);
    send_json(201, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/login') {
    $body = read_json_body();
    $result = with_db(function (array &$state, bool &$changed) use ($body) {
        $email = normalize_email((string)($body['email'] ?? ''));
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        $expectedRole = ($body['expectedRole'] ?? '') === 'admin'
            ? 'admin'
            : (($body['expectedRole'] ?? '') === 'student' ? 'student' : null);

        if ($email === '' || $password === '') {
            send_error(400, 'Email and password are required.');
        }

        $envPass = trim((string)cfg('ADMIN_PASSCODE', ''));
        $envAdminEmail = cfg('ADMIN_EMAIL', '') !== '' ? normalize_email((string)cfg('ADMIN_EMAIL', '')) : '';

        if (
            $expectedRole === 'admin' &&
            strlen($envPass) >= 6 &&
            hash_equals(hash('sha256', $password, true), hash('sha256', $envPass, true)) &&
            ($envAdminEmail === '' || $email === $envAdminEmail)
        ) {
            $user = null;
            foreach ($state['users'] as $u) {
                if (($u['email'] ?? '') === $email) {
                    $user = $u;
                    break;
                }
            }
            if ($user && ($user['role'] ?? '') !== 'admin') {
                send_error(403, 'This email belongs to a student account.');
            }
            if (!$user) {
                $uid = make_safe_id('admin');
                $now = now_iso();
                $user = [
                    'uid' => $uid,
                    'email' => $email,
                    'role' => 'admin',
                    'passwordHash' => password_hash($envPass, PASSWORD_DEFAULT),
                    'createdAt' => $now,
                ];
                $profile = [
                    'id' => $uid,
                    'uid' => $uid,
                    'fullName' => 'Program Administrator',
                    'email' => $email,
                    'phoneNumber' => 'Not provided',
                    'collegeName' => 'DataCraft Analytics Academy',
                    'degree' => 'Program Director',
                    'graduationYear' => 2026,
                    'role' => 'admin',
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
            return [
                'token' => sign_session_token($user),
                'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
                'profile' => $profile,
            ];
        }

        $user = null;
        foreach ($state['users'] as $u) {
            if (($u['email'] ?? '') === $email) {
                $user = $u;
                break;
            }
        }
        if (!$user || !password_verify($password, (string)($user['passwordHash'] ?? ''))) {
            send_error(401, 'Invalid email or password.');
        }

        if ($expectedRole !== null && ($user['role'] ?? '') !== $expectedRole) {
            send_error(
                403,
                $expectedRole === 'admin'
                    ? 'This account does not have administrator privileges. Please use Student Sign In.'
                    : 'This account is an administrator account. Please use the Admin Login tab.'
            );
        }

        $profile = find_profile_by_uid($state, $user['uid']);
        if (!$profile) {
            send_error(404, 'Account profile not found.');
        }

        return [
            'token' => sign_session_token($user),
            'user' => ['uid' => $user['uid'], 'email' => $user['email'], 'role' => $user['role']],
            'profile' => $profile,
        ];
    }, true);
    send_json(200, $result);
}

if ($method === 'POST' && $uriPath === '/api/auth/demo-login') {
    $body = read_json_body();
    $role = ($body['role'] ?? '') === 'admin' ? 'admin' : (($body['role'] ?? '') === 'student' ? 'student' : null);
    if ($role === null) {
        send_error(400, 'Please specify role: student or admin.');
    }
    if (is_demo_disabled()) {
        send_error(403, 'Demo sign-in is disabled in this environment.');
    }
    $result = with_db(function (array &$state, bool &$changed) use ($role) {
        $demoStudent = ensure_demo_student_account($state);
        if ($demoStudent['changed']) $changed = true;
        if ($role === 'student') {
            return [
                'token' => sign_session_token($demoStudent['user']),
                'user' => [
                    'uid' => $demoStudent['user']['uid'],
                    'email' => $demoStudent['user']['email'],
                    'role' => $demoStudent['user']['role'],
                ],
                'profile' => $demoStudent['profile'],
            ];
        }
        $demoAdmin = ensure_demo_admin_account($state);
        if ($demoAdmin['changed']) $changed = true;
        return [
            'token' => sign_session_token($demoAdmin['user']),
            'user' => [
                'uid' => $demoAdmin['user']['uid'],
                'email' => $demoAdmin['user']['email'],
                'role' => $demoAdmin['user']['role'],
            ],
            'profile' => $demoAdmin['profile'],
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
        return [
            'user' => ['uid' => $auth['uid'], 'email' => $auth['email'], 'role' => $auth['role']],
            'profile' => $profile,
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
        return build_bootstrap_data($state, $auth['uid'], $auth['role'] === 'admin');
    }, false);
    send_json(200, $data);
}

if ($method === 'PUT' && $uriPath === '/api/profile') {
    $body = read_json_body();
    $profile = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        $idx = -1;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $auth['uid']) {
                $idx = $i;
                break;
            }
        }
        if ($idx < 0) {
            send_error(404, 'Profile not found.');
        }

        $rawYear = is_numeric($body['graduationYear'] ?? null) ? (int)round((float)$body['graduationYear']) : 2026;
        $graduationYear = ($rawYear >= 2000 && $rawYear <= 2040) ? $rawYear : 2026;
        $cleanName = normalize_bounded_string($body['fullName'] ?? '', 2, 120, 'Intern Candidate');

        $state['profiles'][$idx] = array_merge($state['profiles'][$idx], [
            'fullName' => $cleanName,
            'phoneNumber' => normalize_bounded_string($body['phoneNumber'] ?? '', 5, 30, 'Not provided'),
            'collegeName' => normalize_bounded_string($body['collegeName'] ?? '', 2, 160, 'Partner University'),
            'degree' => normalize_bounded_string($body['degree'] ?? '', 2, 120, 'B.Tech / B.Sc'),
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
        return $state['profiles'][$idx];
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

        $record = [
            'id' => $id,
            'assignmentId' => $assignment['id'],
            'studentUid' => $auth['uid'],
            'studentName' => normalize_bounded_string($studentName, 2, 120, 'Intern Candidate'),
            'status' => $safeStatus,
            'fileName' => normalize_bounded_string($body['fileName'] ?? '', 0, 200, ''),
            'fileUrl' => sanitize_safe_url($body['fileUrl'] ?? ''),
            'fileType' => normalize_bounded_string($body['fileType'] ?? '', 0, 80, ''),
            'fileSize' => max(0, (int)($body['fileSize'] ?? 0)),
            'notes' => normalize_bounded_string($body['notes'] ?? '', 0, 2000, ''),
            'submittedAt' => $existingIdx >= 0 ? ($state['assignmentSubmissions'][$existingIdx]['submittedAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];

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
        $found = false;
        foreach ($state['profiles'] as $i => $p) {
            if (($p['uid'] ?? '') === $studentUid) {
                $state['profiles'][$i]['internshipStatus'] = $status;
                $state['profiles'][$i]['updatedAt'] = now_iso();
                $found = true;
                break;
            }
        }
        if (!$found) {
            send_error(404, 'Student profile not found.');
        }
        recalculate_leaderboard_entry($state, $studentUid);
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/programs') {
    $body = read_json_body();
    $saved = with_db(function (array &$state, bool &$changed) use ($body) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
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
            'createdAt' => $idx >= 0 ? ($state['modules'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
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

        $record = [
            'id' => $id,
            'title' => normalize_bounded_string($body['title'] ?? '', 1, 180, 'Assignment'),
            'instructions' => normalize_bounded_string($body['instructions'] ?? '', 0, 6000, ''),
            'moduleId' => (string)($body['moduleId'] ?? ''),
            'weekNumber' => (int)($body['weekNumber'] ?? 1) ?: 1,
            'dueDate' => normalize_bounded_string($body['dueDate'] ?? '', 0, 40, ''),
            'maxMarks' => (int)($body['maxMarks'] ?? 100) ?: 100,
            'tasks' => array_values($tasks),
            'submissionsEnabled' => !empty($body['submissionsEnabled']),
            'assignedToAll' => !empty($body['assignedToAll']),
            'assignedStudentUids' => $assignedUids,
            'isPublished' => !empty($body['isPublished']),
            'createdAt' => $idx >= 0 ? ($state['assignments'][$idx]['createdAt'] ?? $now) : $now,
            'updatedAt' => $now,
        ];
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
                    $state['assignmentSubmissions'][$i]['status'] = $decision;
                    $state['assignmentSubmissions'][$i]['updatedAt'] = $now;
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
        $state['certificates'][$idx]['status'] = ($body['status'] ?? '') === 'Revoked' ? 'Revoked' : 'Issued';
        $changed = true;
    }, true);
    send_json(200, ['ok' => true]);
}

if ($method === 'POST' && $uriPath === '/api/admin/seed') {
    $result = with_db(function (array &$state, bool &$changed) {
        $auth = require_auth_user($state, $changed);
        require_admin_user($auth);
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

send_error(404, 'API route not found');
