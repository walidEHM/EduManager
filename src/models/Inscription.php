<?php

class Inscription
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function obtenirToutes(): array
    {
        $sql = "SELECT i.*,
                       e.matricule,
                       e.nom AS nom_eleve,
                       e.prenom AS prenom_eleve,
                       c.libelle AS classe,
                       s.libelle AS serie,
                       a.libelle AS annee_scolaire
                FROM inscription i
                INNER JOIN eleve e ON e.id = i.id_eleve
                INNER JOIN classe c ON c.id = i.id_classe
                INNER JOIN serie s ON s.id = i.id_serie
                INNER JOIN annee_scolaire a ON a.id = i.id_annee_scolaire
                ORDER BY a.date_debut DESC, e.nom, e.prenom";

        return $this->pdo->query($sql)->fetchAll();
    }

    public function obtenirParEleve(int $idEleve): array
    {
        $sql = "SELECT i.*,
                       c.libelle AS classe,
                       s.libelle AS serie,
                       a.libelle AS annee_scolaire
                FROM inscription i
                INNER JOIN classe c ON c.id = i.id_classe
                INNER JOIN serie s ON s.id = i.id_serie
                INNER JOIN annee_scolaire a ON a.id = i.id_annee_scolaire
                WHERE i.id_eleve = :id
                ORDER BY a.date_debut DESC";

        $q = $this->pdo->prepare($sql);
        $q->execute(['id' => $idEleve]);

        return $q->fetchAll();
    }

    public function ajouter(
        string $date,
        int $eleve,
        int $classe,
        int $serie,
        int $annee
    ): int {

        // Vérifier l'existence de l'élève
        $q = $this->pdo->prepare(
            "SELECT id FROM eleve WHERE id = ?"
        );
        $q->execute([$eleve]);

        if (!$q->fetch()) {
            throw new InvalidArgumentException("Élève introuvable.");
        }

        // Vérifier l'existence de la classe
        $q = $this->pdo->prepare(
            "SELECT id FROM classe WHERE id = ?"
        );
        $q->execute([$classe]);

        if (!$q->fetch()) {
            throw new InvalidArgumentException("Classe introuvable.");
        }

        // Vérifier l'existence de la série
        $q = $this->pdo->prepare(
            "SELECT id FROM serie WHERE id = ?"
        );
        $q->execute([$serie]);

        if (!$q->fetch()) {
            throw new InvalidArgumentException("Série introuvable.");
        }

        // Vérifier l'existence de l'année scolaire
        $q = $this->pdo->prepare(
            "SELECT id FROM annee_scolaire WHERE id = ?"
        );
        $q->execute([$annee]);

        if (!$q->fetch()) {
            throw new InvalidArgumentException("Année scolaire introuvable.");
        }

        // Vérifier les doublons exacts
        $q = $this->pdo->prepare(
            "SELECT id FROM inscription
             WHERE id_eleve = ?
             AND id_classe = ?
             AND id_serie = ?
             AND id_annee_scolaire = ?"
        );

        $q->execute([$eleve, $classe, $serie, $annee]);

        if ($q->fetch()) {
            throw new InvalidArgumentException(
                "Cette inscription existe déjà."
            );
        }

        // Enregistrer l'inscription
        $q = $this->pdo->prepare(
            "INSERT INTO inscription
            (date_inscription, id_eleve, id_classe, id_serie, id_annee_scolaire)
            VALUES (?, ?, ?, ?, ?)"
        );

        $q->execute([$date, $eleve, $classe, $serie, $annee]);

        return (int) $this->pdo->lastInsertId();
    }

    public function supprimer(int $id): bool
    {
        $q = $this->pdo->prepare(
            "DELETE FROM inscription WHERE id = :id"
        );

        return $q->execute(['id' => $id]);
    }
}