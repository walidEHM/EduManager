<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Serie.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$serie = new Serie($pdo);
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
            repondreErreur("Le libellé de la série est obligatoire.", 400);
        }
        $libelle = trim($donnees['libelle']);
        if ($libelle === '') {
            repondreErreur("Le libellé ne peut pas être vide.", 400);
        }
        return $libelle;
    };
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                if ($id === null) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $resultat = $serie->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Série introuvable.", 404);
                }
                repondreSucces($resultat);
            }
            repondreSucces($serie->obtenirToutes());
        case 'POST':
            $libelle = $validerLibelle($donnees);
            $id = $serie->ajouter($libelle);
            repondreSucces([
                "message" => "Série créée avec succès.",
                "id" => $id
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            $libelle = $validerLibelle($donnees);
            if (!$serie->obtenirParId($id)) {
                repondreErreur("Série introuvable.", 404);
            }
            if (!$serie->modifier($id, $libelle)) {
                repondreErreur("La modification de la série a échoué.", 500);
            }
            repondreSucces([
                "message" => "Série modifiée avec succès."
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$serie->obtenirParId($id)) {
                repondreErreur("Série introuvable.", 404);
            }
            if (!$serie->supprimer($id)) {
                repondreErreur("La suppression de la série a échoué.", 500);
            }
            repondreSucces([
                "message" => "Série supprimée avec succès."
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer cette série : elle est probablement utilisée dans d'autres données.",
            409
        );
    }
    repondreErreur("Une erreur liée à la base de données est survenue.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
