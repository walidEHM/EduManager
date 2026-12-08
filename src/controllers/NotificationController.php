<?php
require_once __DIR__.'/../../config/database.php';require_once __DIR__.'/../utils/Reponse.php';require_once __DIR__.'/../utils/Roles.php';require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();$m=$_SERVER['REQUEST_METHOD'];
if($m==='GET'){$q=$pdo->prepare('SELECT id,titre,message,lu,date_creation FROM notification WHERE id_utilisateur=:id ORDER BY date_creation DESC LIMIT 100');$q->execute(['id'=>$u['id']]);repondreSucces($q->fetchAll());}
if($m==='PATCH'){$d=json_decode(file_get_contents('php://input'),true)??[];$id=filter_var($_GET['id']??$d['id']??null,FILTER_VALIDATE_INT);if(!$id||$id<1)repondreErreur('Identifiant invalide.',400);$q=$pdo->prepare('UPDATE notification SET lu=1 WHERE id=:id AND id_utilisateur=:u');$q->execute(['id'=>$id,'u'=>$u['id']]);if(!$q->rowCount())repondreErreur('Notification introuvable ou déjà lue.',404);repondreSucces(['message'=>'Notification marquée comme lue.']);}
header('Allow: GET, PATCH');repondreErreur('Méthode non autorisée.',405);
