<?php
class Validation
{
    private PDO $pdo;
    public function __construct(PDO $pdo) { $this->pdo=$pdo; }
    public function obtenirHistorique(int $idNote): array
    {
        $q=$this->pdo->prepare("SELECT v.*,iv.libelle AS instance,iv.ordre,u.email AS validateur FROM validation v INNER JOIN instance_validation iv ON iv.id=v.id_instance_validation INNER JOIN utilisateur u ON u.id=v.id_utilisateur WHERE v.id_note=:id ORDER BY v.date_validation,v.id");
        $q->execute(['id'=>$idNote]);
        return $q->fetchAll();
    }
    public function obtenirInstances(): array
    {
        return $this->pdo->query("SELECT id,libelle,ordre FROM instance_validation ORDER BY ordre")->fetchAll();
    }
    public function obtenirNotesEnAttente(int $role,?int $idProfesseur): array
    {
        if($role===2) {
            $q=$this->pdo->query("SELECT n.*,e.nom AS nom_eleve,e.prenom AS prenom_eleve,ev.titre AS evaluation FROM note n INNER JOIN eleve e ON e.id=n.id_eleve INNER JOIN evaluation ev ON ev.id=n.id_evaluation WHERE n.statut_validation='validee_enseignant' ORDER BY n.date_saisie");
            return $q->fetchAll();
        }
        $q=$this->pdo->prepare("SELECT n.*,e.nom AS nom_eleve,e.prenom AS prenom_eleve,ev.titre AS evaluation FROM note n INNER JOIN eleve e ON e.id=n.id_eleve INNER JOIN evaluation ev ON ev.id=n.id_evaluation INNER JOIN periode p ON p.id=ev.id_periode INNER JOIN affectation a ON a.id_matiere=ev.id_matiere AND a.id_classe=ev.id_classe AND a.id_annee_scolaire=p.id_annee_scolaire WHERE n.statut_validation='saisie' AND a.id_professeur=:prof ORDER BY n.date_saisie");
        $q->execute(['prof'=>$idProfesseur]);
        return $q->fetchAll();
    }
    public function traiter(int $idNote,int $idInstance,int $idUtilisateur,string $decision,?string $commentaire,string $statutAttendu,string $nouveauStatut): bool
    {
        $this->pdo->beginTransaction();
        try {
            $q=$this->pdo->prepare("SELECT statut_validation FROM note WHERE id=:id FOR UPDATE");
            $q->execute(['id'=>$idNote]);
            $statut=$q->fetchColumn();
            if($statut!==$statutAttendu) { $this->pdo->rollBack(); return false; }
            $q=$this->pdo->prepare("INSERT INTO validation(decision,commentaire,id_note,id_instance_validation,id_utilisateur) VALUES(:decision,:commentaire,:note,:instance,:utilisateur)");
            $q->execute(['decision'=>$decision,'commentaire'=>$commentaire,'note'=>$idNote,'instance'=>$idInstance,'utilisateur'=>$idUtilisateur]);
            $q=$this->pdo->prepare("UPDATE note SET statut_validation=:statut WHERE id=:id");
            $q->execute(['statut'=>$nouveauStatut,'id'=>$idNote]);
            $this->pdo->commit();
            return true;
        } catch(Throwable $e) {
            if($this->pdo->inTransaction()) $this->pdo->rollBack();
            throw $e;
        }
    }
}
