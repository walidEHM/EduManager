<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../models/Validation.php';
require_once __DIR__.'/../models/Note.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';
$utilisateur=obtenirUtilisateurConnecte();
$role=(int)$utilisateur['id_role'];
if(!in_array($role,[ROLE_ADMIN_PEDAGOGIQUE,ROLE_ENSEIGNANT],true)) repondreErreur('Accès interdit.',403);
$validation=new Validation($pdo);
$note=new Note($pdo);
try {
    if($_SERVER['REQUEST_METHOD']==='GET') {
        if(isset($_GET['id_note'])) {
            $id=filter_var($_GET['id_note'],FILTER_VALIDATE_INT);
            if($id===false||$id<=0) repondreErreur('Identifiant de note invalide.',400);
            $n=$note->obtenirParId($id);
            if(!$n) repondreErreur('Note introuvable.',404);
            if($role===ROLE_ENSEIGNANT && !professeurEnseigneEvaluation($pdo,(int)$utilisateur['id_professeur'],(int)$n['id_evaluation'])) repondreErreur('Accès interdit.',403);
            repondreSucces($validation->obtenirHistorique($id));
        }
        repondreSucces(['instances'=>$validation->obtenirInstances(),'notes'=>$validation->obtenirNotesEnAttente($role,$utilisateur['id_professeur']??null)]);
    }
    if($_SERVER['REQUEST_METHOD']!=='POST') { header('Allow: GET, POST'); repondreErreur('Méthode HTTP non autorisée.',405); }
    $d=json_decode(file_get_contents('php://input'),true);
    if(!is_array($d)) repondreErreur('Données JSON invalides.',400);
    $id=filter_var($d['id_note']??null,FILTER_VALIDATE_INT);
    $decision=$d['decision']??null;
    $commentaire=$d['commentaire']??null;
    if($id===false||$id===null||$id<=0||!in_array($decision,['validee','rejetee'],true)) repondreErreur('Note ou décision invalide.',400);
    if($commentaire!==null && (!is_string($commentaire)||mb_strlen($commentaire)>255)) repondreErreur('Commentaire invalide.',400);
    $n=$note->obtenirParId($id);
    if(!$n) repondreErreur('Note introuvable.',404);
    if($role===ROLE_ENSEIGNANT) {
        if(empty($utilisateur['id_professeur'])||!professeurEnseigneEvaluation($pdo,(int)$utilisateur['id_professeur'],(int)$n['id_evaluation'])) repondreErreur('Vous ne pouvez pas valider cette note.',403);
        $instance=1; $attendu='saisie'; $nouveau=$decision==='validee'?'validee_enseignant':'rejetee';
    } else {
        $instance=2; $attendu='validee_enseignant'; $nouveau=$decision==='validee'?'validee':'rejetee';
    }
    if(!$validation->traiter($id,$instance,(int)$utilisateur['id'],$decision,$commentaire,$attendu,$nouveau)) repondreErreur('Cette note ne se trouve pas dans un état permettant cette validation.',409);
    if($nouveau==='validee'){
        $q=$pdo->prepare('SELECT n.id_eleve,e.prenom,e.nom FROM note n JOIN eleve e ON e.id=n.id_eleve WHERE n.id=:id');$q->execute(['id'=>$id]);$eleve=$q->fetch();
        if($eleve){$msg='Les notes de '.$eleve['prenom'].' '.$eleve['nom'].' ont été définitivement validées.';$notif=$pdo->prepare('INSERT INTO notification(id_utilisateur,titre,message) VALUES(:u,:t,:m)');$qUsers=$pdo->prepare("SELECT id FROM utilisateur WHERE id_eleve=:e AND statut='actif'");$qUsers->execute(['e'=>$eleve['id_eleve']]);foreach($qUsers->fetchAll(PDO::FETCH_COLUMN) as $uid)$notif->execute(['u'=>$uid,'t'=>'Notes validées','m'=>$msg]);$qParents=$pdo->prepare("SELECT u.id FROM utilisateur u JOIN parent_eleve pe ON pe.id_parent=u.id_parent WHERE pe.id_eleve=:e AND u.statut='actif'");$qParents->execute(['e'=>$eleve['id_eleve']]);foreach($qParents->fetchAll(PDO::FETCH_COLUMN) as $uid)$notif->execute(['u'=>$uid,'t'=>'Notes de votre enfant validées','m'=>$msg]);}
    }
    repondreSucces(['message'=>$decision==='validee'?'Validation enregistrée.':'Rejet enregistré.','statut_validation'=>$nouveau]);
} catch(PDOException $e) {
    error_log($e->getMessage());
    repondreErreur('Une erreur liée à la base de données est survenue.',500);
} catch(Throwable $e) {
    error_log($e->getMessage());
    repondreErreur('Une erreur interne est survenue.',500);
}
