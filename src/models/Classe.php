<?php
class Classe {
    private PDO $pdo;
    public function __construct(PDO $pdo) {
        $this->pdo = $pdo;
    }
    public function obtenirToutes() {
        $requete = $this->pdo->query(
            "SELECT * FROM classe"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id) {
        $requete = $this->pdo->prepare(
            "SELECT * FROM classe
             WHERE id = :id"
        );
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }
}
