<?php
class Professeur
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function obtenirTous(): array
    {
        $requete = $this->pdo->query(
            "SELECT id, nom, prenom, email, telephone
             FROM professeur
             ORDER BY nom ASC, prenom ASC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT id, nom, prenom, email, telephone
             FROM professeur
             WHERE id = :id"
        );
        $requete->execute(['id' => $id]);
        return $requete->fetch();
    }
    public function ajouter(string $nom, string $prenom, string $email, string $telephone): int {
        $requete = $this->pdo->prepare(
            "INSERT INTO professeur (nom, prenom, email, telephone)
             VALUES (:nom, :prenom, :email, :telephone)"
        );
        $requete->execute([
            'nom' => $nom,
            'prenom' => $prenom,
            'email' => $email,
            'telephone' => $telephone
        ]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, string $nom, string $prenom, string $email, string $telephone): bool {
        $requete = $this->pdo->prepare(
            "UPDATE professeur
             SET nom = :nom,
                 prenom = :prenom,
                 email = :email,
                 telephone = :telephone
             WHERE id = :id"
        );
        return $requete->execute([
            'id' => $id,
            'nom' => $nom,
            'prenom' => $prenom,
            'email' => $email,
            'telephone' => $telephone
        ]);
    }
    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM professeur
             WHERE id = :id"
        );
        return $requete->execute(['id' => $id]);
    }
}
