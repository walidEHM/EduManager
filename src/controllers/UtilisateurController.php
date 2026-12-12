<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../models/Utilisateur.php';
require_once __DIR__.'/../services/EmailService.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';

verifierRole([ROLE_DIRECTEUR]);
$modele=new Utilisateur($pdo);
$methode=$_SERVER['REQUEST_METHOD'];
$obtenirDonnees=static function(): array { $d=json_decode(file_get_contents('php://input'),true); if(!is_array($d)) repondreErreur('Données JSON invalides.',400); return $d; };
$identifiant=static function(mixed $v): int { $id=filter_var($v,FILTER_VALIDATE_INT); if($id===false||$id===null||$id<1) repondreErreur('Identifiant invalide.',400); return (int)$id; };
$roleId=static function(string $label) use($pdo): int { $q=$pdo->prepare('SELECT id FROM role WHERE LOWER(libelle)=LOWER(:label) LIMIT 1'); $q->execute(['label'=>trim($label)]); $id=$q->fetchColumn(); if(!$id) repondreErreur('Rôle introuvable dans la base.',422); return (int)$id; };
$validerProfil = static function (array $d, bool $emailObligatoire = true): array {
    $nom = trim((string)($d['nom'] ?? $d['lastName'] ?? ''));
    $prenom = trim((string)($d['prenom'] ?? $d['firstName'] ?? ''));
    $email = trim((string)($d['email'] ?? ''));
    $telephone = trim((string)($d['telephone'] ?? ''));

    if ($nom === '' || $prenom === '' || mb_strlen($nom) > 50 || mb_strlen($prenom) > 50) {
        repondreErreur('Le nom et le prénom sont obligatoires (50 caractères maximum).', 422);
    }

    if ($emailObligatoire && $email === '') {
        repondreErreur('L’adresse e-mail est obligatoire pour envoyer une invitation.', 422);
    }

    if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 100)) {
        repondreErreur('Adresse e-mail invalide.', 422);
    }

    return [
        $nom,
        $prenom,
        $email !== '' ? $email : null,
        $telephone !== '' ? $telephone : null
    ];
};
try {
 switch($methode) {
  case 'GET':
   if(isset($_GET['id'])) { $u=$modele->obtenirParId($identifiant($_GET['id'])); if(!$u) repondreErreur('Utilisateur introuvable.',404); repondreSucces($u); }
   repondreSucces($modele->obtenirTous());
  case 'POST':

    $d = $obtenirDonnees();

    // Identifier le rôle avant de valider l'adresse e-mail.
    $idRole = $roleId((string)($d['role'] ?? ''));

    if (!in_array($idRole, [
        ROLE_ADMIN_PEDAGOGIQUE,
        ROLE_ENSEIGNANT,
        ROLE_ELEVE,
        ROLE_PARENT
    ], true)) {
        repondreErreur(
            'Ce rôle ne peut pas être attribué par invitation.',
            403
        );
    }

    // Cas particulier : élève sans adresse e-mail.
    if (
        $idRole === ROLE_ELEVE &&
        trim((string)($d['email'] ?? '')) === ''
    ) {

        [$nom, $prenom, $email, $tel] = $validerProfil($d, false);

        // Créer uniquement le profil scolaire.
        // Aucun compte utilisateur et aucune invitation.
        $idEleve = $modele->creerEleveSansInvitation(
            $nom,
            $prenom,
            $tel
        );

        repondreSucces([
            'id_eleve' => $idEleve,
            'message' => 'Profil scolaire créé avec succès. Aucun compte de connexion n’a été créé.'
        ], 201);
    }

    // Pour tous les autres cas, l'e-mail reste obligatoire.
    [$nom, $prenom, $email, $tel] = $validerProfil($d);

    $idEleve = null;
    $enfants = $d['enfants'] ?? [];

    if ($idRole === ROLE_PARENT && !is_array($enfants)) {
        repondreErreur('La liste des enfants est invalide.', 422);
    }

    $jeton = bin2hex(random_bytes(32));
    $hash = hash('sha256', $jeton);
    $expiration = date('Y-m-d H:i:s', time() + 48 * 3600);
    $expediteur = obtenirUtilisateurConnecte();

    $id = $modele->creerInvitation(
        $email,
        $idRole,
        $hash,
        $expiration,
        (int)$expediteur['id'],
        $nom,
        $prenom,
        $idEleve,
        $enfants,
        $tel
    );

    try {
        (new EmailService())->envoyerInvitation($email, $jeton);

    } catch (Throwable $e) {

        try {
            $modele->annulerCreationInvitation($id);

        } catch (Throwable $cleanup) {
            error_log($cleanup->getMessage());
        }

        throw $e;
    }

    repondreSucces([
        'id' => $id,
        'message' => 'Invitation créée et envoyée. Le lien est valable 48 heures.'
    ], 201);

    break;
   
   
  case 'PUT':
   $id=$identifiant($_GET['id']??null); $existant=$modele->obtenirParId($id); if(!$existant) repondreErreur('Utilisateur introuvable.',404);
   if((int)$existant['id_role']===ROLE_DIRECTEUR) repondreErreur('Le compte Directeur est protégé.',403);
   $d=$obtenirDonnees(); $emailObligatoire = ((int)$existant['id_role'] !== ROLE_ELEVE);[$nom, $prenom, $email, $tel] = $validerProfil($d, $emailObligatoire);
   if($existant['statut']==='en_attente' && $email!==$existant['email']) repondreErreur('Pour modifier l’e-mail d’une invitation en attente, annulez puis renvoyez une invitation.',409);
   $idRole=isset($d['id_role'])?$identifiant($d['id_role']):$roleId((string)($d['role']??$existant['role']));
   if(!in_array($idRole,[ROLE_ADMIN_PEDAGOGIQUE,ROLE_ENSEIGNANT,ROLE_ELEVE,ROLE_PARENT],true)) repondreErreur('Le rôle demandé n’est pas autorisé.',403);
   $idEleve=isset($d['id_eleve'])?$identifiant($d['id_eleve']):null; $idProf=isset($d['id_professeur'])?$identifiant($d['id_professeur']):null; $idParent=isset($d['id_parent'])?$identifiant($d['id_parent']):null;
   $enfants=$d['enfants']??[]; if(!is_array($enfants)) repondreErreur('La liste des enfants est invalide.',422);
   $modele->modifier($id,$email,$idRole,$idEleve,$idProf,$idParent,$nom,$prenom,$tel,$enfants);
   repondreSucces(['message'=>'Utilisateur modifié.']);
  case 'PATCH':
   $id=$identifiant($_GET['id']??null); $u=$modele->obtenirParId($id); if(!$u) repondreErreur('Utilisateur introuvable.',404);
   if((int)$u['id_role']===ROLE_DIRECTEUR) repondreErreur('Le compte Directeur ne peut pas être désactivé.',403);
   $connecte=obtenirUtilisateurConnecte(); if($id===(int)$connecte['id']) repondreErreur('Vous ne pouvez pas désactiver votre propre compte.',403);
   $d=$obtenirDonnees(); $statut=$d['statut']??''; if(!in_array($statut,['actif','desactive'],true)) repondreErreur('Statut invalide.',422);
   if(!in_array($u['statut'],['actif','desactive'],true)) repondreErreur('Une invitation en attente doit être annulée ou renvoyée, pas désactivée.',409);
   if($u['statut']===$statut) repondreSucces(['message'=>$statut==='actif'?'Le compte est déjà actif.':'Le compte est déjà désactivé.']);
   if(!$modele->changerStatut($id,$statut)) repondreErreur('Modification du statut impossible.',409);
   repondreSucces(['message'=>$statut==='actif'?'Compte réactivé.':'Compte désactivé.']);
  case 'DELETE':
   $id=$identifiant($_GET['id']??null); $u=$modele->obtenirParId($id); if(!$u) repondreErreur('Utilisateur introuvable.',404);
   if((int)$u['id_role']===ROLE_DIRECTEUR) repondreErreur('Le compte Directeur ne peut pas être supprimé.',403);
   if($id===(int)obtenirUtilisateurConnecte()['id']) repondreErreur('Vous ne pouvez pas supprimer votre propre compte.',403);
   if(!$modele->supprimer($id)) repondreErreur('Suppression impossible.',409);
   repondreSucces(['message'=>'Compte supprimé.']);
  default: header('Allow: GET, POST, PUT, PATCH, DELETE'); repondreErreur('Méthode HTTP non autorisée.',405);
 }
} catch(InvalidArgumentException $e) { repondreErreur($e->getMessage(),422); }
catch(PDOException $e) { error_log($e->getMessage()); if($e->getCode()==='23000') repondreErreur('Cette adresse ou cette association existe déjà, ou une donnée est encore référencée.',409); repondreErreur('Erreur de base de données pendant la gestion du compte.',500); }
catch(Throwable $e) { error_log($e->getMessage()); repondreErreur('Une erreur interne est survenue pendant la gestion du compte.',500); }
