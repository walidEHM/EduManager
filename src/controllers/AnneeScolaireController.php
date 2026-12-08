<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/AnneeScolaire.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$modele = new AnneeScolaire($pdo);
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
    $dateValide = function ($date): bool {
        if (!is_string($date)) {
            return false;
        }
        $objetDate = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
        return $objetDate !== false
            && $objetDate->format('Y-m-d') === $date;
    };
    $validerDonnees = function ($donnees) use ($dateValide) {
        if (
            !isset($donnees['libelle']) ||
            !is_string($donnees['libelle'])
        ) {
            repondreErreur("Le libellé est obligatoire.", 400);
        }
        $libelle = trim($donnees['libelle']);
        $dateDebut = $donnees['date_debut'] ?? null;
        $dateFin = $donnees['date_fin'] ?? null;
        if (
            $libelle === '' ||
            !$dateValide($dateDebut) ||
            !$dateValide($dateFin) ||
            $dateDebut > $dateFin
        ) {
            repondreErreur("Données de l'année scolaire invalides.", 400);
        }
        return [$libelle, $dateDebut, $dateFin];
    };
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                if ($id === null) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $annee = $modele->obtenirParId($id);
                if (!$annee) {
                    repondreErreur("Année scolaire introuvable.", 404);
                }
                repondreSucces($annee);
            }
            repondreSucces($modele->obtenirToutes());
        case 'POST':
            [$libelle, $dateDebut, $dateFin] = $validerDonnees($donnees);
            $id = $modele->ajouter(
                $libelle,
                $dateDebut,
                $dateFin
            );
            repondreSucces([
                'message' => 'Année scolaire créée.',
                'id' => $id
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            [$libelle, $dateDebut, $dateFin] = $validerDonnees($donnees);
            if (!$modele->obtenirParId($id)) {
                repondreErreur("Année scolaire introuvable.", 404);
            }
            if (!$modele->modifier($id, $libelle, $dateDebut, $dateFin)) {
                repondreErreur("La modification de l'année scolaire a échoué.", 500);
            }
            repondreSucces([
                'message' => 'Année scolaire modifiée.'
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$modele->obtenirParId($id)) {
                repondreErreur("Année scolaire introuvable.", 404);
            }
            if (!$modele->supprimer($id)) {
                repondreErreur("La suppression de l'année scolaire a échoué.", 500);
            }
            repondreSucces([
                'message' => 'Année scolaire supprimée.'
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer cette année scolaire : elle est encore utilisée.",
            409
        );
    }
    repondreErreur("Erreur lors de la gestion de l'année scolaire.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
