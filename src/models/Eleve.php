<?php

class Eleve
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function obtenirTous(): array
    {
        $requete = $this->pdo->query(
            "SELECT id, matricule, nom, prenom, date_naissance
             FROM eleve
             ORDER BY nom ASC, prenom ASC"
        );

        return $requete->fetchAll();
    }

    public function obtenirParId(int $id): array|false
    {
        $requete = $this->pdo->prepare(
            "SELECT id, matricule, nom, prenom, date_naissance
             FROM eleve
             WHERE id = :id"
        );

        $requete->execute(['id' => $id]);

        return $requete->fetch();
    }

    public function ajouter(
        string $nom,
        string $prenom,
        string $dateNaissance
    ): int {

        $this->pdo->beginTransaction();

        try {

            // Matricule temporaire unique
            $temporaire = 'TMP-' . bin2hex(random_bytes(16));

            // Création de l'élève
            $requete = $this->pdo->prepare(
                "INSERT INTO eleve
                (matricule, nom, prenom, date_naissance)
                VALUES
                (:matricule, :nom, :prenom, :date_naissance)"
            );

            $requete->execute([
                'matricule' => $temporaire,
                'nom' => $nom,
                'prenom' => $prenom,
                'date_naissance' => $dateNaissance
            ]);

            // Récupération de l'identifiant automatique
            $id = (int) $this->pdo->lastInsertId();

            // Génération du matricule définitif
            $matricule = 'ELV-' . str_pad(
                (string) $id,
                6,
                '0',
                STR_PAD_LEFT
            );

            // Mise à jour du matricule
            $requete = $this->pdo->prepare(
                "UPDATE eleve
                 SET matricule = :matricule
                 WHERE id = :id"
            );

            $requete->execute([
                'matricule' => $matricule,
                'id' => $id
            ]);

            $this->pdo->commit();

            return $id;

        } catch (Throwable $e) {

            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            throw $e;
        }
    }

    public function modifier(
        int $id,
        string $nom,
        string $prenom,
        string $dateNaissance
    ): bool {

        $requete = $this->pdo->prepare(
            "UPDATE eleve
             SET nom = :nom,
                 prenom = :prenom,
                 date_naissance = :date_naissance
             WHERE id = :id"
        );

        return $requete->execute([
            'id' => $id,
            'nom' => $nom,
            'prenom' => $prenom,
            'date_naissance' => $dateNaissance
        ]);
    }

    public function supprimer(int $id): bool
    {
        $requete = $this->pdo->prepare(
            "DELETE FROM eleve WHERE id = :id"
        );

        return $requete->execute(['id' => $id]);
    }
}