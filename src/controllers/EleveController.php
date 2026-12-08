<?php
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../models/Eleve.php';
require_once __DIR__ . '/../utils/Reponse.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/AuthMiddleware.php';
verifierRole($_SERVER['REQUEST_METHOD'] === 'GET' ? [ROLE_DIRECTEUR, ROLE_ADMIN_PEDAGOGIQUE] : [ROLE_DIRECTEUR]);
$eleve = new Eleve($pdo);
$methode = $_SERVER['REQUEST_METHOD'];
$dateNaissanceValide = static function (string $date): bool {
    $dateFormatee = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    return $dateFormatee !== false
        && $dateFormatee->format('Y-m-d') === $date
        && $dateFormatee <= new DateTimeImmutable('today');
};
$obtenirDonnees = static function (): array {
    $donnees = json_decode(
        file_get_contents("php://input"),
        true
    );
    if (!is_array($donnees)) {
        repondreErreur("Données JSON invalides.", 400);
    }
    return $donnees;
};
$validerChampsEleve = static function (array $donnees) use ($dateNaissanceValide): array {
    foreach (['matricule', 'nom', 'prenom', 'date_naissance'] as $champ) {
        if (
            !isset($donnees[$champ]) ||
            !is_string($donnees[$champ]) ||
            trim($donnees[$champ]) === ''
        ) {
            repondreErreur("Le champ $champ est obligatoire.", 400);
        }
    }
    $matricule = trim($donnees['matricule']);
    $nom = trim($donnees['nom']);
    $prenom = trim($donnees['prenom']);
    $dateNaissance = trim($donnees['date_naissance']);
    if (!$dateNaissanceValide($dateNaissance)) {
        repondreErreur("La date de naissance est invalide.", 400);
    }
    return [
        'matricule' => $matricule,
        'nom' => $nom,
        'prenom' => $prenom,
        'date_naissance' => $dateNaissance
    ];
};
try {
    switch ($methode) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);
                if ($id === false || $id <= 0) {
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
            $donnees = $obtenirDonnees();
            $donnees = $validerChampsEleve($donnees);
            $id = $eleve->ajouter(
                $donnees['matricule'],
                $donnees['nom'],
                $donnees['prenom'],
                $donnees['date_naissance']
            );
            repondreSucces([
                "id" => $id,
                "message" => "Élève ajouté avec succès."
            ], 201);
        case 'PUT':
            $id = filter_var(
                $_GET['id'] ?? null,
                FILTER_VALIDATE_INT
            );
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }
            $donnees = $obtenirDonnees();
            $donnees = $validerChampsEleve($donnees);
            if (!$eleve->obtenirParId($id)) {
                repondreErreur("Élève introuvable.", 404);
            }
            $eleve->modifier(
                $id,
                $donnees['matricule'],
                $donnees['nom'],
                $donnees['prenom'],
                $donnees['date_naissance']
            );
            repondreSucces([
                "message" => "Élève modifié avec succès."
            ]);
        case 'DELETE':
            $id = filter_var(
                $_GET['id'] ?? null,
                FILTER_VALIDATE_INT
            );
            if ($id === false || $id === null || $id <= 0) {
                repondreErreur("Identifiant invalide.", 400);
            }
            if (!$eleve->obtenirParId($id)) {
                repondreErreur("Élève introuvable.", 404);
            }
            $eleve->supprimer($id);
            repondreSucces([
                "message" => "Élève supprimé avec succès."
            ]);
        default:
            repondreErreur("Méthode HTTP non autorisée.", 405);
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        repondreErreur(
            "Impossible d'effectuer cette opération : l'élève est probablement lié à des notes ou à d'autres données.",
            409
        );
    }
    error_log($e->getMessage());
    repondreErreur(
        "Une erreur liée à la base de données est survenue.",
        500
    );
} catch (Throwable $e) {
    error_log($e->getMessage());
    repondreErreur(
        "Une erreur interne est survenue.",
        500
    );
}
