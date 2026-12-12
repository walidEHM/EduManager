<?php
class Utilisateur
{
    public function __construct(private PDO $pdo) {}

    private function genererMatriculeEleve(): string
    {
        do {
            $matricule='ELV-'.date('Y').'-'.strtoupper(bin2hex(random_bytes(4)));
            $q=$this->pdo->prepare('SELECT 1 FROM eleve WHERE matricule=:matricule LIMIT 1');
            $q->execute(['matricule'=>$matricule]);
        } while ($q->fetchColumn());
        return $matricule;
    }

    private function creerProfilEleve(string $nom,string $prenom): int
    {
        $q=$this->pdo->prepare('INSERT INTO eleve(matricule,nom,prenom,date_naissance) VALUES(:matricule,:nom,:prenom,NULL)');
        $q->execute(['matricule'=>$this->genererMatriculeEleve(),'nom'=>$nom,'prenom'=>$prenom]);
        return (int)$this->pdo->lastInsertId();
    }

    private function selectBase(): string
    {
        return "SELECT u.id,u.email,u.id_role,r.libelle AS role,u.id_eleve,u.id_professeur,u.id_parent,u.statut,
                COALESCE(p.nom,e.nom,pa.nom,u.nom) AS nom,
                COALESCE(p.prenom,e.prenom,pa.prenom,u.prenom) AS prenom,
                COALESCE(p.telephone,pa.telephone,u.telephone) AS telephone,
                (SELECT GROUP_CONCAT(CONCAT(el.prenom,' ',el.nom,' (',el.matricule,')') ORDER BY el.nom SEPARATOR ', ')
                   FROM parent_eleve pe INNER JOIN eleve el ON el.id=pe.id_eleve WHERE pe.id_parent=u.id_parent) AS enfants,
                (SELECT GROUP_CONCAT(pe.id_eleve ORDER BY pe.id_eleve SEPARATOR ',') FROM parent_eleve pe WHERE pe.id_parent=u.id_parent) AS enfants_ids
                FROM utilisateur u LEFT JOIN role r ON r.id=u.id_role
                LEFT JOIN professeur p ON p.id=u.id_professeur LEFT JOIN eleve e ON e.id=u.id_eleve
                LEFT JOIN parent pa ON pa.id=u.id_parent";
    }

    public function obtenirTous(): array
    {
        return $this->pdo->query($this->selectBase().' ORDER BY u.id DESC')->fetchAll();
    }

    public function obtenirParId(int $id): array|false
    {
        $q=$this->pdo->prepare($this->selectBase().' WHERE u.id=:id');
        $q->execute(['id'=>$id]);
        return $q->fetch();
    }

    public function obtenirPourAuthentification(string $email): array|false
    {
        $q=$this->pdo->prepare('SELECT * FROM utilisateur WHERE email=:email LIMIT 1');
        $q->execute(['email'=>$email]);
        return $q->fetch();
    }

