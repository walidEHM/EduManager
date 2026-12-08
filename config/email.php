<?php
return [
    'host' => getenv('SMTP_HOST') ?: 'smtp.gmail.com',
    'port' => (int)(getenv('SMTP_PORT') ?: 587),
    'encryption' => getenv('SMTP_ENCRYPTION') ?: 'tls',
    'username' => getenv('SMTP_USERNAME') ?: 'warrenpeace4487@gmail.com',
    'password' => getenv('SMTP_PASSWORD') ?: 'wvlx loiv bvbx jkmr',
    'from_email' => getenv('SMTP_FROM_EMAIL') ?: (getenv('SMTP_USERNAME') ?: 'warrenpeace4487@gmail.com'),
    'from_name' => getenv('SMTP_FROM_NAME') ?: 'Administration scolaire',
    'activation_url' => getenv('ACTIVATION_URL') ?: 'http://localhost:5173/activation-compte'
];
