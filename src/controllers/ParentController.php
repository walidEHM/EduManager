<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../models/Utilisateur.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';
verifierRole([ROLE_PARENT]);
$u=obtenirUtilisateurConnecte();
if(empty($u['id_parent'])) repondreErreur('Aucun profil parent n’est associé à ce compte.',403);
if($_SERVER['REQUEST_METHOD']!=='GET'){header('Allow: GET');repondreErreur('Méthode non autorisée.',405);}
$modele=new Utilisateur($pdo);
repondreSucces(['enfants'=>$modele->obtenirEnfantsParent((int)$u['id_parent'])]);
