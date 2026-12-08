<?php
class Note
{
    private PDO $pdo;
    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }
    public function eleveInscritPourEvaluation(int $idEleve, int $idEvaluation): bool
    {
        $q=$this->pdo->prepare("SELECT 1 FROM inscription i INNER JOIN evaluation ev ON ev.id=:evaluation INNER JOIN periode p ON p.id=ev.id_periode WHERE i.id_eleve=:eleve AND i.id_classe=ev.id_classe AND i.id_annee_scolaire=p.id_annee_scolaire LIMIT 1");
        $q->execute(['eleve'=>$idEleve,'evaluation'=>$idEvaluation]);
        return (bool)$q->fetchColumn();
    }
    public function obtenirToutes(): array
    {
        $requete = $this->pdo->query(
            "SELECT
                n.*,
                e.nom AS nom_eleve,
                e.prenom AS prenom_eleve,
                ev.titre AS evaluation
             FROM note n
             INNER JOIN eleve e ON n.id_eleve = e.id
             INNER JOIN evaluation ev ON n.id_evaluation = ev.id
             ORDER BY e.nom ASC, e.prenom ASC"
        );
        return $requete->fetchAll();
    }
    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT
                n.*,
                e.nom AS nom_eleve,
                e.prenom AS prenom_eleve,
                ev.titre AS evaluation
             FROM note n
             INNER JOIN eleve e ON n.id_eleve = e.id
             INNER JOIN evaluation ev ON n.id_evaluation = ev.id
             WHERE n.id = :id"
        );
        $requete->execute(["id" => $id]);
        return $requete->fetch();
    }
    public function obtenirParEleve(int $idEleve): array
    {
        $requete = $this->pdo->prepare(
            "SELECT
                n.*,
                ev.titre AS evaluation,
                ev.date_evaluation
             FROM note n
             INNER JOIN evaluation ev ON n.id_evaluation = ev.id
             WHERE n.id_eleve = :id_eleve
             ORDER BY ev.date_evaluation DESC"
        );
        $requete->execute(["id_eleve" => $idEleve]);
        return $requete->fetchAll();
    }
    public function obtenirParEvaluation(int $idEvaluation): array
    {
        $requete = $this->pdo->prepare(
            "SELECT
                n.*,
                e.nom AS nom_eleve,
                e.prenom AS prenom_eleve,
                e.matricule
             FROM note n
             INNER JOIN eleve e ON n.id_eleve = e.id
             WHERE n.id_evaluation = :id_evaluation
             ORDER BY e.nom ASC, e.prenom ASC"
        );
        $requete->execute([
            "id_evaluation" => $idEvaluation
        ]);
        return $requete->fetchAll();
    }
    public function ajouter(float $valeur, int $idEleve, int $idEvaluation, int $idUtilisateur): int {
        $requete = $this->pdo->prepare(
            "INSERT INTO note
             (
                valeur,
                statut_validation,
                date_saisie,
                id_eleve,
                id_evaluation,
                id_utilisateur
             )
             VALUES
             (
                :valeur,
                'saisie',
                CURRENT_TIMESTAMP,
                :id_eleve,
                :id_evaluation,
                :id_utilisateur
             )"
        );
        $requete->execute([
            "valeur" => $valeur,
            "id_eleve" => $idEleve,
            "id_evaluation" => $idEvaluation,
            "id_utilisateur" => $idUtilisateur
        ]);
        return (int) $this->pdo->lastInsertId();
    }
    public function modifier(int $id, float $valeur, int $idUtilisateur): bool {
        $requete = $this->pdo->prepare(
            "UPDATE note
             SET valeur = :valeur, statut_validation = 'saisie'
             WHERE id = :id
             AND id_utilisateur = :id_utilisateur
             AND statut_validation IN ('saisie','rejetee')"
        );
        return $requete->execute([
            "id" => $id,
            "valeur" => $valeur,
            "id_utilisateur" => $idUtilisateur
        ]);
    }
    public function supprimer(int $id, int $idUtilisateur): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM note
             WHERE id = :id
             AND id_utilisateur = :id_utilisateur
             AND statut_validation = 'saisie'"
        );
        return $requete->execute([
            "id" => $id,
            "id_utilisateur" => $idUtilisateur
        ]);
    }
}
