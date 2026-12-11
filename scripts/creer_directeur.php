<?php
if(PHP_SAPI!=='cli') { http_response_code(403); exit("Execution CLI uniquement.\n"); }
require_once __DIR__.'/../config/database.php';
$email=getenv('DIRECTEUR_EMAIL') ?: '';
$motDePasse=getenv('DIRECTEUR_MOT_DE_PASSE') ?: '';
$nom=trim(getenv('DIRECTEUR_NOM') ?: '');
$prenom=trim(getenv('DIRECTEUR_PRENOM') ?: '');
if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($motDePasse)<8||$nom===''||$prenom==='') exit("Definir DIRECTEUR_EMAIL, DIRECTEUR_MOT_DE_PASSE (8 caracteres minimum), DIRECTEUR_NOM et DIRECTEUR_PRENOM.\n");
$q=$pdo->prepare("SELECT id FROM utilisateur WHERE id_role=1 LIMIT 1");$q->execute();
if($q->fetchColumn()) exit("Un compte directeur existe deja.\n");
$hash=password_hash($motDePasse,PASSWORD_DEFAULT);
$q=$pdo->prepare("INSERT INTO utilisateur(email,mot_de_passe,statut,id_role,nom,prenom) VALUES(:email,:mdp,'actif',1,:nom,:prenom)");
$q->execute(['email'=>$email,'mdp'=>$hash,'nom'=>$nom,'prenom'=>$prenom]);
echo "Compte directeur cree. Identifiant : ".$pdo->lastInsertId()."\n";
