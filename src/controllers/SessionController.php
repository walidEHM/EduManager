<?php
require_once __DIR__.'/../../config/database.php';require_once __DIR__.'/../utils/Reponse.php';require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();
$q=$pdo->prepare('SELECT u.id,u.email,u.id_role,r.libelle AS role,u.id_eleve,u.id_professeur,u.id_parent,COALESCE(p.nom,e.nom,pa.nom,u.nom) AS nom,COALESCE(p.prenom,e.prenom,pa.prenom,u.prenom) AS prenom FROM utilisateur u JOIN role r ON r.id=u.id_role LEFT JOIN professeur p ON p.id=u.id_professeur LEFT JOIN eleve e ON e.id=u.id_eleve LEFT JOIN parent pa ON pa.id=u.id_parent WHERE u.id=:id');$q->execute(['id'=>$u['id']]);$user=$q->fetch();repondreSucces(['utilisateur'=>$user]);