    public function obtenirEnfantsParent(int $idParent): array
    {
        $q=$this->pdo->prepare('SELECT e.id,e.matricule,e.nom,e.prenom,pe.lien_parente,
            c.libelle AS classe,s.libelle AS serie,a.libelle AS annee_scolaire
            FROM parent_eleve pe INNER JOIN eleve e ON e.id=pe.id_eleve
            LEFT JOIN inscription i ON i.id_eleve=e.id AND i.id_annee_scolaire=(SELECT i2.id_annee_scolaire FROM inscription i2 WHERE i2.id_eleve=e.id ORDER BY i2.id_annee_scolaire DESC LIMIT 1)
            LEFT JOIN annee_scolaire a ON a.id=i.id_annee_scolaire
            LEFT JOIN classe c ON c.id=i.id_classe LEFT JOIN serie s ON s.id=i.id_serie
            WHERE pe.id_parent=:id ORDER BY e.nom,e.prenom');
        $q->execute(['id'=>$idParent]);
        return $q->fetchAll();
    }

    public function creerInvitation(string $email,int $idRole,string $jetonHash,string $expiration,int $idExpediteur,string $nom,string $prenom,?int $idEleve=null,array $enfants=[],?string $telephone=null): int
    {
        $this->pdo->beginTransaction();
        try {
            $idProfesseur=null; $idParent=null;
            if ($idRole===ROLE_ENSEIGNANT) {
                $q=$this->pdo->prepare('SELECT p.id, u.id AS id_utilisateur FROM professeur p LEFT JOIN utilisateur u ON u.id_professeur=p.id WHERE p.email=:email LIMIT 1 FOR UPDATE');
                $q->execute(['email'=>$email]); $existing=$q->fetch();
                if ($existing && $existing['id_utilisateur']!==null) throw new InvalidArgumentException('Cette adresse e-mail est déjà liée à un compte.');
                if ($existing) {
                    $idProfesseur=(int)$existing['id'];
                    $q=$this->pdo->prepare('UPDATE professeur SET nom=:nom,prenom=:prenom,telephone=:tel WHERE id=:id');
                    $q->execute(['nom'=>$nom,'prenom'=>$prenom,'tel'=>$telephone,'id'=>$idProfesseur]);
                } else {
                    $q=$this->pdo->prepare('INSERT INTO professeur(nom,prenom,email,telephone) VALUES(:nom,:prenom,:email,:tel)');
                    $q->execute(['nom'=>$nom,'prenom'=>$prenom,'email'=>$email,'tel'=>$telephone]);
                    $idProfesseur=(int)$this->pdo->lastInsertId();
                }
            } elseif ($idRole===ROLE_ELEVE) {
                $idEleve=$this->creerProfilEleve($nom,$prenom);
            } elseif ($idRole===ROLE_PARENT) {
                if (!$enfants) throw new InvalidArgumentException('Associez au moins un enfant à ce parent.');
                $q=$this->pdo->prepare('INSERT INTO parent(nom,prenom,email,telephone) VALUES(:nom,:prenom,:email,:tel)');
                $q->execute(['nom'=>$nom,'prenom'=>$prenom,'email'=>$email,'tel'=>$telephone]);
                $idParent=(int)$this->pdo->lastInsertId();
                $this->synchroniserEnfants($idParent,$enfants);
            } elseif ($idRole!==ROLE_ADMIN_PEDAGOGIQUE) {
                throw new InvalidArgumentException('Ce rôle ne peut pas être invité par cette opération.');
            }

            $q=$this->pdo->prepare("INSERT INTO utilisateur(email,mot_de_passe,statut,id_role,id_eleve,id_professeur,id_parent,nom,prenom,telephone)
                VALUES(:email,NULL,'en_attente',:role,:eleve,:prof,:parent,:nom,:prenom,:tel)");
            $q->execute(['email'=>$email,'role'=>$idRole,'eleve'=>$idRole===ROLE_ELEVE?$idEleve:null,'prof'=>$idProfesseur,'parent'=>$idParent,'nom'=>$nom,'prenom'=>$prenom,'tel'=>$telephone]);
            $id=(int)$this->pdo->lastInsertId();
            $q=$this->pdo->prepare('INSERT INTO invitation(jeton_hash,date_expiration,id_utilisateur,id_expediteur) VALUES(:hash,:expiration,:utilisateur,:expediteur)');
            $q->execute(['hash'=>$jetonHash,'expiration'=>$expiration,'utilisateur'=>$id,'expediteur'=>$idExpediteur]);
            $this->pdo->commit();
            return $id;
        } catch(Throwable $e) {
            if($this->pdo->inTransaction()) $this->pdo->rollBack();
            throw $e;
        }
    }

    private function synchroniserEnfants(int $idParent,array $enfants): void
    {
        $ids=[];
        foreach($enfants as $item) {
            $id=filter_var($item,FILTER_VALIDATE_INT);
            if($id===false || $id===null || $id<1) throw new InvalidArgumentException('Un identifiant d’enfant est invalide.');
            $ids[$id]=$id;
        }
        if(!$ids) throw new InvalidArgumentException('Associez au moins un enfant à ce parent.');
        $check=$this->pdo->prepare('SELECT id FROM eleve WHERE id=:id');
        $insert=$this->pdo->prepare('INSERT INTO parent_eleve(id_parent,id_eleve,lien_parente) VALUES(:parent,:eleve,:lien)');
        foreach($ids as $id) {
            $check->execute(['id'=>$id]);
            if(!$check->fetchColumn()) throw new InvalidArgumentException('Un des élèves sélectionnés n’existe plus.');
            $insert->execute(['parent'=>$idParent,'eleve'=>$id,'lien'=>null]);
        }
    }

    public function obtenirInvitationValide(string $jetonHash): array|false
    {
        $q=$this->pdo->prepare("SELECT u.id,u.email,u.statut FROM invitation i INNER JOIN utilisateur u ON u.id=i.id_utilisateur WHERE i.jeton_hash=:hash AND i.date_utilisation IS NULL AND i.date_expiration>NOW() AND u.statut='en_attente' ORDER BY i.id DESC LIMIT 1");
        $q->execute(['hash'=>$jetonHash]); return $q->fetch();
    }

    public function activerCompte(int $id,string $jetonHash,string $motDePasseHash): bool
    {
        $this->pdo->beginTransaction();
        try {
            $q=$this->pdo->prepare("SELECT i.id FROM invitation i INNER JOIN utilisateur u ON u.id=i.id_utilisateur WHERE u.id=:id AND i.jeton_hash=:hash AND i.date_utilisation IS NULL AND i.date_expiration>NOW() AND u.statut='en_attente' FOR UPDATE");
            $q->execute(['id'=>$id,'hash'=>$jetonHash]); $idInvitation=$q->fetchColumn();
            if(!$idInvitation) { $this->pdo->rollBack(); return false; }
            $q=$this->pdo->prepare("UPDATE utilisateur SET mot_de_passe=:mdp,statut='actif' WHERE id=:id AND statut='en_attente'");
            $q->execute(['mdp'=>$motDePasseHash,'id'=>$id]);
            if($q->rowCount()!==1) { $this->pdo->rollBack(); return false; }
            $q=$this->pdo->prepare('UPDATE invitation SET date_utilisation=NOW() WHERE id=:id'); $q->execute(['id'=>$idInvitation]);
            $this->pdo->commit(); return true;
        } catch(Throwable $e) { if($this->pdo->inTransaction()) $this->pdo->rollBack(); throw $e; }
    }

    public function modifier(int $id, ?string $email, int $idRole, ?int $idEleve, ?int $idProfesseur, ?int $idParent, string $nom, string $prenom, ?string $telephone, array $enfants=[]): bool
    {
        $this->pdo->beginTransaction();
        try {
            $current=$this->obtenirParId($id);
            if(!$current) throw new InvalidArgumentException('Utilisateur introuvable.');
            if((int)$current['id_role']===ROLE_DIRECTEUR) throw new InvalidArgumentException('Le compte Directeur protégé ne peut pas être modifié depuis cette page.');
            $idEleveFinal=null; $idProfFinal=null; $idParentFinal=null;
            if($idRole===ROLE_ENSEIGNANT) {
                $idProfFinal=$idProfesseur ?? ($current['id_professeur'] ? (int)$current['id_professeur'] : null);
                if(!$idProfFinal) {
                    $q=$this->pdo->prepare('SELECT id FROM professeur WHERE email=:email LIMIT 1'); $q->execute(['email'=>$email]); $idProfFinal=$q->fetchColumn() ?: null;
                }
                if(!$idProfFinal) { $q=$this->pdo->prepare('INSERT INTO professeur(nom,prenom,email,telephone) VALUES(:n,:p,:e,:t)'); $q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$telephone]); $idProfFinal=(int)$this->pdo->lastInsertId(); }
                else { $q=$this->pdo->prepare('UPDATE professeur SET nom=:n,prenom=:p,email=:e,telephone=:t WHERE id=:id'); $q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$telephone,'id'=>$idProfFinal]); }
            } elseif($idRole===ROLE_ELEVE) {
                $idEleveFinal=$idEleve ?? ($current['id_eleve'] ? (int)$current['id_eleve'] : null);
                if(!$idEleveFinal) $idEleveFinal=$this->creerProfilEleve($nom,$prenom);
                else { $q=$this->pdo->prepare('SELECT id FROM eleve WHERE id=:id'); $q->execute(['id'=>$idEleveFinal]); if(!$q->fetchColumn()) throw new InvalidArgumentException('Élève introuvable.'); }
            } elseif($idRole===ROLE_PARENT) {
                $idParentFinal=$idParent ?? ($current['id_parent'] ? (int)$current['id_parent'] : null);
                if(!$idParentFinal) { $q=$this->pdo->prepare('INSERT INTO parent(nom,prenom,email,telephone) VALUES(:n,:p,:e,:t)'); $q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$telephone]); $idParentFinal=(int)$this->pdo->lastInsertId(); }
                else { $q=$this->pdo->prepare('UPDATE parent SET nom=:n,prenom=:p,email=:e,telephone=:t WHERE id=:id'); $q->execute(['n'=>$nom,'p'=>$prenom,'e'=>$email,'t'=>$telephone,'id'=>$idParentFinal]); }
                $q=$this->pdo->prepare('DELETE FROM parent_eleve WHERE id_parent=:id'); $q->execute(['id'=>$idParentFinal]);
                $this->synchroniserEnfants($idParentFinal,$enfants);
            } elseif($idRole!==ROLE_ADMIN_PEDAGOGIQUE) {
                throw new InvalidArgumentException('Rôle non autorisé.');
            }
            $q=$this->pdo->prepare('UPDATE utilisateur SET email=:email,id_role=:role,id_eleve=:eleve,id_professeur=:prof,id_parent=:parent,nom=:nom,prenom=:prenom,telephone=:tel WHERE id=:id');
            $q->execute(['email'=>$email,'role'=>$idRole,'eleve'=>$idEleveFinal,'prof'=>$idProfFinal,'parent'=>$idParentFinal,'nom'=>$nom,'prenom'=>$prenom,'tel'=>$telephone,'id'=>$id]);
            if(!empty($current['id_parent']) && (int)$current['id_parent']!== (int)($idParentFinal ?? 0)) {
                $q=$this->pdo->prepare('DELETE FROM parent_eleve WHERE id_parent=:p'); $q->execute(['p'=>$current['id_parent']]);
                $q=$this->pdo->prepare('DELETE FROM parent WHERE id=:p'); $q->execute(['p'=>$current['id_parent']]);
            }
            $this->pdo->commit(); return true;
        } catch(Throwable $e) { if($this->pdo->inTransaction()) $this->pdo->rollBack(); throw $e; }
    }

    public function changerStatut(int $id,string $statut): bool
    {
        if(!in_array($statut,['actif','desactive'],true)) return false;
        $q=$this->pdo->prepare('UPDATE utilisateur SET statut=:statut WHERE id=:id AND id_role<>:directeur AND statut IN (\'actif\',\'desactive\')');
        $q->execute(['statut'=>$statut,'id'=>$id,'directeur'=>ROLE_DIRECTEUR]);
        return $q->rowCount()===1;
    }

    public function annulerCreationInvitation(int $id): void
    {
        $this->pdo->beginTransaction();
        try {
            $q=$this->pdo->prepare('SELECT id_parent,id_professeur,id_eleve FROM utilisateur WHERE id=:id'); $q->execute(['id'=>$id]); $p=$q->fetch();
            $q=$this->pdo->prepare('DELETE FROM invitation WHERE id_utilisateur=:id'); $q->execute(['id'=>$id]);
            $q=$this->pdo->prepare('DELETE FROM utilisateur WHERE id=:id'); $q->execute(['id'=>$id]);
            if($p && $p['id_parent']) { $q=$this->pdo->prepare('DELETE FROM parent_eleve WHERE id_parent=:id'); $q->execute(['id'=>$p['id_parent']]); $q=$this->pdo->prepare('DELETE FROM parent WHERE id=:id'); $q->execute(['id'=>$p['id_parent']]); }
            if($p && $p['id_professeur']) { $q=$this->pdo->prepare('DELETE FROM professeur WHERE id=:id AND NOT EXISTS(SELECT 1 FROM utilisateur WHERE id_professeur=:id2) AND NOT EXISTS(SELECT 1 FROM affectation WHERE id_professeur=:id3)'); $q->execute(['id'=>$p['id_professeur'],'id2'=>$p['id_professeur'],'id3'=>$p['id_professeur']]); }
            if($p && $p['id_eleve']) { $q=$this->pdo->prepare('DELETE FROM eleve WHERE id=:id AND NOT EXISTS(SELECT 1 FROM utilisateur WHERE id_eleve=:id1) AND NOT EXISTS(SELECT 1 FROM inscription WHERE id_eleve=:id2) AND NOT EXISTS(SELECT 1 FROM note WHERE id_eleve=:id3) AND NOT EXISTS(SELECT 1 FROM resultat WHERE id_eleve=:id4) AND NOT EXISTS(SELECT 1 FROM moyenne_matiere WHERE id_eleve=:id5) AND NOT EXISTS(SELECT 1 FROM parent_eleve WHERE id_eleve=:id6)'); $q->execute(['id'=>$p['id_eleve'],'id1'=>$p['id_eleve'],'id2'=>$p['id_eleve'],'id3'=>$p['id_eleve'],'id4'=>$p['id_eleve'],'id5'=>$p['id_eleve'],'id6'=>$p['id_eleve']]); }
            $this->pdo->commit();
        } catch(Throwable $e) { if($this->pdo->inTransaction()) $this->pdo->rollBack(); throw $e; }
    }

    public function supprimer(int $id): bool
    {
        $this->pdo->beginTransaction();
        try {
            $q=$this->pdo->prepare('SELECT id_parent,id_role FROM utilisateur WHERE id=:id FOR UPDATE'); $q->execute(['id'=>$id]); $u=$q->fetch();
            if(!$u) { $this->pdo->rollBack(); return false; }
            if((int)$u['id_role']===ROLE_DIRECTEUR) throw new InvalidArgumentException('Le compte Directeur ne peut pas être supprimé.');
            $q=$this->pdo->prepare('DELETE FROM invitation WHERE id_utilisateur=:id'); $q->execute(['id'=>$id]);
            if($u['id_parent']) { $q=$this->pdo->prepare('DELETE FROM parent_eleve WHERE id_parent=:p'); $q->execute(['p'=>$u['id_parent']]); $q=$this->pdo->prepare('DELETE FROM parent WHERE id=:p'); $q->execute(['p'=>$u['id_parent']]); }
            $q=$this->pdo->prepare('DELETE FROM utilisateur WHERE id=:id'); $q->execute(['id'=>$id]);
            $this->pdo->commit(); return true;
        } catch(Throwable $e) { if($this->pdo->inTransaction()) $this->pdo->rollBack(); throw $e; }
    }
    public function creerEleveSansInvitation(
        string $nom,
        string $prenom,
        ?string $telephone = null
    ): int {

        $this->pdo->beginTransaction();

        try {

            $idEleve = $this->creerProfilEleve($nom, $prenom);

            $this->pdo->commit();

            return $idEleve;

        } catch (Throwable $e) {

        if ($this->pdo->inTransaction()) {
            $this->pdo->rollBack();
        }

        throw $e;
        }
    }
}
