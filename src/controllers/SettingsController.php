<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();
$method=$_SERVER['REQUEST_METHOD'];
$body=json_decode(file_get_contents('php://input'),true) ?? [];
if(!is_array($body)) repondreErreur('JSON invalide.',400);
try {
 if(($_GET['action']??'')==='mot-de-passe') {
  verifierAuthentification();
  if($method!=='POST') {header('Allow: POST');repondreErreur('Méthode non autorisée.',405);}
  $current=$body['mot_de_passe_actuel']??''; $new=$body['nouveau_mot_de_passe']??''; $confirm=$body['confirmation']??'';
  if(!is_string($current)||!is_string($new)||!is_string($confirm)||$current===''||strlen($new)<8||$new!==$confirm) repondreErreur('Vérifiez le mot de passe actuel et la confirmation. Le nouveau mot de passe doit contenir au moins 8 caractères.',422);
  $q=$pdo->prepare('SELECT mot_de_passe FROM utilisateur WHERE id=:id');$q->execute(['id'=>$u['id']]);$hash=$q->fetchColumn();
  if(!$hash||!password_verify($current,$hash)) repondreErreur('Le mot de passe actuel est incorrect.',403);
  $q=$pdo->prepare("UPDATE utilisateur SET mot_de_passe=:hash WHERE id=:id AND statut='actif'");$q->execute(['hash'=>password_hash($new,PASSWORD_DEFAULT),'id'=>$u['id']]);
  repondreSucces(['message'=>'Mot de passe modifié.']);
 }
 if($method==='GET') {
  $q=$pdo->prepare("SELECT u.id,u.email,u.id_role,r.libelle AS role,COALESCE(p.nom,e.nom,pa.nom,u.nom) AS nom,COALESCE(p.prenom,e.prenom,pa.prenom,u.prenom) AS prenom,COALESCE(p.telephone,pa.telephone,u.telephone) AS telephone FROM utilisateur u JOIN role r ON r.id=u.id_role LEFT JOIN professeur p ON p.id=u.id_professeur LEFT JOIN eleve e ON e.id=u.id_eleve LEFT JOIN parent pa ON pa.id=u.id_parent WHERE u.id=:id");$q->execute(['id'=>$u['id']]);$profil=$q->fetch();
  $etab=$pdo->query('SELECT * FROM parametre_etablissement WHERE id=1')->fetch();
  repondreSucces(['profil'=>$profil,'etablissement'=>$etab ?: new stdClass()]);
 }
 if($method==='PUT') {
  $section=$body['section']??'';
  if($section==='profil') {
   $nom=trim((string)($body['nom']??''));$prenom=trim((string)($body['prenom']??''));$email=trim((string)($body['email']??''));$tel=trim((string)($body['telephone']??''));
   if($nom===''||$prenom===''||!filter_var($email,FILTER_VALIDATE_EMAIL)||mb_strlen($nom)>50||mb_strlen($prenom)>50) repondreErreur('Nom, prénom ou adresse e-mail invalide.',422);
   $pdo->beginTransaction();
   $q=$pdo->prepare('UPDATE utilisateur SET email=:email,nom=:nom,prenom=:prenom,telephone=:tel WHERE id=:id');$q->execute(['email'=>$email,'nom'=>$nom,'prenom'=>$prenom,'tel'=>$tel?:null,'id'=>$u['id']]);
   if(!empty($u['id_professeur'])) {$q=$pdo->prepare('UPDATE professeur SET nom=:n,prenom=:p,email=:e,telephone=:t WHERE id=:id');$q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$tel?:null,'id'=>$u['id_professeur']]);}
   if(!empty($u['id_parent'])) {$q=$pdo->prepare('UPDATE parent SET nom=:n,prenom=:p,email=:e,telephone=:t WHERE id=:id');$q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$tel?:null,'id'=>$u['id_parent']]);}
   if(!empty($u['id_eleve'])) {$q=$pdo->prepare('UPDATE eleve SET nom=:n,prenom=:p WHERE id=:id');$q->execute(['n'=>$nom,'p'=>$prenom,'id'=>$u['id_eleve']]);}
   $pdo->commit(); $_SESSION['utilisateur']['email']=$email;
   repondreSucces(['message'=>'Profil mis à jour.','email'=>$email]);
  }
  if($section==='etablissement') {
   verifierRole([ROLE_DIRECTEUR]);
   $libelle=trim((string)($body['nom_etablissement']??''));$email=$body['email_contact']??null;$tel=$body['telephone']??null;$adresse=$body['adresse']??null;
   if($libelle==='') repondreErreur('Le nom de l’établissement est obligatoire.',422);
   $q=$pdo->prepare('UPDATE parametre_etablissement SET nom_etablissement=:n,email_contact=:e,telephone=:t,adresse=:a WHERE id=1');
   $q->execute(['n'=>$libelle,'e'=>$email,'t'=>$tel,'a'=>$adresse]);
   repondreSucces(['message'=>'Paramètres de l’établissement enregistrés.']);
  }
  repondreErreur('Section de paramètres inconnue.',422);
 }
 header('Allow: GET, PUT, POST');repondreErreur('Méthode HTTP non autorisée.',405);
} catch(PDOException $e) {if($pdo->inTransaction())$pdo->rollBack();error_log($e->getMessage());if($e->getCode()==='23000')repondreErreur('Cette adresse e-mail est déjà utilisée.',409);repondreErreur('Erreur lors de l’enregistrement des paramètres.',500);} catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();error_log($e->getMessage());repondreErreur('Erreur interne des paramètres.',500);}
