<?php
/**
 * Hostinger PHP/HTML Portal Configuration
 *
 * You can edit these values after extracting dist-hostinger.zip into your
 * Hostinger subdomain folder (e.g. public_html/portal/api/config.php),
 * or configure matching environment variables in Hostinger hPanel.
 */
return [
    // Optional fixed Super Admin fallback credentials (min 6 chars passcode).
    // Leave empty to register the primary Super Admin directly in the portal UI.
    'ADMIN_EMAIL' => '',
    'ADMIN_PASSCODE' => '',

    // Optional 32+ char HMAC signing secret & credential vault key.
    // If empty, a 64-char secret is auto-generated in data/.session-secret.
    'SESSION_SECRET' => '',

    // Optional SMTP settings for verification code emails (e.g. smtp.hostinger.com).
    // When empty, PHP falls back to built-in mail() using no-reply@<your-domain>.
    'SMTP_HOST' => '',
    'SMTP_PORT' => 465,
    'SMTP_SECURE' => 'ssl', // 'ssl' (port 465) or 'tls' (port 587)
    'SMTP_USER' => '',
    'SMTP_PASS' => '',
    'SMTP_FROM' => '',

    // Writable storage directories (blocked from direct web access via .htaccess).
    'DATA_DIR' => __DIR__ . '/../data',
    'UPLOADS_DIR' => __DIR__ . '/../uploads',
];
