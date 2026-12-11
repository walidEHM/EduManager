<?php
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierAuthentification();
require_once __DIR__ . '/../services/CalculMoyenne.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    repondreErreur("Méthode non autorisée.", 405);
}
$donnees = json_decode(file_get_contents('php://input'), true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($donnees)) {
    repondreErreur("Format JSON incorrect.", 400);
}
if (!isset($donnees['notes']) || !is_array($donnees['notes']) || $donnees['notes'] === []) {
    repondreErreur("Un tableau de notes non vide est requis.", 400);
}
try {
    repondreSucces(['moyenne' => calculerMoyenne($donnees['notes'])]);
} catch (InvalidArgumentException $e) {
    repondreErreur("Impossible de calculer la moyenne.", 422, ['notes' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
