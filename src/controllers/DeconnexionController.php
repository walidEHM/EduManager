<?php
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Session.php';
demarrerSessionSecurisee();
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $parametres = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        [
            'expires' => time() - 42000,
            'path' => $parametres['path'],
            'domain' => $parametres['domain'],
            'secure' => $parametres['secure'],
            'httponly' => $parametres['httponly'],
            'samesite' => $parametres['samesite'] ?? 'Lax'
        ]
    );
}
if (!session_destroy()) {
    error_log("Échec de la destruction de la session.");
    repondreErreur(
        "Impossible de terminer la session.",
        500
    );
}
repondreSucces([
    'message' => 'Déconnexion réussie.'
]);
