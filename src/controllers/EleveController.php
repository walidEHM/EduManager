<?php

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Eleve.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';

$methode = $_SERVER['REQUEST_METHOD'];

verifierRole([ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE]);

$eleve = new Eleve($pdo);

try {

    switch ($methode) {

        case 'GET':

            if (isset($_GET['id'])) {

                $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);

                if (!$id || $id <= 0) {
                    repondreErreur("Identifiant invalide.", 400);
                }

                $resultat = $eleve->obtenirParId($id);

                if (!$resultat) {
                    repondreErreur("Élève introuvable.", 404);
                }

                repondreSucces($resultat);
            }

            repondreSucces($eleve->obtenirTous());

        case 'POST':

            $donnees = json_decode(
                file_get_contents("php://input"),
                true
            );

            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
            }

            foreach (['nom', 'prenom', 'date_naissance'] as $champ) {

                if (
                    !isset($donnees[$champ]) ||
                    !is_string($donnees[$champ]) ||
                    trim($donnees[$champ]) === ''
                ) {
                    repondreErreur("Le champ $champ est obligatoire.", 400);
                }
            }

            $date = trim($donnees['date_naissance']);

            $dateValide = DateTimeImmutable::createFromFormat('!Y-m-d', $date);

            if (
                !$dateValide ||
                $dateValide->format('Y-m-d') !== $date ||
                $dateValide > new DateTimeImmutable('today')
            ) {
                repondreErreur("Date de naissance invalide.", 400);
            }

            $id = $eleve->ajouter(
                trim($donnees['nom']),
                trim($donnees['prenom']),
                $date
            );

            $nouvelEleve = $eleve->obtenirParId($id);

            repondreSucces([
                'id' => $id,
                'matricule' => $nouvelEleve['matricule'],
                'message' => 'Élève ajouté avec succès.'
            ], 201);

        case 'PUT':

            $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

            if (!$id || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }

            $donnees = json_decode(
                file_get_contents("php://input"),
                true
            );

            if (!is_array($donnees)) {
                repondreErreur("Données JSON invalides.", 400);
            }

            foreach (['nom', 'prenom', 'date_naissance'] as $champ) {

                if (
                    !isset($donnees[$champ]) ||
                    !is_string($donnees[$champ]) ||
                    trim($donnees[$champ]) === ''
                ) {
                    repondreErreur("Le champ $champ est obligatoire.", 400);
                }
            }

            $date = trim($donnees['date_naissance']);

            $dateValide = DateTimeImmutable::createFromFormat('!Y-m-d', $date);

            if (
                !$dateValide ||
                $dateValide->format('Y-m-d') !== $date ||
                $dateValide > new DateTimeImmutable('today')
            ) {
                repondreErreur("Date de naissance invalide.", 400);
            }

            if (!$eleve->obtenirParId($id)) {
                repondreErreur("Élève introuvable.", 404);
            }

            $eleve->modifier(
                $id,
                trim($donnees['nom']),
                trim($donnees['prenom']),
                $date
            );

            repondreSucces([
                'message' => 'Élève modifié avec succès.'
            ]);

        case 'DELETE':

            $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

            if (!$id || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }

            if (!$eleve->obtenirParId($id)) {
                repondreErreur("Élève introuvable.", 404);
            }

            $eleve->supprimer($id);

            repondreSucces([
                'message' => 'Élève supprimé avec succès.'
            ]);

        default:

            header('Allow: GET, POST, PUT, DELETE');

            repondreErreur("Méthode HTTP non autorisée.", 405);
    }

} catch (PDOException $e) {

    error_log($e->getMessage());

    if ($e->getCode() === '23000') {

        repondreErreur(
            "Une contrainte de la base de données empêche cette opération.",
            409
        );
    }

    repondreErreur("Erreur de base de données.", 500);

} catch (Throwable $e) {

    error_log($e->getMessage());

    repondreErreur("Une erreur interne est survenue.", 500);
}