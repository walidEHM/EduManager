<?php
require_once __DIR__.'/../../config/database.php';require_once __DIR__.'/../utils/Reponse.php';require_once __DIR__.'/../utils/Roles.php';require_once __DIR__.'/../utils/AuthMiddleware.php';
verifierRole([ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE]);
$data=[];
$data['effectifs_par_classe']=$pdo->query("SELECT c.libelle AS classe,COUNT(DISTINCT i.id_eleve) AS effectif FROM classe c LEFT JOIN inscription i ON i.id_classe=c.id GROUP BY c.id,c.libelle ORDER BY c.libelle")->fetchAll();
$data['notes_par_statut']=$pdo->query("SELECT statut_validation,COUNT(*) AS total FROM note GROUP BY statut_validation")->fetchAll();
$data['moyenne_generale']=$pdo->query("SELECT ROUND(AVG(moyenne_generale),2) AS moyenne FROM resultat")->fetchColumn();
repondreSucces($data);
