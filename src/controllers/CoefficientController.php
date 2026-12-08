<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Coefficient.php';
require_once __DIR__ . '/../models/Classe.php';
require_once __DIR__ . '/../models/Serie.php';
require_once __DIR__ . '/../models/Matiere.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole([ROLE_ADMIN]);
$coefficient = new Coefficient($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id_classe']) && isset($_GET['id_serie'])) {
                $idClasse = filter_var($_GET['id_classe'], FILTER_VALIDATE_INT);
                $idSerie = filter_var($_GET['id_serie'], FILTER_VALIDATE_INT);
                if ($idClasse === false || $idClasse <= 0 || $idSerie === false || $idSerie <= 0) {
                    repondreErreur("Identifiants invalides.", 400);
                    break;
                }
                repondreSucces($coefficient->obtenirParClasseEtSerie($idClasse, $idSerie));
                break;
            }
            repondreSucces($coefficient->obtenirToutes());
            break;
        case 'POST':
        case 'PUT':
        case 'DELETE':
            $donnees = json_decode(file_get_contents("php://input"), true);
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
                break;
            }
            $identifiants = [];
            foreach (['id_classe', 'id_serie', 'id_matiere'] as $champ) {
                $id = filter_var($donnees[$champ] ?? null, FILTER_VALIDATE_INT);
                if ($id === false || $id === null || $id <= 0) {
                    repondreErreur("L'identifiant $champ est invalide.", 400);
                    break 2;
                }
                $identifiants[$champ] = $id;
            }
            if ($methode === 'DELETE') {
                if (!$coefficient->supprimer(
                    $identifiants['id_classe'],
                    $identifiants['id_serie'],
                    $identifiants['id_matiere']
                )) {
                    repondreErreur("Impossible de supprimer le coefficient.", 500);
                    break;
                }
                repondreSucces(["message" => "Coefficient supprimé avec succès."]);
                break;
            }
            if (!isset($donnees['valeur']) || !is_numeric($donnees['valeur'])) {
                repondreErreur("Le coefficient doit être numérique.", 400);
                break;
            }
            $valeur = (float) $donnees['valeur'];
            if (!is_finite($valeur) || $valeur <= 0 || $valeur > 999.9) {
                repondreErreur("Le coefficient doit être strictement positif et ne pas dépasser 999,9.", 400);
                break;
            }
            if ($methode === 'POST') {
                $classe = (new Classe($pdo))->obtenirParId($identifiants['id_classe']);
                $serie = (new Serie($pdo))->obtenirParId($identifiants['id_serie']);
                $matiere = (new Matiere($pdo))->obtenirParId($identifiants['id_matiere']);
                if (!$classe || !$serie || !$matiere) {
                    repondreErreur("La classe, la série ou la matière indiquée n'existe pas.", 404);
                    break;
                }
                if (!$coefficient->ajouter(
                    $identifiants['id_classe'],
                    $identifiants['id_serie'],
                    $identifiants['id_matiere'],
                    $valeur
                )) {
                    repondreErreur("Impossible d'ajouter le coefficient.", 500);
                    break;
                }
                repondreSucces(["message" => "Coefficient ajouté avec succès."], 201);
                break;
            }
            if (!$coefficient->modifier(
                $identifiants['id_classe'],
                $identifiants['id_serie'],
                $identifiants['id_matiere'],
                $valeur
            )) {
                repondreErreur("Impossible de modifier le coefficient.", 500);
                break;
            }
            repondreSucces(["message" => "Coefficient modifié avec succès."]);
            break;
        default:
            header("Allow: GET, POST, PUT, DELETE");
            repondreErreur("Méthode HTTP non autorisée.", 405);
            break;
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur("Ce coefficient existe déjà ou l'un des identifiants ne correspond à aucune donnée.", 409);
    } else {
        error_log($e->getMessage());
        repondreErreur("Une erreur liée à la base de données est survenue.", 500);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
