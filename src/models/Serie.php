<?php
class Serie
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function obtenirToutes(): array
    {
        $requete = $this->pdo->query(
            "SELECT id, libelle
             FROM serie
             ORDER BY libelle ASC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT id, libelle
             FROM serie
             WHERE id = :id"
        );
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }
    public function ajouter(string $libelle): int
    {
        $requete = $this->pdo->prepare(
            "INSERT INTO serie (libelle)
             VALUES (:libelle)"
        );
        $requete->execute(["libelle" => $libelle]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, string $libelle): bool
    {
        $requete = $this->pdo->prepare(
            "UPDATE serie
             SET libelle = :libelle
             WHERE id = :id"
        );
        return $requete->execute([
            "id" => $id,
            "libelle" => $libelle
        ]);
    }
    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM serie
             WHERE id = :id"
        );
        return $requete->execute(["id" => $id]);
    }
}
