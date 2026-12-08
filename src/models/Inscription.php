<?php
class Inscription
{
    private PDO $pdo;
    public function __construct(PDO $pdo) { $this->pdo=$pdo; }
    public function obtenirToutes(): array
    {
        return $this->pdo->query("SELECT i.*,e.matricule,e.nom AS nom_eleve,e.prenom AS prenom_eleve,c.libelle AS classe,s.libelle AS serie,a.libelle AS annee_scolaire FROM inscription i INNER JOIN eleve e ON e.id=i.id_eleve INNER JOIN classe c ON c.id=i.id_classe INNER JOIN serie s ON s.id=i.id_serie INNER JOIN annee_scolaire a ON a.id=i.id_annee_scolaire ORDER BY a.date_debut DESC,e.nom,e.prenom")->fetchAll();
    }
    public function obtenirParEleve(int $idEleve): array
    {
        $q=$this->pdo->prepare("SELECT i.*,c.libelle AS classe,s.libelle AS serie,a.libelle AS annee_scolaire FROM inscription i INNER JOIN classe c ON c.id=i.id_classe INNER JOIN serie s ON s.id=i.id_serie INNER JOIN annee_scolaire a ON a.id=i.id_annee_scolaire WHERE i.id_eleve=:id ORDER BY a.date_debut DESC");
        $q->execute(['id'=>$idEleve]);
        return $q->fetchAll();
    }
    public function ajouter(string $date,int $eleve,int $classe,int $serie,int $annee): int
    {
        $q=$this->pdo->prepare("INSERT INTO inscription(date_inscription,id_eleve,id_classe,id_serie,id_annee_scolaire) VALUES(:date,:eleve,:classe,:serie,:annee)");
        $q->execute(['date'=>$date,'eleve'=>$eleve,'classe'=>$classe,'serie'=>$serie,'annee'=>$annee]);
        return (int)$this->pdo->lastInsertId();
    }
    public function supprimer(int $id): bool
    {
        $q=$this->pdo->prepare("DELETE FROM inscription WHERE id=:id");
        return $q->execute(['id'=>$id]);
    }
}
