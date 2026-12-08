<?php
function calculerMoyenne($notes): float
{
    if (!is_array($notes) || $notes === []) {
        throw new InvalidArgumentException("La liste des notes est invalide ou vide.");
    }
    $total = 0.0;
    $totalCoeff = 0.0;
    foreach ($notes as $note) {
        if (!is_array($note) || !isset($note['note'], $note['coefficient'])) {
            throw new InvalidArgumentException("Chaque note doit être accompagnée d'un coefficient.");
        }
        if (!is_numeric($note['note']) || !is_numeric($note['coefficient'])) {
            throw new InvalidArgumentException("Les notes et les coefficients doivent être numériques.");
        }
        $valeur = (float) $note['note'];
        $coefficient = (float) $note['coefficient'];
        if (!is_finite($valeur) || $valeur < 0 || $valeur > 20) {
            throw new InvalidArgumentException("Les notes doivent être comprises entre 0 et 20.");
        }
        if (!is_finite($coefficient) || $coefficient <= 0) {
            throw new InvalidArgumentException("Les coefficients doivent être strictement positifs.");
        }
        $total += $valeur * $coefficient;
        $totalCoeff += $coefficient;
    }
    if (!is_finite($total) || !is_finite($totalCoeff) || $totalCoeff <= 0) {
        throw new InvalidArgumentException("Les valeurs utilisées pour calculer la moyenne sont invalides.");
    }
    $moyenne = $total / $totalCoeff;
    if (!is_finite($moyenne)) {
        throw new InvalidArgumentException("Le résultat du calcul de la moyenne est invalide.");
    }
    return $moyenne;
}
