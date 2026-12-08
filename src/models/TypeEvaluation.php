<?php
class TypeEvaluation
{
    public function __construct(private PDO $pdo) {}
    public function obtenirTous(): array { return $this->pdo->query("SELECT * FROM type_evaluation ORDER BY libelle")->fetchAll(); }
    public function obtenirParId(int $id): array|false { $q=$this->pdo->prepare('SELECT * FROM type_evaluation WHERE id=:id');$q->execute(['id'=>$id]);return $q->fetch(); }
    public function ajouter(string $libelle,float $poids=1.0): int { $q=$this->pdo->prepare('INSERT INTO type_evaluation(libelle,poids) VALUES(:l,:p)');$q->execute(['l'=>$libelle,'p'=>$poids]);return (int)$this->pdo->lastInsertId(); }
    public function modifier(int $id,string $libelle,float $poids): bool { $q=$this->pdo->prepare('UPDATE type_evaluation SET libelle=:l,poids=:p WHERE id=:id');return $q->execute(['id'=>$id,'l'=>$libelle,'p'=>$poids]); }
    public function supprimer(int $id): bool { $q=$this->pdo->prepare('DELETE FROM type_evaluation WHERE id=:id');return $q->execute(['id'=>$id]); }
}
