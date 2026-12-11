<?php
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierAuthentification();
require_once __DIR__ . '/../services/CalculResultats.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    repondreErreur("Méthode non autorisée.", 405);
}
$donnees = json_decode(file_get_contents('php://input'), true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($donnees)) {
    repondreErreur("Format JSON incorrect.", 400);
}
if (!isset($donnees['eleves']) || !is_array($donnees['eleves']) || $donnees['eleves'] === []) {
    repondreErreur("Un tableau d'élèves non vide est requis.", 400);
}
try {
    $resultats = calculer_resultats_classe($donnees['eleves']);
    repondreSucces(['resultats_classe' => classerEleves($resultats)]);
} catch (InvalidArgumentException $e) {
    repondreErreur("Impossible de calculer les résultats de la classe.", 422, ['erreur' => $e->getMessage()]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
