<?php
class AnneeScolaire
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function obtenirToutes(): array
    {
        $requete = $this->pdo->query(
            "SELECT *
             FROM annee_scolaire
             ORDER BY date_debut DESC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT *
             FROM annee_scolaire
             WHERE id = :id"
        );
        $requete->execute(['id' => $id]);
        return $requete->fetch();
    }
    public function ajouter(string $libelle, string $dateDebut, string $dateFin): int {
        $requete = $this->pdo->prepare(
            "INSERT INTO annee_scolaire
             (libelle, date_debut, date_fin)
             VALUES
             (:libelle, :date_debut, :date_fin)"
        );
        $requete->execute([
            'libelle' => $libelle,
            'date_debut' => $dateDebut,
            'date_fin' => $dateFin
        ]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, string $libelle, string $dateDebut, string $dateFin): bool {
        $requete = $this->pdo->prepare(
            "UPDATE annee_scolaire
             SET libelle = :libelle,
                 date_debut = :date_debut,
                 date_fin = :date_fin
             WHERE id = :id"
        );
        return $requete->execute([
            'id' => $id,
            'libelle' => $libelle,
            'date_debut' => $dateDebut,
            'date_fin' => $dateFin
        ]);
    }
    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM annee_scolaire
             WHERE id = :id"
        );
        return $requete->execute(['id' => $id]);
    }
}
