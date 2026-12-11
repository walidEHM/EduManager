<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Matiere.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$matiere = new Matiere($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
                if ($id === false || $id <= 0) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $resultat = $matiere->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Matière introuvable.", 404);
                }
                repondreSucces($resultat);
            }
            repondreSucces($matiere->obtenirToutes());
        case 'POST':
            $donnees = json_decode(
                file_get_contents("php://input"),
                true
            );
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
            }
            if (
                !isset($donnees['libelle']) ||
                !is_string($donnees['libelle']) ||
                trim($donnees['libelle']) === ''
            ) {
                repondreErreur("Le libellé est obligatoire.", 400);
            }
            $id = $matiere->ajouter(trim($donnees['libelle']));
            repondreSucces([
                "id" => $id,
                "message" => "Matière ajoutée avec succès."
            ], 201);
        case 'PUT':
            $donnees = json_decode(
                file_get_contents("php://input"),
                true
            );
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
            }
            $id = filter_var(
                $donnees['id'] ?? null,
                FILTER_VALIDATE_INT
            );
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (
                !isset($donnees['libelle']) ||
                !is_string($donnees['libelle']) ||
                trim($donnees['libelle']) === ''
            ) {
                repondreErreur("Le libellé est obligatoire.", 400);
            }
            $existant = $matiere->obtenirParId($id);
            if (!$existant) {
                repondreErreur("Matière introuvable.", 404);
            }
            $matiere->modifier($id, trim($donnees['libelle']));
            repondreSucces([
                "message" => "Matière modifiée avec succès."
            ]);
        case 'DELETE':
            $donnees = json_decode(
                file_get_contents("php://input"),
                true
            );
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
            }
            $id = filter_var(
                $donnees['id'] ?? null,
                FILTER_VALIDATE_INT
            );
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }
            $existant = $matiere->obtenirParId($id);
            if (!$existant) {
                repondreErreur("Matière introuvable.", 404);
            }
            $matiere->supprimer($id);
            repondreSucces([
                "message" => "Matière supprimée avec succès."
            ]);
        default:
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer cette matière : elle est probablement utilisée dans d'autres données.",
            409
        );
    }
    error_log($e->getMessage());
    repondreErreur("Une erreur liée à la base de données est survenue.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
