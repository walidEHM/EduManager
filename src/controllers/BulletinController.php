<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();$role=(int)$u['id_role'];
if($_SERVER['REQUEST_METHOD']!=='GET'){header('Allow: GET');repondreErreur('Méthode non autorisée.',405);}
$idEleve=filter_var($_GET['id_eleve']??($u['id_eleve']??null),FILTER_VALIDATE_INT);
if($role===ROLE_ELEVE) $idEleve=(int)$u['id_eleve'];
if($role===ROLE_PARENT){if(!$idEleve||empty($u['id_parent'])||!parentPeutVoirEleve($pdo,(int)$u['id_parent'],(int)$idEleve))repondreErreur('Vous ne pouvez consulter que les bulletins de vos enfants.',403);}
elseif($role===ROLE_ELEVE){if(!$idEleve)repondreErreur('Profil élève manquant.',403);}
elseif(!in_array($role,[ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE],true)) repondreErreur('Accès interdit.',403);
$sql="SELECT r.id_deliberation,r.id_eleve,r.moyenne_generale,r.rang,r.decision,r.appreciation,d.date_deliberation,d.statut,d.id_classe,d.id_annee_scolaire,d.id_periode,e.nom AS nom_eleve,e.prenom AS prenom_eleve,e.matricule,p.libelle AS periode,a.libelle AS annee_scolaire,c.libelle AS classe FROM resultat r JOIN deliberation d ON d.id=r.id_deliberation JOIN eleve e ON e.id=r.id_eleve LEFT JOIN periode p ON p.id=d.id_periode JOIN annee_scolaire a ON a.id=d.id_annee_scolaire JOIN classe c ON c.id=d.id_classe";
$params=[];if($idEleve){$sql.=' WHERE r.id_eleve=:eleve';$params['eleve']=(int)$idEleve;}$sql.=' ORDER BY d.date_deliberation DESC';
$q=$pdo->prepare($sql);$q->execute($params);$bulletins=$q->fetchAll();
foreach($bulletins as &$b){$m=$pdo->prepare('SELECT mm.moyenne,ma.libelle AS matiere FROM moyenne_matiere mm JOIN matiere ma ON ma.id=mm.id_matiere WHERE mm.id_deliberation=:d AND mm.id_eleve=:e ORDER BY ma.libelle');$m->execute(['d'=>$b['id_deliberation'],'e'=>$b['id_eleve']]);$b['moyennes_matiere']=$m->fetchAll();}
unset($b);repondreSucces($bulletins);
