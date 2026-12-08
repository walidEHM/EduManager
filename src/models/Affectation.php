<?php
class Affectation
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
                a.id_professeur,
                a.id_matiere,
                a.id_classe,
                a.id_annee_scolaire,
                CONCAT(p.nom, ' ', p.prenom) AS professeur,
                m.libelle AS matiere,
                c.libelle AS classe,
                an.libelle AS annee_scolaire
             FROM affectation a
             INNER JOIN professeur p ON a.id_professeur = p.id
             INNER JOIN matiere m ON a.id_matiere = m.id
             INNER JOIN classe c ON a.id_classe = c.id
             INNER JOIN annee_scolaire an ON a.id_annee_scolaire = an.id
             ORDER BY an.date_debut DESC, p.nom ASC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParProfesseur(int $idProfesseur): array
    {
        $requete = $this->pdo->prepare(
            "SELECT
                a.*,
                m.libelle AS matiere,
                c.libelle AS classe,
                an.libelle AS annee_scolaire
             FROM affectation a
             INNER JOIN matiere m ON a.id_matiere = m.id
             INNER JOIN classe c ON a.id_classe = c.id
             INNER JOIN annee_scolaire an ON a.id_annee_scolaire = an.id
             WHERE a.id_professeur = :id_professeur"
        );
        $requete->execute([
            "id_professeur" => $idProfesseur
        ]);
        return $requete->fetchAll();
    }
    public function obtenirParClasseEtAnnee(int $idClasse, int $idAnneeScolaire): array {
        $requete = $this->pdo->prepare(
            "SELECT
                a.*,
                CONCAT(p.nom, ' ', p.prenom) AS professeur,
                m.libelle AS matiere
             FROM affectation a
             INNER JOIN professeur p ON a.id_professeur = p.id
             INNER JOIN matiere m ON a.id_matiere = m.id
             WHERE a.id_classe = :id_classe
             AND a.id_annee_scolaire = :id_annee_scolaire"
        );
        $requete->execute([
            "id_classe" => $idClasse,
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
        return $requete->fetchAll();
    }
    public function ajouter(int $idProfesseur, int $idMatiere, int $idClasse, int $idAnneeScolaire): bool {
        $requete = $this->pdo->prepare(
            "INSERT INTO affectation
             (id_professeur, id_matiere, id_classe, id_annee_scolaire)
             VALUES
             (:id_professeur, :id_matiere, :id_classe, :id_annee_scolaire)"
        );
        return $requete->execute([
            "id_professeur" => $idProfesseur,
            "id_matiere" => $idMatiere,
            "id_classe" => $idClasse,
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
    }
    public function supprimer(int $idProfesseur, int $idMatiere, int $idClasse, int $idAnneeScolaire): bool {
        $requete = $this->pdo->prepare(
            "DELETE FROM affectation
             WHERE id_professeur = :id_professeur
             AND id_matiere = :id_matiere
             AND id_classe = :id_classe
             AND id_annee_scolaire = :id_annee_scolaire"
        );
        return $requete->execute([
            "id_professeur" => $idProfesseur,
            "id_matiere" => $idMatiere,
            "id_classe" => $idClasse,
            "id_annee_scolaire" => $idAnneeScolaire
        ]);
    }
}
