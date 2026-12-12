<?php
require_once __DIR__.'/../../config/database.php';
require_once __DIR__.'/../models/Inscription.php';
require_once __DIR__.'/../utils/Reponse.php';
require_once __DIR__.'/../utils/Roles.php';
require_once __DIR__.'/../utils/AuthMiddleware.php';
$u=obtenirUtilisateurConnecte();
$modele=new Inscription($pdo);
try {
    if($_SERVER['REQUEST_METHOD']==='GET') {
        if(isset($_GET['id_evaluation'])) {
            $idEvaluation=filter_var($_GET['id_evaluation'],FILTER_VALIDATE_INT);
            if($idEvaluation===false||$idEvaluation<=0) repondreErreur('Identifiant d’évaluation invalide.',400);
            $q=$pdo->prepare('SELECT e.id_classe,p.id_annee_scolaire FROM evaluation e JOIN periode p ON p.id=e.id_periode WHERE e.id=:id');
            $q->execute(['id'=>$idEvaluation]); $ev=$q->fetch();
            if(!$ev) repondreErreur('Évaluation introuvable.',404);
            $role=(int)$u['id_role'];
            if($role===ROLE_ENSEIGNANT && (empty($u['id_professeur']) || !professeurEnseigneEvaluation($pdo,(int)$u['id_professeur'],$idEvaluation))) repondreErreur('Vous n’êtes pas affecté à cette évaluation.',403);
            if(!in_array($role,[ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE,ROLE_ENSEIGNANT],true)) repondreErreur('Accès interdit.',403);
            
            $q = $pdo->prepare('
                SELECT
                    e.id AS id_eleve,
                    e.matricule,
                    e.nom AS nom_eleve,
                    e.prenom AS prenom_eleve,
                    c.libelle AS classe
                FROM inscription i
                JOIN eleve e ON e.id = i.id_eleve
                JOIN classe c ON c.id = i.id_classe
                WHERE i.id_classe = :c
                AND i.id_annee_scolaire = :a
                ORDER BY e.nom, e.prenom
            ');

            $q->execute(['c'=>$ev['id_classe'],'a'=>$ev['id_annee_scolaire']]); repondreSucces($q->fetchAll());
        }
        if(isset($_GET['id_eleve'])) {
            $id=filter_var($_GET['id_eleve'],FILTER_VALIDATE_INT);
            if($id===false||$id<=0) repondreErreur('Identifiant élève invalide.',400);
            if((int)$u['id_role']===ROLE_ELEVE && (int)$u['id_eleve']!==$id) repondreErreur('Accès interdit.',403);
            if(!in_array((int)$u['id_role'],[ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE,ROLE_ENSEIGNANT,ROLE_ELEVE],true)) repondreErreur('Accès interdit.',403);
            repondreSucces($modele->obtenirParEleve($id));
        }
        verifierRole([ROLE_DIRECTEUR,ROLE_ADMIN_PEDAGOGIQUE]);
        repondreSucces($modele->obtenirToutes());
    }
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifierRole([ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    verifierRole([ROLE_DIRECTEUR]);
    }
    if($_SERVER['REQUEST_METHOD']==='POST') {
        $d=json_decode(file_get_contents('php://input'),true);
        if(!is_array($d)) repondreErreur('Données JSON invalides.',400);
        $date=$d['date_inscription']??date('Y-m-d');
        if(!is_string($date)||!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)||!checkdate((int)substr($date,5,2),(int)substr($date,8,2),(int)substr($date,0,4))) repondreErreur('Date d’inscription invalide.',400);
        $ids=[];
        foreach(['id_eleve','id_classe','id_serie','id_annee_scolaire'] as $k) { $v=filter_var($d[$k]??null,FILTER_VALIDATE_INT); if($v===false||$v===null||$v<=0) repondreErreur("Identifiant $k invalide.",400); $ids[$k]=$v; }
        $id=$modele->ajouter($date,$ids['id_eleve'],$ids['id_classe'],$ids['id_serie'],$ids['id_annee_scolaire']);
        repondreSucces(['id'=>$id,'message'=>'Inscription créée.'],201);
    }
    if($_SERVER['REQUEST_METHOD']==='DELETE') {
        $id=filter_var($_GET['id']??null,FILTER_VALIDATE_INT);
        if($id===false||$id===null||$id<=0) repondreErreur('Identifiant invalide.',400);
        if(!$modele->supprimer($id)) repondreErreur('Inscription introuvable.',404);
        repondreSucces(['message'=>'Inscription supprimée.']);
    }
    header('Allow: GET, POST, DELETE');
    repondreErreur('Méthode HTTP non autorisée.',405);
} catch (InvalidArgumentException $e) {
    repondreErreur($e->getMessage(), 400);
} catch(PDOException $e) {
    if($e->getCode()==='23000') repondreErreur('Cet élève possède déjà une inscription pour cette année, ou une référence est invalide.',409);
    error_log($e->getMessage());
    repondreErreur('Erreur de base de données.',500);
} catch(Throwable $e) {
    error_log($e->getMessage());
    repondreErreur('Une erreur interne est survenue.',500);
}
