<?php
/**
 * Hostinger PHP/HTML Portal Configuration
 *
 * You can edit these values after uploading to public_html/api/config.php,
 * or configure matching environment variables in Hostinger hPanel.
 */
return [
    // Optional fixed admin login credentials (min 6 chars passcode).
    // Leave empty to claim the first admin account directly in the portal UI.
    'ADMIN_EMAIL' => '',
    'ADMIN_PASSCODE' => '',

    // Set to true in production to hide quick Student/Admin Demo buttons.
    'DISABLE_DEMO_LOGIN' => false,

    // Optional 32+ char HMAC signing secret. If empty, one is auto-generated in data/.session-secret.
    'SESSION_SECRET' => '',

    // Writable storage directories (blocked from direct web access via .htaccess).
    'DATA_DIR' => __DIR__ . '/../data',
    'UPLOADS_DIR' => __DIR__ . '/../uploads',
];
