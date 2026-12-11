<?php
class Role {
    private PDO $pdo;

    public function __construct(PDO $pdo) {
        $this->pdo = $pdo;
    }

    public function obtenirTous(): array {
        return $this->pdo->query("SELECT * FROM role")->fetchAll();
    }

    public function obtenirParId(int $id): array|false {
        $requete = $this->pdo->prepare("SELECT * FROM role WHERE id = :id");
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }

    public function ajouter(string $libelle): int {
        $requete = $this->pdo->prepare("INSERT INTO role (libelle) VALUES (:libelle)");
        $requete->execute(["libelle" => $libelle]);
        return (int) $this->pdo->lastInsertId();
    }

    public function modifier(int $id, string $libelle): bool {
        $requete = $this->pdo->prepare("UPDATE role SET libelle = :libelle WHERE id = :id");
        return $requete->execute(["libelle" => $libelle, "id" => $id]);
    }

    public function supprimer(int $id): bool {
        $requete = $this->pdo->prepare("DELETE FROM role WHERE id = :id");
        return $requete->execute(["id" => $id]);
    }
}
