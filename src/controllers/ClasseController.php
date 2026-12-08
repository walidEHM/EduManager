<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Classe.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$modele = new Classe($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
try {
    $contenu = file_get_contents('php://input');
    $donnees = [];
    if ($contenu !== '') {
        $donnees = json_decode($contenu, true);
        if (!is_array($donnees)) {
            repondreErreur("Format JSON invalide.", 400);
        }
    }
    $validerIdentifiant = function ($valeur) {
        $id = filter_var($valeur, FILTER_VALIDATE_INT);
        return ($id !== false && $id > 0) ? $id : null;
    };
    $validerChamps = function ($donnees) {
        if (
            !isset($donnees['libelle'], $donnees['niveau']) ||
            !is_string($donnees['libelle']) ||
            !is_string($donnees['niveau'])
        ) {
            repondreErreur("Le libellé et le niveau sont obligatoires.", 400);
        }
        $libelle = trim($donnees['libelle']);
        $niveau = trim($donnees['niveau']);
        if ($libelle === '' || $niveau === '') {
            repondreErreur("Le libellé et le niveau sont obligatoires.", 400);
        }
        return [$libelle, $niveau];
    };
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                if ($id === null) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $classe = $modele->obtenirParId($id);
                if (!$classe) {
                    repondreErreur("Classe introuvable.", 404);
                }
                repondreSucces($classe);
            }
            repondreSucces($modele->obtenirToutes());
        case 'POST':
            [$libelle, $niveau] = $validerChamps($donnees);
            $id = $modele->ajouter($libelle, $niveau);
            repondreSucces([
                'message' => 'Classe créée.',
                'id' => $id
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            [$libelle, $niveau] = $validerChamps($donnees);
            if (!$modele->obtenirParId($id)) {
                repondreErreur("Classe introuvable.", 404);
            }
            if (!$modele->modifier($id, $libelle, $niveau)) {
                repondreErreur("La modification de la classe a échoué.", 500);
            }
            repondreSucces([
                'message' => 'Classe modifiée.'
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$modele->obtenirParId($id)) {
                repondreErreur("Classe introuvable.", 404);
            }
            if (!$modele->supprimer($id)) {
                repondreErreur("La suppression de la classe a échoué.", 500);
            }
            repondreSucces([
                'message' => 'Classe supprimée.'
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer cette classe : elle est encore utilisée.",
            409
        );
    }
    repondreErreur("Erreur lors de la gestion des classes.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
