<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Affectation.php';
require_once __DIR__ . '/../models/Professeur.php';
require_once __DIR__ . '/../models/Matiere.php';
require_once __DIR__ . '/../models/Classe.php';
require_once __DIR__ . '/../models/AnneeScolaire.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole([ROLE_ADMIN]);
$affectation = new Affectation($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id_professeur'])) {
                $idProfesseur = filter_var($_GET['id_professeur'], FILTER_VALIDATE_INT);
                if ($idProfesseur === false || $idProfesseur <= 0) {
                    repondreErreur("Identifiant du professeur invalide.", 400);
                    break;
                }
                repondreSucces($affectation->obtenirParProfesseur($idProfesseur));
                break;
            }
            if (isset($_GET['id_classe']) && isset($_GET['id_annee_scolaire'])) {
                $idClasse = filter_var($_GET['id_classe'], FILTER_VALIDATE_INT);
                $idAnnee = filter_var($_GET['id_annee_scolaire'], FILTER_VALIDATE_INT);
                if ($idClasse === false || $idClasse <= 0 || $idAnnee === false || $idAnnee <= 0) {
                    repondreErreur("Identifiants invalides.", 400);
                    break;
                }
                repondreSucces($affectation->obtenirParClasseEtAnnee($idClasse, $idAnnee));
                break;
            }
            repondreSucces($affectation->obtenirToutes());
            break;
        case 'POST':
        case 'DELETE':
            $contenu = file_get_contents("php://input");
            $donnees = json_decode($contenu, true);
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
                break;
            }
            $champs = [
                'id_professeur',
                'id_matiere',
                'id_classe',
                'id_annee_scolaire'
            ];
            $identifiants = [];
            foreach ($champs as $champ) {
                $id = filter_var($donnees[$champ] ?? null, FILTER_VALIDATE_INT);
                if ($id === false || $id === null || $id <= 0) {
                    repondreErreur("L'identifiant $champ est invalide.", 400);
                    break 2;
                }
                $identifiants[$champ] = $id;
            }
            if ($methode === 'POST') {
                $professeur = (new Professeur($pdo))->obtenirParId($identifiants['id_professeur']);
                $matiere = (new Matiere($pdo))->obtenirParId($identifiants['id_matiere']);
                $classe = (new Classe($pdo))->obtenirParId($identifiants['id_classe']);
                $annee = (new AnneeScolaire($pdo))->obtenirParId($identifiants['id_annee_scolaire']);
                if (!$professeur || !$matiere || !$classe || !$annee) {
                    repondreErreur("Au moins un des éléments indiqués n'existe pas.", 404);
                    break;
                }
                if (!$affectation->ajouter(
                    $identifiants['id_professeur'],
                    $identifiants['id_matiere'],
                    $identifiants['id_classe'],
                    $identifiants['id_annee_scolaire']
                )) {
                    repondreErreur("Impossible de créer l'affectation.", 500);
                    break;
                }
                repondreSucces(["message" => "Affectation créée avec succès."], 201);
                break;
            }
            if (!$affectation->supprimer(
                $identifiants['id_professeur'],
                $identifiants['id_matiere'],
                $identifiants['id_classe'],
                $identifiants['id_annee_scolaire']
            )) {
                repondreErreur("Impossible de supprimer l'affectation.", 500);
                break;
            }
            repondreSucces(["message" => "Affectation supprimée avec succès."]);
            break;
        default:
            header("Allow: GET, POST, DELETE");
            repondreErreur("Méthode HTTP non autorisée.", 405);
            break;
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur("Cette affectation existe déjà ou l'un des identifiants ne correspond à aucune donnée.", 409);
    } else {
        error_log($e->getMessage());
        repondreErreur("Une erreur liée à la base de données est survenue.", 500);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
