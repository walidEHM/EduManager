<?php
class Coefficient
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function obtenirToutes(): array
    {
        $requete = $this->pdo->query(
            "SELECT
                c.id_classe,
                c.id_serie,
                c.id_matiere,
                c.valeur AS coefficient,
                cl.libelle AS classe,
                s.libelle AS serie,
                m.libelle AS matiere
             FROM coefficient c
             INNER JOIN classe cl ON c.id_classe = cl.id
             INNER JOIN serie s ON c.id_serie = s.id
             INNER JOIN matiere m ON c.id_matiere = m.id
             ORDER BY cl.libelle, s.libelle, m.libelle"
        );
        return $requete->fetchAll();
    }
    public function obtenirParClasseEtSerie(int $idClasse, int $idSerie): array {
        $requete = $this->pdo->prepare(
            "SELECT
                c.id_classe,
                c.id_serie,
                c.id_matiere,
                m.libelle AS matiere,
                c.valeur AS coefficient
             FROM coefficient c
             INNER JOIN matiere m ON c.id_matiere = m.id
             WHERE c.id_classe = :id_classe
             AND c.id_serie = :id_serie
             ORDER BY m.libelle ASC"
        );
        $requete->execute([
            "id_classe" => $idClasse,
            "id_serie" => $idSerie
        ]);
        return $requete->fetchAll();
    }
    public function ajouter(int $idClasse, int $idSerie, int $idMatiere, float $valeur): bool {
        $requete = $this->pdo->prepare(
            "INSERT INTO coefficient
             (id_classe, id_serie, id_matiere, valeur)
             VALUES
             (:id_classe, :id_serie, :id_matiere, :valeur)"
        );
        return $requete->execute([
            "id_classe" => $idClasse,
            "id_serie" => $idSerie,
            "id_matiere" => $idMatiere,
            "valeur" => $valeur
        ]);
    }
    public function modifier(int $idClasse, int $idSerie, int $idMatiere, float $valeur): bool {
        $requete = $this->pdo->prepare(
            "UPDATE coefficient
             SET valeur = :valeur
             WHERE id_classe = :id_classe
             AND id_serie = :id_serie
             AND id_matiere = :id_matiere"
        );
        return $requete->execute([
            "id_classe" => $idClasse,
            "id_serie" => $idSerie,
            "id_matiere" => $idMatiere,
            "valeur" => $valeur
        ]);
    }
    public function supprimer(int $idClasse, int $idSerie, int $idMatiere): bool {
        $requete = $this->pdo->prepare(
            "DELETE FROM coefficient
             WHERE id_classe = :id_classe
             AND id_serie = :id_serie
             AND id_matiere = :id_matiere"
        );
        return $requete->execute([
            "id_classe" => $idClasse,
            "id_serie" => $idSerie,
            "id_matiere" => $idMatiere
        ]);
    }
}
