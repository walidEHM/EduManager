<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Role.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';

verifierRole([ROLE_ADMIN]);

$modele = new Role($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
$contenu = file_get_contents('php://input');
$donnees = [];

if ($contenu !== '') {
    $donnees = json_decode($contenu, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($donnees)) {
        repondreErreur("Format JSON incorrect.", 400);
    }
}

try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
                if (!$id || $id < 1) repondreErreur("Identifiant invalide.", 400);
                $role = $modele->obtenirParId($id);
                if (!$role) repondreErreur("Rôle introuvable.", 404);
                repondreSucces($role);
            }
            repondreSucces($modele->obtenirTous());

        case 'POST':
            $libelle = $donnees['libelle'] ?? null;
            if (!is_string($libelle) || trim($libelle) === '') {
                repondreErreur("Le libellé du rôle est obligatoire.", 400);
            }
            $id = $modele->ajouter(trim($libelle));
            repondreSucces(['message' => 'Rôle créé.', 'id' => $id], 201);

        case 'PUT':
            $id = filter_var($donnees['id'] ?? null, FILTER_VALIDATE_INT);
            $libelle = $donnees['libelle'] ?? null;
            if (!$id || $id < 1 || !is_string($libelle) || trim($libelle) === '') {
                repondreErreur("Données de modification invalides.", 400);
            }
            if (!$modele->obtenirParId($id)) repondreErreur("Rôle introuvable.", 404);
            if (!$modele->modifier($id, trim($libelle))) {
                repondreErreur("La modification du rôle a échoué.", 500);
            }
            repondreSucces(['message' => 'Rôle modifié.']);

        case 'DELETE':
            $id = filter_var($_GET['id'] ?? $donnees['id'] ?? null, FILTER_VALIDATE_INT);
            if (!$id || $id < 1) repondreErreur("Identifiant invalide.", 400);
            if (!$modele->obtenirParId($id)) repondreErreur("Rôle introuvable.", 404);
            if (!$modele->supprimer($id)) {
                repondreErreur("La suppression du rôle a échoué.", 500);
            }
            repondreSucces(['message' => 'Rôle supprimé.']);

        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur("Ce rôle est utilisé ou ne peut pas être modifié.", 409);
    }
    repondreErreur("Une erreur est survenue lors de la gestion des rôles.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
