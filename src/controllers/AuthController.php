<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Utilisateur.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Session.php';
try {
    demarrerSessionSecurisee();
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        repondreErreur("Méthode non autorisée.", 405);
    }
    $contenu = file_get_contents("php://input");
    $donnees = json_decode($contenu, true);
    if (!is_array($donnees)) {
        repondreErreur("Données JSON invalides.", 400);
    }
    if (
        !isset($donnees['email'], $donnees['mot_de_passe']) ||
        !is_string($donnees['email']) ||
        !is_string($donnees['mot_de_passe'])
    ) {
        repondreErreur(
            "L'adresse e-mail et le mot de passe sont obligatoires.",
            400
        );
    }
    $email = trim($donnees['email']);
    $motDePasse = $donnees['mot_de_passe'];
    if ($email === '' || $motDePasse === '') {
        repondreErreur("Veuillez renseigner tous les champs.", 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        repondreErreur("Adresse e-mail invalide.", 400);
    }
    $modeleUtilisateur = new Utilisateur($pdo);
    $utilisateur = $modeleUtilisateur->obtenirPourAuthentification($email);
    if (!$utilisateur) {
        repondreErreur(
            "Adresse e-mail ou mot de passe incorrect.",
            401
        );
    }
    if (empty($utilisateur['mot_de_passe']) || !password_verify($motDePasse, $utilisateur['mot_de_passe'])) {
        repondreErreur("Adresse e-mail ou mot de passe incorrect.", 401);
    }
    $statut = $utilisateur['statut'] ?? null;
    if ($statut === 'en_attente') {
        repondreErreur("Votre compte n'est pas encore activé. Veuillez utiliser le lien reçu par e-mail.", 403);
    }
    if ($statut !== 'actif') {
        repondreErreur('Votre compte est désactivé ou indisponible.', 403);
    }
    if (!session_regenerate_id(true)) {
        throw new RuntimeException(
            "Impossible de renouveler la session."
        );
    }
    $qProfil = $pdo->prepare("SELECT r.libelle AS role,COALESCE(p.nom,e.nom,pa.nom,u.nom) AS nom,COALESCE(p.prenom,e.prenom,pa.prenom,u.prenom) AS prenom FROM utilisateur u JOIN role r ON r.id=u.id_role LEFT JOIN professeur p ON p.id=u.id_professeur LEFT JOIN eleve e ON e.id=u.id_eleve LEFT JOIN parent pa ON pa.id=u.id_parent WHERE u.id=:id");
    $qProfil->execute(['id' => $utilisateur['id']]);
    $profil = $qProfil->fetch(PDO::FETCH_ASSOC) ?: [];
    $_SESSION['utilisateur'] = [
        'id' => (int) $utilisateur['id'],
        'email' => $utilisateur['email'],
        'id_role' => (int) $utilisateur['id_role'],
        'id_eleve' => $utilisateur['id_eleve'] !== null
            ? (int) $utilisateur['id_eleve']
            : null,
        'id_professeur' => $utilisateur['id_professeur'] !== null ? (int) $utilisateur['id_professeur'] : null,
        'id_parent' => isset($utilisateur['id_parent']) && $utilisateur['id_parent'] !== null ? (int) $utilisateur['id_parent'] : null,
        'role' => $profil['role'] ?? '',
        'nom' => $profil['nom'] ?? '',
        'prenom' => $profil['prenom'] ?? ''
    ];
    repondreSucces([
        'message' => 'Connexion réussie.',
        'utilisateur' => $_SESSION['utilisateur']
    ]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur(
        "Une erreur est survenue lors de la connexion.",
        500
    );
}
