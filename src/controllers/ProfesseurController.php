<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Professeur.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole([ROLE_ADMIN]);
$professeur = new Professeur($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
$obtenirDonnees = static function (): array {
    $donnees = json_decode(file_get_contents('php://input'), true);
    if (!is_array($donnees)) {
        repondreErreur("Données JSON invalides.", 400);
    }
    return $donnees;
};
$validerIdentifiant = static function (mixed $valeur): int {
    if (!is_string($valeur) && !is_int($valeur)) {
        repondreErreur("Identifiant invalide.", 400);
    }
    $id = filter_var($valeur, FILTER_VALIDATE_INT);
    if ($id === false || $id <= 0) {
        repondreErreur("Identifiant invalide.", 400);
    }
    return $id;
};
$validerChampsProfesseur = static function (array $donnees): array {
    foreach (['nom', 'prenom', 'email', 'telephone'] as $champ) {
        if (
            !isset($donnees[$champ]) ||
            !is_string($donnees[$champ]) ||
            trim($donnees[$champ]) === ''
        ) {
            repondreErreur("Le champ $champ est obligatoire.", 400);
        }
    }
    $nom = trim($donnees['nom']);
    $prenom = trim($donnees['prenom']);
    $email = trim($donnees['email']);
    $telephone = trim($donnees['telephone']);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        repondreErreur("Adresse e-mail invalide.", 400);
    }
    return [
        'nom' => $nom,
        'prenom' => $prenom,
        'email' => $email,
        'telephone' => $telephone
    ];
};
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                $resultat = $professeur->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Professeur introuvable.", 404);
                }
                repondreSucces($resultat);
            }
            repondreSucces($professeur->obtenirTous());
        case 'POST':
            $donnees = $validerChampsProfesseur($obtenirDonnees());
            $id = $professeur->ajouter(
                $donnees['nom'],
                $donnees['prenom'],
                $donnees['email'],
                $donnees['telephone']
            );
            repondreSucces([
                'id' => $id,
                'message' => 'Professeur ajouté avec succès.'
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($_GET['id'] ?? null);
            if (!$professeur->obtenirParId($id)) {
                repondreErreur("Professeur introuvable.", 404);
            }
            $donnees = $validerChampsProfesseur($obtenirDonnees());
            if (!$professeur->modifier(
                $id,
                $donnees['nom'],
                $donnees['prenom'],
                $donnees['email'],
                $donnees['telephone']
            )) {
                repondreErreur(
                    "Impossible de modifier le professeur.",
                    500
                );
            }
            repondreSucces([
                'message' => 'Professeur modifié avec succès.'
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? null);
            if (!$professeur->obtenirParId($id)) {
                repondreErreur("Professeur introuvable.", 404);
            }
            if (!$professeur->supprimer($id)) {
                repondreErreur(
                    "Impossible de supprimer le professeur.",
                    500
                );
            }
            repondreSucces([
                'message' => 'Professeur supprimé avec succès.'
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible d'effectuer cette opération : ce professeur est probablement lié à des affectations ou à un compte utilisateur.",
            409
        );
    }
    repondreErreur(
        "Une erreur liée à la base de données est survenue.",
        500
    );
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur(
        "Une erreur interne est survenue.",
        500
    );
}
