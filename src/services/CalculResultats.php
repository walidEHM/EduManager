<?php
require_once __DIR__ . '/CalculMoyenne.php';
function calculerMoyenneGenerale($matieres): array
{
    if (!is_array($matieres) || $matieres === []) {
        throw new InvalidArgumentException("La liste des matières est invalide ou vide.");
    }
    $notes = [];
    $totalCoeff = 0.0;
    foreach ($matieres as $matiere) {
        if (!is_array($matiere) || !isset($matiere['moyenne'], $matiere['coefficient'])) {
            throw new InvalidArgumentException("Chaque matière doit posséder une moyenne et un coefficient.");
        }
        if (!is_numeric($matiere['moyenne']) || !is_finite((float) $matiere['moyenne']) || (float) $matiere['moyenne'] < 0 || (float) $matiere['moyenne'] > 20) {
            throw new InvalidArgumentException("Une moyenne doit être comprise entre 0 et 20.");
        }
        if (!is_numeric($matiere['coefficient']) || !is_finite((float) $matiere['coefficient']) || (float) $matiere['coefficient'] <= 0) {
            throw new InvalidArgumentException("Un coefficient doit être un nombre strictement positif.");
        }
        $moyenne = (float) $matiere['moyenne'];
        $coefficient = (float) $matiere['coefficient'];
        $notes[] = ['note' => $moyenne, 'coefficient' => $coefficient];
        $totalCoeff += $coefficient;
    }
    if (!is_finite($totalCoeff)) {
        throw new InvalidArgumentException("La somme des coefficients est invalide.");
    }
    return ['moyenne_generale' => calculerMoyenne($notes), 'nombre_matieres' => count($matieres), 'total_coefficients' => $totalCoeff];
}
function deliberation($moyenne): array
{
    if (!is_numeric($moyenne) || !is_finite((float) $moyenne) || (float) $moyenne < 0 || (float) $moyenne > 20) {
        throw new InvalidArgumentException("La moyenne générale doit être comprise entre 0 et 20.");
    }
    $moyenne = (float) $moyenne;
    if ($moyenne < 10) {
        return ['deliberation' => 'ajourné', 'mention' => ''];
    }
    if ($moyenne < 12) {
        $mention = 'Passable';
    } elseif ($moyenne < 14) {
        $mention = 'Assez bien';
    } elseif ($moyenne < 16) {
        $mention = 'Bien';
    } elseif ($moyenne < 18) {
        $mention = 'Très bien';
    } else {
        $mention = 'Excellent';
    }
    return ['deliberation' => 'admis', 'mention' => $mention];
}
function calculResultats($matieres): array
{
    $moyenne = calculerMoyenneGenerale($matieres);
    $decision = deliberation($moyenne['moyenne_generale']);
    return ['moyenne_generale' => $moyenne['moyenne_generale'], 'nombre_matieres' => $moyenne['nombre_matieres'], 'total_coefficients' => $moyenne['total_coefficients'], 'deliberation' => $decision['deliberation'], 'mention' => $decision['mention']];
}
function calculer_resultats_classe($eleves): array
{
    if (!is_array($eleves) || $eleves === []) {
        throw new InvalidArgumentException("La liste des élèves est invalide ou vide.");
    }
    $resultatsEleves = [];
    foreach ($eleves as $eleve) {
        if (!is_array($eleve) || !isset($eleve['nom']) || !is_string($eleve['nom']) || trim($eleve['nom']) === '') {
            throw new InvalidArgumentException("Un élève ne possède pas de nom valide.");
        }
        if (!isset($eleve['matieres']) || !is_array($eleve['matieres']) || $eleve['matieres'] === []) {
            throw new InvalidArgumentException("Les matières d'un élève sont absentes ou invalides.");
        }
        $resultatsEleves[] = ['nom' => trim($eleve['nom']), ...calculResultats($eleve['matieres'])];
    }
    return $resultatsEleves;
}
function classerEleves($eleves): array
{
    if (!is_array($eleves) || $eleves === []) {
        throw new InvalidArgumentException("La liste des résultats est invalide ou vide.");
    }
    foreach ($eleves as $eleve) {
        if (!is_array($eleve) || !isset($eleve['moyenne_generale']) || !is_numeric($eleve['moyenne_generale']) || !is_finite((float) $eleve['moyenne_generale']) || (float) $eleve['moyenne_generale'] < 0 || (float) $eleve['moyenne_generale'] > 20) {
            throw new InvalidArgumentException("Chaque élève doit posséder une moyenne générale valide.");
        }
    }
    usort($eleves, static fn($a, $b) => (float) $b['moyenne_generale'] <=> (float) $a['moyenne_generale']);
    $rang = 1;
    $rangPrecedent = 0;
    $moyennePrecedente = null;
    foreach ($eleves as &$eleve) {
        $moyenneActuelle = round((float) $eleve['moyenne_generale'], 2);
        if ($moyennePrecedente !== null && $moyenneActuelle === $moyennePrecedente) {
            $eleve['rang'] = $rangPrecedent;
        } else {
            $eleve['rang'] = $rang;
            $rangPrecedent = $rang;
            $moyennePrecedente = $moyenneActuelle;
        }
        $rang++;
    }
    unset($eleve);
    return $eleves;
}
