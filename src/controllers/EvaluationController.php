<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Evaluation.php';
require_once __DIR__ . '/../models/TypeEvaluation.php';
require_once __DIR__ . '/../models/Matiere.php';
require_once __DIR__ . '/../models/Classe.php';
require_once __DIR__ . '/../models/Periode.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_ADMIN, ROLE_ADMIN_PEDAGOGIQUE, ROLE_PROFESSEUR] : [ROLE_ADMIN]);
$utilisateur = obtenirUtilisateurConnecte();
$evaluation = new Evaluation($pdo);
$typeEvaluation = new TypeEvaluation($pdo);
$matiere = new Matiere($pdo);
$classe = new Classe($pdo);
$periode = new Periode($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
function evaluationDateValide(string $date): bool
{
    $dateFormatee = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    return $dateFormatee !== false
        && $dateFormatee->format('Y-m-d') === $date;
}
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
                if ($id === false || $id <= 0) {
                    repondreErreur("Identifiant invalide.", 400);
                    break;
                }
                $resultat = $evaluation->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur("Évaluation introuvable.", 404);
                    break;
                }
                if ((int)$utilisateur['id_role'] === ROLE_ENSEIGNANT && (!isset($utilisateur['id_professeur']) || !professeurEnseigneEvaluation($pdo, (int)$utilisateur['id_professeur'], $id))) {
                    repondreErreur('Accès interdit.', 403);
                }
                repondreSucces($resultat);
                break;
            }
            if (isset($_GET['id_classe']) && isset($_GET['id_periode'])) {
                $idClasse = filter_var($_GET['id_classe'], FILTER_VALIDATE_INT);
                $idPeriode = filter_var($_GET['id_periode'], FILTER_VALIDATE_INT);
                if ($idClasse === false || $idClasse <= 0 || $idPeriode === false || $idPeriode <= 0) {
                    repondreErreur("Identifiants invalides.", 400);
                    break;
                }
                $liste = $evaluation->obtenirParClasseEtPeriode($idClasse, $idPeriode);
                if ((int)$utilisateur['id_role'] === ROLE_ENSEIGNANT) {
                    $liste = array_values(array_filter($liste, fn($e) => professeurEnseigneEvaluation($pdo, (int)$utilisateur['id_professeur'], (int)$e['id'])));
                }
                repondreSucces($liste);
                break;
            }
            repondreSucces((int)$utilisateur['id_role'] === ROLE_ENSEIGNANT ? $evaluation->obtenirParProfesseur((int)$utilisateur['id_professeur']) : $evaluation->obtenirToutes());
            break;
        case 'POST':
        case 'PUT':
            $donnees = json_decode(file_get_contents("php://input"), true);
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
                break;
            }
            foreach (['titre', 'date_evaluation'] as $champ) {
                if (!isset($donnees[$champ]) || !is_string($donnees[$champ]) || trim($donnees[$champ]) === '') {
                    repondreErreur("Le champ $champ est obligatoire.", 400);
                    break 2;
                }
            }
            $champsIdentifiants = [
                'id_type_evaluation',
                'id_matiere',
                'id_classe',
                'id_periode'
            ];
            $identifiants = [];
            foreach ($champsIdentifiants as $champ) {
                $id = filter_var($donnees[$champ] ?? null, FILTER_VALIDATE_INT);
                if ($id === false || $id === null || $id <= 0) {
                    repondreErreur("L'identifiant $champ est invalide.", 400);
                    break 2;
                }
                $identifiants[$champ] = $id;
            }
            $titre = trim($donnees['titre']);
            $date = trim($donnees['date_evaluation']);
            if (!evaluationDateValide($date)) {
                repondreErreur("La date de l'évaluation est invalide.", 400);
                break;
            }
            if (!$typeEvaluation->obtenirParId($identifiants['id_type_evaluation'])) {
                repondreErreur("Type d'évaluation introuvable.", 404);
                break;
            }
            if (!$matiere->obtenirParId($identifiants['id_matiere'])) {
                repondreErreur("Matière introuvable.", 404);
                break;
            }
            if (!$classe->obtenirParId($identifiants['id_classe'])) {
                repondreErreur("Classe introuvable.", 404);
                break;
            }
            $periodeTrouvee = $periode->obtenirParId($identifiants['id_periode']);
            if (!$periodeTrouvee) {
                repondreErreur("Période introuvable.", 404);
                break;
            }
            if ($date < $periodeTrouvee['date_debut'] || $date > $periodeTrouvee['date_fin']) {
                repondreErreur("La date de l'évaluation doit se situer dans la période sélectionnée.", 400);
                break;
            }
            if ($methode === 'POST') {
                $id = $evaluation->ajouter(
                    $titre,
                    $date,
                    $identifiants['id_type_evaluation'],
                    $identifiants['id_matiere'],
                    $identifiants['id_classe'],
                    $identifiants['id_periode']
                );
                repondreSucces([
                    "id" => $id,
                    "message" => "Évaluation créée avec succès."
                ], 201);
                break;
            }
            $id = filter_var($_GET['id'] ?? $donnees['id'] ?? null, FILTER_VALIDATE_INT);
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant de l'évaluation invalide.", 400);
                break;
            }
            if (!$evaluation->obtenirParId($id)) {
                repondreErreur("Évaluation introuvable.", 404);
                break;
            }
            if (!$evaluation->modifier(
                $id,
                $titre,
                $date,
                $identifiants['id_type_evaluation'],
                $identifiants['id_matiere'],
                $identifiants['id_classe'],
                $identifiants['id_periode']
            )) {
                repondreErreur("Impossible de modifier l'évaluation.", 500);
                break;
            }
            repondreSucces(["message" => "Évaluation modifiée avec succès."]);
            break;
        case 'DELETE':
            $donnees = json_decode(file_get_contents("php://input"), true);
            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
                break;
            }
            $id = filter_var($_GET['id'] ?? $donnees['id'] ?? null, FILTER_VALIDATE_INT);
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
                break;
            }
            if (!$evaluation->obtenirParId($id)) {
                repondreErreur("Évaluation introuvable.", 404);
                break;
            }
            if (!$evaluation->supprimer($id)) {
                repondreErreur("Impossible de supprimer l'évaluation.", 500);
                break;
            }
            repondreSucces(["message" => "Évaluation supprimée avec succès."]);
            break;
        default:
            header("Allow: GET, POST, PUT, DELETE");
            repondreErreur("Méthode HTTP non autorisée.", 405);
            break;
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur("Impossible d'effectuer cette opération : l'évaluation est peut-être déjà associée à des notes ou une référence est invalide.", 409);
    } else {
        error_log($e->getMessage());
        repondreErreur("Une erreur liée à la base de données est survenue.", 500);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur("Une erreur interne est survenue.", 500);
}
