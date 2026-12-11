<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Periode.php';
require_once __DIR__ . '/../models/AnneeScolaire.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE, ROLE_ENSEIGNANT] : [ROLE_DIRECTEUR]);
$periode = new Periode($pdo);
$anneeScolaire = new AnneeScolaire($pdo);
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
    $validerDonnees = function ($donnees) use ($dateValide, $validerIdentifiant) {
        foreach (['libelle', 'type', 'date_debut', 'date_fin'] as $champ) {
            if (!isset($donnees[$champ]) || !is_string($donnees[$champ])) {
                repondreErreur("Le champ $champ est obligatoire et doit être une chaîne de caractères.", 400);
            }
        }
        $libelle = trim($donnees['libelle']);
        $type = strtolower(trim($donnees['type']));
        $dateDebut = trim($donnees['date_debut']);
        $dateFin = trim($donnees['date_fin']);
        $idAnnee = $validerIdentifiant($donnees['id_annee_scolaire'] ?? null);
        if ($libelle === '') {
            repondreErreur("Le libellé est obligatoire.", 400);
        }
        if (!in_array($type, ['trimestre', 'semestre'], true)) {
            repondreErreur("Le type doit être trimestre ou semestre.", 400);
        }
        if (
            !$dateValide($dateDebut) ||
            !$dateValide($dateFin) ||
            $dateDebut > $dateFin
        ) {
            repondreErreur("Les dates de la période sont invalides.", 400);
        }
        if ($idAnnee === null) {
            repondreErreur("Identifiant d'année scolaire invalide.", 400);
        }
        return [$libelle, $type, $dateDebut, $dateFin, $idAnnee];
    };
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = $validerIdentifiant($_GET['id']);
                if ($id === null) {
                    repondreErreur("Identifiant invalide.", 400);
                }
                $resultat = $periode->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Période introuvable.", 404);
                }
                repondreSucces($resultat);
            }
            if (isset($_GET['id_annee_scolaire'])) {
                $idAnnee = $validerIdentifiant($_GET['id_annee_scolaire']);
                if ($idAnnee === null) {
                    repondreErreur("Identifiant d'année scolaire invalide.", 400);
                }
                if (!$anneeScolaire->obtenirParId($idAnnee)) {
                    repondreErreur("Année scolaire introuvable.", 404);
                }
                repondreSucces($periode->obtenirParAnneeScolaire($idAnnee));
            }
            repondreSucces($periode->obtenirToutes());
        case 'POST':
            [$libelle, $type, $dateDebut, $dateFin, $idAnnee] =
                $validerDonnees($donnees);
            if (!$anneeScolaire->obtenirParId($idAnnee)) {
                repondreErreur("Année scolaire introuvable.", 404);
            }
            $id = $periode->ajouter(
                $libelle,
                $type,
                $dateDebut,
                $dateFin,
                $idAnnee
            );
            repondreSucces([
                "id" => $id,
                "message" => "Période ajoutée avec succès."
            ], 201);
        case 'PUT':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant de période invalide.", 400);
            }
            [$libelle, $type, $dateDebut, $dateFin, $idAnnee] =
                $validerDonnees($donnees);
            if (!$periode->obtenirParId($id)) {
                repondreErreur("Période introuvable.", 404);
            }
            if (!$anneeScolaire->obtenirParId($idAnnee)) {
                repondreErreur("Année scolaire introuvable.", 404);
            }
            if (!$periode->modifier(
                $id,
                $libelle,
                $type,
                $dateDebut,
                $dateFin,
                $idAnnee
            )) {
                repondreErreur("La modification de la période a échoué.", 500);
            }
            repondreSucces([
                "message" => "Période modifiée avec succès."
            ]);
        case 'DELETE':
            $id = $validerIdentifiant($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$periode->obtenirParId($id)) {
                repondreErreur("Période introuvable.", 404);
            }
            if (!$periode->supprimer($id)) {
                repondreErreur("La suppression de la période a échoué.", 500);
            }
            repondreSucces([
                "message" => "Période supprimée avec succès."
            ]);
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    error_log($e->getMessage());
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible de supprimer cette période : elle est probablement utilisée par des évaluations.",
            409
        );
    }
    repondreErreur("Une erreur liée à la base de données est survenue.", 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
