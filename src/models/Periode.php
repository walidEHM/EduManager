<?php
class Periode
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function obtenirToutes(): array
    {
        $requete = $this->pdo->query(
            "SELECT p.*, a.libelle AS annee_scolaire
             FROM periode p
             INNER JOIN annee_scolaire a
             ON p.id_annee_scolaire = a.id
             ORDER BY p.date_debut ASC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT p.*, a.libelle AS annee_scolaire
             FROM periode p
             INNER JOIN annee_scolaire a
             ON p.id_annee_scolaire = a.id
             WHERE p.id = :id"
        );
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }
    public function obtenirParAnneeScolaire(int $idAnneeScolaire): array
    {
        $requete = $this->pdo->prepare(
            "SELECT *
             FROM periode
             WHERE id_annee_scolaire = :id_annee_scolaire
             ORDER BY date_debut ASC"
        );
        $requete->execute([
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
        return $requete->fetchAll();
    }
    public function ajouter(string $libelle, string $type, string $dateDebut, string $dateFin, int $idAnneeScolaire): int {
        $requete = $this->pdo->prepare(
            "INSERT INTO periode
             (libelle, type, date_debut, date_fin, id_annee_scolaire)
             VALUES
             (:libelle, :type, :date_debut, :date_fin, :id_annee_scolaire)"
        );
        $requete->execute([
            "libelle" => $libelle,
            "type" => $type,
            "date_debut" => $dateDebut,
            "date_fin" => $dateFin,
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, string $libelle, string $type, string $dateDebut, string $dateFin, int $idAnneeScolaire): bool {
        $requete = $this->pdo->prepare(
            "UPDATE periode
             SET libelle = :libelle,
                 type = :type,
                 date_debut = :date_debut,
                 date_fin = :date_fin,
                 id_annee_scolaire = :id_annee_scolaire
             WHERE id = :id"
        );
        return $requete->execute([
            "id" => $id,
            "libelle" => $libelle,
            "type" => $type,
            "date_debut" => $dateDebut,
            "date_fin" => $dateFin,
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
    }
    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM periode WHERE id = :id"
        );
        return $requete->execute(["id" => $id]);
    }
}
