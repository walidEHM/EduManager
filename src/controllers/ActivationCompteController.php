<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Utilisateur.php';
require_once __DIR__ . '/../utils/Reponse.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    repondreErreur("Méthode non autorisée.", 405);
}
try {
    $donnees = json_decode(file_get_contents('php://input'), true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($donnees)) {
        repondreErreur("Données JSON invalides.", 400);
    }
    if (!isset($donnees['token'], $donnees['mot_de_passe']) || !is_string($donnees['token']) || !is_string($donnees['mot_de_passe'])) {
        repondreErreur("Le jeton et le mot de passe sont obligatoires.", 400);
    }
    $jeton = trim($donnees['token']);
    $motDePasse = $donnees['mot_de_passe'];
    if (!preg_match('/^[a-f0-9]{64}$/i', $jeton)) {
        repondreErreur("Lien d'invitation invalide.", 400);
    }
    if (preg_match_all('/./us', $motDePasse, $caracteres) === false) {
        repondreErreur("Le mot de passe contient des caractères invalides.", 400);
    }
    $longueur = count($caracteres[0]);
    if ($longueur < 8 || $longueur > 128) {
        repondreErreur("Le mot de passe doit contenir entre 8 et 128 caractères.", 400);
    }
    $jetonHash = hash('sha256', $jeton);
    $modele = new Utilisateur($pdo);
    $invitation = $modele->obtenirInvitationValide($jetonHash);
    if (!$invitation) {
        repondreErreur("Cette invitation est invalide ou a expiré.", 400);
    }
    $motDePasseHash = password_hash($motDePasse, PASSWORD_DEFAULT);
    if ($motDePasseHash === false) {
        throw new RuntimeException("Échec du hachage du mot de passe.");
    }
    if (!$modele->activerCompte((int) $invitation['id'], $jetonHash, $motDePasseHash)) {
        repondreErreur("L'activation a échoué. Le lien est peut-être expiré ou déjà utilisé.", 400);
    }
    repondreSucces(['message' => 'Votre compte a été activé avec succès.']);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue lors de l'activation du compte.", 500);
}
