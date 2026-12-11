<?php
require_once __DIR__ . '/Session.php';
require_once __DIR__ . '/Reponse.php';

function verifierAuthentification(): void
{
    demarrerSessionSecurisee();
    $u = $_SESSION['utilisateur'] ?? null;
    if (!is_array($u) || !isset($u['id'], $u['id_role']) || !is_int($u['id']) || !is_int($u['id_role'])) {
        repondreErreur('Authentification requise.', 401);
    }
    // Relecture en base à chaque requête protégée : une désactivation prend effet même si une session existe déjà.
    if (!isset($GLOBALS['pdo']) || !$GLOBALS['pdo'] instanceof PDO) {
        require_once __DIR__ . '/../../config/database.php';
        if (isset($pdo) && $pdo instanceof PDO) $GLOBALS['pdo'] = $pdo;
    }
    $pdo = $GLOBALS['pdo'];
    $q = $pdo->prepare("SELECT u.statut,u.email,u.id_role,u.id_eleve,u.id_professeur,u.id_parent,r.libelle AS role,
        COALESCE(p.nom,e.nom,pa.nom,u.nom) AS nom,COALESCE(p.prenom,e.prenom,pa.prenom,u.prenom) AS prenom
        FROM utilisateur u JOIN role r ON r.id=u.id_role
        LEFT JOIN professeur p ON p.id=u.id_professeur LEFT JOIN eleve e ON e.id=u.id_eleve
        LEFT JOIN parent pa ON pa.id=u.id_parent WHERE u.id=:id");
    $q->execute(['id' => $u['id']]);
    $current = $q->fetch(PDO::FETCH_ASSOC);
    if (!$current || $current['statut'] !== 'actif') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $params['secure'], $params['httponly']);
        }
        session_destroy();
        repondreErreur('Votre compte est désactivé ou votre session n’est plus valide.', 401);
    }
    // Les changements de rôle, de profil et d'association prennent effet dès la prochaine requête.
    $_SESSION['utilisateur'] = [
        'id' => (int)$u['id'], 'email' => $current['email'], 'id_role' => (int)$current['id_role'],
        'id_eleve' => $current['id_eleve'] !== null ? (int)$current['id_eleve'] : null,
        'id_professeur' => $current['id_professeur'] !== null ? (int)$current['id_professeur'] : null,
        'id_parent' => $current['id_parent'] !== null ? (int)$current['id_parent'] : null,
        'role' => $current['role'], 'nom' => $current['nom'] ?? '', 'prenom' => $current['prenom'] ?? ''
    ];
}

function verifierRole(array $rolesAutorises): void
{
    verifierAuthentification();
    if ($rolesAutorises === []) repondreErreur('Aucun rôle autorisé.', 403);
    if (!in_array((int)$_SESSION['utilisateur']['id_role'], $rolesAutorises, true)) repondreErreur('Accès interdit.', 403);
}

function obtenirUtilisateurConnecte(): array
{
    verifierAuthentification();
    return $_SESSION['utilisateur'];
}

function parentPeutVoirEleve(PDO $pdo, int $idParent, int $idEleve): bool
{
    $q = $pdo->prepare('SELECT 1 FROM parent_eleve WHERE id_parent = :parent AND id_eleve = :eleve LIMIT 1');
    $q->execute(['parent' => $idParent, 'eleve' => $idEleve]);
    return (bool)$q->fetchColumn();
}

function professeurEnseigneEvaluation(PDO $pdo, int $idProfesseur, int $idEvaluation): bool
{
    $q = $pdo->prepare('SELECT 1 FROM affectation a INNER JOIN evaluation e ON e.id_matiere=a.id_matiere AND e.id_classe=a.id_classe INNER JOIN periode p ON p.id=e.id_periode AND p.id_annee_scolaire=a.id_annee_scolaire WHERE a.id_professeur=:prof AND e.id=:eval LIMIT 1');
    $q->execute(['prof' => $idProfesseur, 'eval' => $idEvaluation]);
    return (bool)$q->fetchColumn();
}
