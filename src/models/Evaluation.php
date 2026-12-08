<?php
class Evaluation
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
                e.*,
                te.libelle AS type_evaluation,
                m.libelle AS matiere,
                c.libelle AS classe,
                p.libelle AS periode,
                p.type AS type_periode
             FROM evaluation e
             INNER JOIN type_evaluation te
                ON e.id_type_evaluation = te.id
             INNER JOIN matiere m
                ON e.id_matiere = m.id
             INNER JOIN classe c
                ON e.id_classe = c.id
             INNER JOIN periode p
                ON e.id_periode = p.id
             ORDER BY e.date_evaluation DESC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParProfesseur(int $idProfesseur): array
    {
        $q=$this->pdo->prepare("SELECT DISTINCT e.*,te.libelle AS type_evaluation,m.libelle AS matiere,c.libelle AS classe,p.libelle AS periode,p.type AS type_periode FROM evaluation e INNER JOIN type_evaluation te ON te.id=e.id_type_evaluation INNER JOIN matiere m ON m.id=e.id_matiere INNER JOIN classe c ON c.id=e.id_classe INNER JOIN periode p ON p.id=e.id_periode INNER JOIN affectation a ON a.id_matiere=e.id_matiere AND a.id_classe=e.id_classe AND a.id_annee_scolaire=p.id_annee_scolaire WHERE a.id_professeur=:prof ORDER BY e.date_evaluation DESC");
        $q->execute(['prof'=>$idProfesseur]);
        return $q->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT
                e.*,
                te.libelle AS type_evaluation,
                m.libelle AS matiere,
                c.libelle AS classe,
                p.libelle AS periode,
                p.type AS type_periode
             FROM evaluation e
             INNER JOIN type_evaluation te
                ON e.id_type_evaluation = te.id
             INNER JOIN matiere m
                ON e.id_matiere = m.id
             INNER JOIN classe c
                ON e.id_classe = c.id
             INNER JOIN periode p
                ON e.id_periode = p.id
             WHERE e.id = :id"
        );
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }
    public function obtenirParClasseEtPeriode(int $idClasse, int $idPeriode): array {
        $requete = $this->pdo->prepare(
            "SELECT
                e.*,
                te.libelle AS type_evaluation,
                m.libelle AS matiere
             FROM evaluation e
             INNER JOIN type_evaluation te
                ON e.id_type_evaluation = te.id
             INNER JOIN matiere m
                ON e.id_matiere = m.id
             WHERE e.id_classe = :id_classe
             AND e.id_periode = :id_periode
             ORDER BY e.date_evaluation DESC"
        );
        $requete->execute([
            "id_classe" => $idClasse,
            "id_periode" => $idPeriode
        ]);
        return $requete->fetchAll();
    }
    public function ajouter(string $titre, string $dateEvaluation, int $idTypeEvaluation, int $idMatiere, int $idClasse, int $idPeriode): int {
        $requete = $this->pdo->prepare(
            "INSERT INTO evaluation
             (
                titre,
                date_evaluation,
                id_type_evaluation,
                id_matiere,
                id_classe,
                id_periode
             )
             VALUES
             (
                :titre,
                :date_evaluation,
                :id_type_evaluation,
                :id_matiere,
                :id_classe,
                :id_periode
             )"
        );
        $requete->execute([
            "titre" => $titre,
            "date_evaluation" => $dateEvaluation,
            "id_type_evaluation" => $idTypeEvaluation,
            "id_matiere" => $idMatiere,
            "id_classe" => $idClasse,
            "id_periode" => $idPeriode
        ]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, string $titre, string $dateEvaluation, int $idTypeEvaluation, int $idMatiere, int $idClasse, int $idPeriode): bool {
        $requete = $this->pdo->prepare(
            "UPDATE evaluation
             SET titre = :titre,
                 date_evaluation = :date_evaluation,
                 id_type_evaluation = :id_type_evaluation,
                 id_matiere = :id_matiere,
                 id_classe = :id_classe,
                 id_periode = :id_periode
             WHERE id = :id"
        );
        return $requete->execute([
            "id" => $id,
            "titre" => $titre,
            "date_evaluation" => $dateEvaluation,
            "id_type_evaluation" => $idTypeEvaluation,
            "id_matiere" => $idMatiere,
            "id_classe" => $idClasse,
            "id_periode" => $idPeriode
        ]);
    }
    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM evaluation WHERE id = :id"
        );
        return $requete->execute(["id" => $id]);
    }
}
