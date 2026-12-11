<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/TypeEvaluation.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$typeEvaluation = new TypeEvaluation($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
try {
    $contenu = file_get_contents('php://input');
    $donnees = [];
    if ($contenu !== '') {
        $donnees = json_decode($contenu, true);
        if (!is_array($donnees)) {
            repondreErreur("Données JSON invalides.", 400);
        }
    }
    $validerIdentifiant = function ($valeur) {
        $id = filter_var($valeur, FILTER_VALIDATE_INT);
        return ($id !== false && $id > 0) ? $id : null;
    };
    $validerLibelle = function ($donnees) {
        if (
            !isset($donnees['libelle']) ||
            !is_string($donnees['libelle'])
        ) {
            repondreErreur("Le libellé est obligatoire.", 400);
        }
        $libelle = trim($donnees['libelle']);
        if ($libelle === '') {
            repondreErreur("Le libellé ne peut pas être vide.", 400);
        }
        $poids = isset($donnees['poids']) && is_numeric($donnees['poids']) ? (float)$donnees['poids'] : 1.0;
        if (!is_finite($poids) || $poids <= 0 || $poids > 100) repondreErreur('Le poids doit être strictement positif et inférieur ou égal à 100.', 422);
        return [$libelle, $poids];
    };
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                if ($id === null) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $resultat = $typeEvaluation->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Type d'évaluation introuvable.", 404);
                }
                repondreSucces($resultat);
            }
            repondreSucces($typeEvaluation->obtenirTous());
        case 'POST':
            [$libelle, $poids] = $validerLibelle($donnees);
            $id = $typeEvaluation->ajouter($libelle, $poids);
            repondreSucces([
                "id" => $id,
                "message" => "Type d'évaluation ajouté avec succès."
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            [$libelle, $poids] = $validerLibelle($donnees);
            if (!$typeEvaluation->obtenirParId($id)) {
                repondreErreur("Type d'évaluation introuvable.", 404);
            }
            if (!$typeEvaluation->modifier($id, $libelle, $poids)) {
                repondreErreur("La modification du type d'évaluation a échoué.", 500);
            }
            repondreSucces([
                "message" => "Type d'évaluation modifié avec succès."
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$typeEvaluation->obtenirParId($id)) {
                repondreErreur("Type d'évaluation introuvable.", 404);
            }
            if (!$typeEvaluation->supprimer($id)) {
                repondreErreur("La suppression du type d'évaluation a échoué.", 500);
            }
            repondreSucces([
                "message" => "Type d'évaluation supprimé avec succès."
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer ce type : il est probablement utilisé par une évaluation.",
            409
        );
    }
    repondreErreur("Une erreur liée à la base de données est survenue.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
