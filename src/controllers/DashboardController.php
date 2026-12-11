<?php
require_once __DIR__.'/../../config/database.php';require_once __DIR__.'/../utils/Reponse.php';require_once __DIR__.'/../utils/Roles.php';require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();$role=(int)$u['id_role'];
$count=static function(PDO $pdo,string $sql,array $p=[]):int{$q=$pdo->prepare($sql);$q->execute($p);return (int)$q->fetchColumn();};
$data=['role'=>$role,'utilisateur'=>$u];
if(in_array($role,[ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE],true)){
 $data['eleves']=$count($pdo,'SELECT COUNT(*) FROM eleve');$data['enseignants']=$count($pdo,'SELECT COUNT(*) FROM professeur');$data['evaluations']=$count($pdo,'SELECT COUNT(*) FROM evaluation');$data['notes_en_attente']=$count($pdo,"SELECT COUNT(*) FROM note WHERE statut_validation IN ('saisie','validee_enseignant')");$data['notes_validees']=$count($pdo,"SELECT COUNT(*) FROM note WHERE statut_validation='validee'");$data['utilisateurs']=$count($pdo,'SELECT COUNT(*) FROM utilisateur');
}elseif($role===ROLE_ENSEIGNANT){$id=(int)($u['id_professeur']??0);$data['evaluations']=$count($pdo,'SELECT COUNT(DISTINCT e.id) FROM evaluation e JOIN periode p ON p.id=e.id_periode JOIN affectation a ON a.id_matiere=e.id_matiere AND a.id_classe=e.id_classe AND a.id_annee_scolaire=p.id_annee_scolaire WHERE a.id_professeur=:id',['id'=>$id]);$data['notes_en_attente']=$count($pdo,"SELECT COUNT(*) FROM note n JOIN evaluation e ON e.id=n.id_evaluation JOIN periode p ON p.id=e.id_periode JOIN affectation a ON a.id_matiere=e.id_matiere AND a.id_classe=e.id_classe AND a.id_annee_scolaire=p.id_annee_scolaire WHERE a.id_professeur=:id AND n.statut_validation='saisie'",['id'=>$id]);}
elseif($role===ROLE_ELEVE){$id=(int)($u['id_eleve']??0);$data['notes']=$count($pdo,'SELECT COUNT(*) FROM note WHERE id_eleve=:id',['id'=>$id]);$data['bulletins']=$count($pdo,'SELECT COUNT(*) FROM resultat WHERE id_eleve=:id',['id'=>$id]);}
elseif($role===ROLE_PARENT){$id=(int)($u['id_parent']??0);$data['enfants']=$count($pdo,'SELECT COUNT(*) FROM parent_eleve WHERE id_parent=:id',['id'=>$id]);}
repondreSucces($data);
