<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Note.php';
require_once __DIR__ . '/../models/Eleve.php';
require_once __DIR__ . '/../models/Evaluation.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
$utilisateur = obtenirUtilisateurConnecte();
$idUtilisateur = $utilisateur['id'];
$role = $utilisateur['id_role'];
$idEleveSession = $utilisateur['id_eleve'] ?? null;
$idProfSession = $utilisateur['id_professeur'] ?? null;
$idParentSession = $utilisateur['id_parent'] ?? null;
$note = new Note($pdo);
$eleve = new Eleve($pdo);
$evaluation = new Evaluation($pdo);
function entierPositif(mixed $valeur): ?int
{
    $entier = filter_var($valeur, FILTER_VALIDATE_INT);
    return $entier !== false && $entier > 0 ? $entier : null;
}
function lireCorps(bool $obligatoire): array
{
    $donnees = json_decode(file_get_contents('php://input'), true);
    if (is_array($donnees)) {
        return $donnees;
    }
    if ($obligatoire) {
        repondreErreur('Données JSON invalides.', 400);
    }
    return [];
}
function lireValeur(array $donnees): float
{
    if (!isset($donnees['valeur']) || !is_numeric($donnees['valeur'])) {
        repondreErreur('La note doit être numérique.', 400);
    }
    $valeur = (float) $donnees['valeur'];
    if (!is_finite($valeur) || $valeur < 0 || $valeur > 20) {
        repondreErreur('La note doit être comprise entre 0 et 20.', 400);
    }
    return $valeur;
}
function peutEcrire(PDO $pdo, int $role, ?int $idProf, int $idEvaluation): bool
{
    if ($role === ROLE_ADMIN) {
        return true;
    }
    return $role === ROLE_PROFESSEUR && $idProf !== null && professeurEnseigneEvaluation($pdo, $idProf, $idEvaluation);
}
function peutLireNote(PDO $pdo, int $role, ?int $idEleve, ?int $idProf, ?int $idParent, array $noteLue): bool
{
    if ($role === ROLE_ADMIN || $role === ROLE_ADMIN_PEDAGOGIQUE) {
        return true;
    }
    if ($role === ROLE_ELEVE) {
        return $idEleve !== null && (int) $noteLue['id_eleve'] === $idEleve;
    }
    if ($role === ROLE_PARENT) {
        return $idParent !== null && parentPeutVoirEleve($pdo, $idParent, (int)$noteLue['id_eleve']);
    }
    return $role === ROLE_PROFESSEUR && $idProf !== null && professeurEnseigneEvaluation($pdo, $idProf, (int) $noteLue['id_evaluation']);
}
try {
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = entierPositif($_GET['id']);
                if ($id === null) {
                    repondreErreur('Identifiant invalide.', 400);
                }
                $resultat = $note->obtenirParId($id);
                if (!$resultat) {
                    repondreErreur('Note introuvable.', 404);
                }
                if (!peutLireNote($pdo, $role, $idEleveSession, $idProfSession, $idParentSession, $resultat)) {
                    repondreErreur('Accès interdit.', 403);
                }
                repondreSucces($resultat);
                break;
            }
            if (isset($_GET['id_evaluation'])) {
                $idEvaluation = entierPositif($_GET['id_evaluation']);
                if ($idEvaluation === null) {
                    repondreErreur("Identifiant de l'évaluation invalide.", 400);
                }
                if (!in_array($role, [ROLE_ADMIN, ROLE_ADMIN_PEDAGOGIQUE], true) && !peutEcrire($pdo, $role, $idProfSession, $idEvaluation)) {
                    repondreErreur('Accès interdit.', 403);
                }
                repondreSucces($note->obtenirParEvaluation($idEvaluation));
                break;
            }
            if (isset($_GET['id_eleve'])) {
                $idEleve = entierPositif($_GET['id_eleve']);
                if ($idEleve === null) {
                    repondreErreur("Identifiant de l'élève invalide.", 400);
                }
                $autorise = in_array($role, [ROLE_ADMIN, ROLE_ADMIN_PEDAGOGIQUE], true) || ($role === ROLE_ELEVE && $idEleve === $idEleveSession) || ($role === ROLE_PARENT && $idParentSession !== null && parentPeutVoirEleve($pdo, (int)$idParentSession, $idEleve));
                if (!$autorise) {
                    repondreErreur('Accès interdit.', 403);
                }
                repondreSucces($note->obtenirParEleve($idEleve));
                break;
            }
            if (in_array($role, [ROLE_ADMIN, ROLE_ADMIN_PEDAGOGIQUE], true)) {
                repondreSucces($note->obtenirToutes());
            }
            if ($role === ROLE_ELEVE && $idEleveSession !== null) {
                repondreSucces($note->obtenirParEleve($idEleveSession));
            }
            if ($role === ROLE_PARENT && isset($_GET['id_eleve'])) {
                $id = entierPositif($_GET['id_eleve']);
                if ($id === null || $idParentSession === null || !parentPeutVoirEleve($pdo, (int)$idParentSession, $id)) repondreErreur('Accès interdit.', 403);
                repondreSucces($note->obtenirParEleve($id));
            }
            repondreErreur('Précisez id_evaluation ou id_eleve.', 403);
            break;
        case 'POST':
            $donnees = lireCorps(true);
            $valeur = lireValeur($donnees);
            $idEleve = entierPositif($donnees['id_eleve'] ?? null);
            $idEvaluation = entierPositif($donnees['id_evaluation'] ?? null);
            if ($idEleve === null || $idEvaluation === null) {
                repondreErreur("Identifiants de l'élève ou de l'évaluation invalides.", 400);
            }
            if (!$eleve->obtenirParId($idEleve)) {
                repondreErreur('Élève introuvable.', 404);
            }
            if (!$evaluation->obtenirParId($idEvaluation)) {
                repondreErreur('Évaluation introuvable.', 404);
            }
            if (!$note->eleveInscritPourEvaluation($idEleve, $idEvaluation)) {
                repondreErreur('Cet élève n’est pas inscrit dans la classe et l’année de cette évaluation.', 409);
            }
            if (!peutEcrire($pdo, $role, $idProfSession, $idEvaluation)) {
                repondreErreur($role === ROLE_PROFESSEUR ? "Vous n'enseignez pas cette matière dans cette classe." : 'Accès interdit.', 403);
            }
            $id = $note->ajouter($valeur, $idEleve, $idEvaluation, $idUtilisateur);
            repondreSucces(['id' => $id, 'message' => 'Note enregistrée avec succès.'], 201);
            break;
        case 'PUT':
            $donnees = lireCorps(true);
            $id = entierPositif($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur('Identifiant de la note invalide.', 400);
            }
            $valeur = lireValeur($donnees);
            $noteExistante = $note->obtenirParId($id);
            if (!$noteExistante) {
                repondreErreur('Note introuvable.', 404);
            }
            if (!peutEcrire($pdo, $role, $idProfSession, (int) $noteExistante['id_evaluation'])) {
                repondreErreur('Accès interdit.', 403);
            }
            if ((int) $noteExistante['id_utilisateur'] !== $idUtilisateur || !in_array($noteExistante['statut_validation'], ['saisie', 'rejetee'], true)) {
                repondreErreur('Vous ne pouvez pas modifier cette note.', 403);
            }
            if (!$note->modifier($id, $valeur, $idUtilisateur)) {
                repondreErreur('Impossible de modifier la note.', 500);
            }
            repondreSucces(['message' => 'Note modifiée avec succès.']);
            break;
        case 'DELETE':
            $donnees = lireCorps(false);
            $id = entierPositif($_GET['id'] ?? $donnees['id'] ?? null);
            if ($id === null) {
                repondreErreur('Identifiant de la note invalide.', 400);
            }
            $noteExistante = $note->obtenirParId($id);
            if (!$noteExistante) {
                repondreErreur('Note introuvable.', 404);
            }
            if (!peutEcrire($pdo, $role, $idProfSession, (int) $noteExistante['id_evaluation'])) {
                repondreErreur('Accès interdit.', 403);
            }
            if ((int) $noteExistante['id_utilisateur'] !== $idUtilisateur || $noteExistante['statut_validation'] !== 'saisie') {
                repondreErreur('Vous ne pouvez pas supprimer cette note.', 403);
            }
            if (!$note->supprimer($id, $idUtilisateur)) {
                repondreErreur('Impossible de supprimer la note.', 500);
            }
            repondreSucces(['message' => 'Note supprimée avec succès.']);
            break;
        default:
            header('Allow: GET, POST, PUT, DELETE');
            repondreErreur('Méthode HTTP non autorisée.', 405);
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur('Cette note existe déjà pour cet élève et cette évaluation, ou un identifiant est invalide.', 409);
    }
    error_log($e->getMessage());
    repondreErreur('Une erreur liée à la base de données est survenue.', 500);
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur('Une erreur interne est survenue.', 500);
}
