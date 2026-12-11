
-- Projet 3 : Module de gestion des notes


SET NAMES utf8mb4;

-- Création non destructive : aucune base existante n’est supprimée.

CREATE DATABASE IF NOT EXISTS gestion_notes
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE gestion_notes;


-- 1. Tables "parents" (aucune cle etrangere)


CREATE TABLE IF NOT EXISTS annee_scolaire (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    libelle     VARCHAR(50) NOT NULL UNIQUE,          
    date_debut  DATE NOT NULL,
    date_fin    DATE NOT NULL,
    CONSTRAINT ck_annee_dates CHECK (date_fin > date_debut)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS classe (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE,
    niveau   VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS serie (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS matiere (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS type_evaluation (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE              -- Interrogation, Devoir 1, Devoir 2
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS instance_validation (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    libelle  VARCHAR(50) NOT NULL UNIQUE,
    ordre    INT NOT NULL UNIQUE                      -- 1 = enseignant, 2 = administrateur pedagogique
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS eleve (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    matricule       VARCHAR(50) NOT NULL UNIQUE,
    nom             VARCHAR(50) NOT NULL,
    prenom          VARCHAR(50) NOT NULL,
    date_naissance  DATE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS professeur (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    nom        VARCHAR(50) NOT NULL,
    prenom     VARCHAR(50) NOT NULL,
    email      VARCHAR(100) NOT NULL UNIQUE,
    telephone  VARCHAR(20)
) ENGINE=InnoDB;


-- 2. Tables de niveau 2


CREATE TABLE IF NOT EXISTS periode (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    libelle            VARCHAR(50) NOT NULL,
    `type`             VARCHAR(20) NOT NULL,
    date_debut         DATE NOT NULL,
    date_fin           DATE NOT NULL,
    id_annee_scolaire  INT NOT NULL,
    CONSTRAINT ck_periode_type  CHECK (`type` IN ('semestre', 'trimestre')),
    CONSTRAINT ck_periode_dates CHECK (date_fin > date_debut),
    CONSTRAINT uq_periode UNIQUE (id_annee_scolaire, libelle),
    CONSTRAINT fk_periode_annee
        FOREIGN KEY (id_annee_scolaire) REFERENCES annee_scolaire(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Compte utilisateur. Cree par le directeur / l'administrateur pedagogique
-- SANS mot de passe (statut 'en_attente'), puis finalise via l'invitation.
CREATE TABLE IF NOT EXISTS utilisateur (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(100) NOT NULL UNIQUE,
    mot_de_passe   VARCHAR(255) NULL,                 -- hash ; vide tant que le compte n'est pas active
    statut         VARCHAR(20) NOT NULL DEFAULT 'en_attente',
    id_role        INT NOT NULL,
    id_eleve       INT NULL UNIQUE,                   -- NULL si le compte n'est pas un eleve
    id_professeur  INT NULL UNIQUE,                   -- NULL si le compte n'est pas un professeur
    CONSTRAINT ck_utilisateur_statut CHECK (statut IN ('en_attente', 'actif')),
    -- un compte actif doit obligatoirement avoir un mot de passe
    CONSTRAINT ck_utilisateur_mdp CHECK (statut = 'en_attente' OR mot_de_passe IS NOT NULL),
    CONSTRAINT fk_utilisateur_role
        FOREIGN KEY (id_role) REFERENCES role(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_utilisateur_eleve
        FOREIGN KEY (id_eleve) REFERENCES eleve(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_utilisateur_professeur
        FOREIGN KEY (id_professeur) REFERENCES professeur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Invitation : une ligne par envoi. Renvoyer une invitation = nouvelle ligne.
-- On stocke l'EMPREINTE (hash SHA-256 en hexadecimal = 64 caracteres) du jeton,
-- jamais le jeton lui-meme. Expiree : date_expiration depassee.
-- Utilisee : date_utilisation renseignee.
CREATE TABLE IF NOT EXISTS invitation (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    jeton_hash        VARCHAR(64) NOT NULL UNIQUE,
    date_creation     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_expiration   DATETIME NOT NULL,              -- date_creation + 48 h, calculee par le backend
    date_utilisation  DATETIME NULL,
    id_utilisateur    INT NOT NULL,                   -- l'invite
    id_expediteur     INT NOT NULL,                   -- celui qui a envoye l'invitation
    CONSTRAINT ck_invitation_dates CHECK (date_expiration > date_creation),
    CONSTRAINT fk_invitation_invite
        FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_invitation_expediteur
        FOREIGN KEY (id_expediteur) REFERENCES utilisateur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Inscription : classe ET serie d'un eleve pour une annee scolaire.
-- Pour les classes sans serie, utiliser la serie "Tronc commun".

CREATE TABLE IF NOT EXISTS inscription (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    date_inscription   DATE NOT NULL,
    id_eleve           INT NOT NULL,
    id_classe          INT NOT NULL,
    id_serie           INT NOT NULL,
    id_annee_scolaire  INT NOT NULL,
    CONSTRAINT uq_inscription_eleve_annee UNIQUE (id_eleve, id_annee_scolaire),
    CONSTRAINT fk_inscription_eleve
        FOREIGN KEY (id_eleve) REFERENCES eleve(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_classe
        FOREIGN KEY (id_classe) REFERENCES classe(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_serie
        FOREIGN KEY (id_serie) REFERENCES serie(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inscription_annee
        FOREIGN KEY (id_annee_scolaire) REFERENCES annee_scolaire(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;


-- 3. Tables de niveau 3


CREATE TABLE IF NOT EXISTS evaluation (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    titre               VARCHAR(100) NOT NULL,
    date_evaluation     DATE NOT NULL,
    id_type_evaluation  INT NOT NULL,
    id_matiere          INT NOT NULL,
    id_classe           INT NOT NULL,
    id_periode          INT NOT NULL,
    CONSTRAINT fk_evaluation_type
        FOREIGN KEY (id_type_evaluation) REFERENCES type_evaluation(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_evaluation_matiere
        FOREIGN KEY (id_matiere) REFERENCES matiere(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_evaluation_classe
        FOREIGN KEY (id_classe) REFERENCES classe(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_evaluation_periode
        FOREIGN KEY (id_periode) REFERENCES periode(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Association "definir un coefficient" : cle primaire composee
CREATE TABLE IF NOT EXISTS coefficient (
    id_classe   INT NOT NULL,
    id_serie    INT NOT NULL,
    id_matiere  INT NOT NULL,
    valeur      DECIMAL(3,1) NOT NULL,
    PRIMARY KEY (id_classe, id_serie, id_matiere),
    CONSTRAINT ck_coefficient_valeur CHECK (valeur > 0),
    CONSTRAINT fk_coef_classe
        FOREIGN KEY (id_classe) REFERENCES classe(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_coef_serie
        FOREIGN KEY (id_serie) REFERENCES serie(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_coef_matiere
        FOREIGN KEY (id_matiere) REFERENCES matiere(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Association "enseigner" : qui enseigne quelle matiere, dans quelle classe, quelle annee
CREATE TABLE IF NOT EXISTS affectation (
    id_professeur      INT NOT NULL,
    id_matiere         INT NOT NULL,
    id_classe          INT NOT NULL,
    id_annee_scolaire  INT NOT NULL,
    PRIMARY KEY (id_professeur, id_matiere, id_classe, id_annee_scolaire),
    CONSTRAINT fk_affectation_professeur
        FOREIGN KEY (id_professeur) REFERENCES professeur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_affectation_matiere
        FOREIGN KEY (id_matiere) REFERENCES matiere(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_affectation_classe
        FOREIGN KEY (id_classe) REFERENCES classe(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_affectation_annee
        FOREIGN KEY (id_annee_scolaire) REFERENCES annee_scolaire(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Deliberation d'une classe pour une periode.
-- id_periode vide = deliberation annuelle.
-- cette verification est faite par le backend.
CREATE TABLE IF NOT EXISTS deliberation (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    date_deliberation  DATE NOT NULL,
    statut             VARCHAR(20) NOT NULL DEFAULT 'ouverte',
    id_classe          INT NOT NULL,
    id_annee_scolaire  INT NOT NULL,
    id_periode         INT NULL,
    CONSTRAINT ck_deliberation_statut CHECK (statut IN ('ouverte', 'cloturee')),
    CONSTRAINT uq_deliberation UNIQUE (id_classe, id_annee_scolaire, id_periode),
    CONSTRAINT fk_deliberation_classe
        FOREIGN KEY (id_classe) REFERENCES classe(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_deliberation_annee
        FOREIGN KEY (id_annee_scolaire) REFERENCES annee_scolaire(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_deliberation_periode
        FOREIGN KEY (id_periode) REFERENCES periode(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;


-- 4. Notes, validation et resultats


CREATE TABLE IF NOT EXISTS note (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    valeur             DECIMAL(4,2) NOT NULL,
    statut_validation  VARCHAR(20) NOT NULL DEFAULT 'saisie',
    date_saisie        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_eleve           INT NOT NULL,
    id_evaluation      INT NOT NULL,
    id_utilisateur     INT NOT NULL,                  -- qui a saisi la note
    CONSTRAINT ck_note_valeur CHECK (valeur >= 0 AND valeur <= 20),
    CONSTRAINT ck_note_statut CHECK (statut_validation IN
        ('saisie', 'validee_enseignant', 'validee', 'rejetee')),
    CONSTRAINT uq_note_eleve_evaluation UNIQUE (id_eleve, id_evaluation),
    CONSTRAINT fk_note_eleve
        FOREIGN KEY (id_eleve) REFERENCES eleve(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_note_evaluation
        FOREIGN KEY (id_evaluation) REFERENCES evaluation(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_note_utilisateur
        FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Historique des validations : on AJOUTE des lignes, on n'en modifie jamais.
-- Pas de contrainte d'unicite : une note rejetee puis resoumise
-- a plusieurs lignes pour la meme instance.
CREATE TABLE IF NOT EXISTS validation (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    decision                VARCHAR(20) NOT NULL,
    commentaire             VARCHAR(255) NULL,
    date_validation         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_note                 INT NOT NULL,
    id_instance_validation  INT NOT NULL,
    id_utilisateur          INT NOT NULL,             -- qui a pris la decision
    CONSTRAINT ck_validation_decision CHECK (decision IN ('validee', 'rejetee')),
    CONSTRAINT fk_validation_note
        FOREIGN KEY (id_note) REFERENCES note(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_validation_instance
        FOREIGN KEY (id_instance_validation) REFERENCES instance_validation(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_validation_utilisateur
        FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Resultat d'un eleve a une deliberation (instantane fige)
CREATE TABLE IF NOT EXISTS resultat (
    id_deliberation   INT NOT NULL,
    id_eleve          INT NOT NULL,
    moyenne_generale  DECIMAL(4,2) NOT NULL,
    rang              INT NOT NULL,
    decision          VARCHAR(50) NOT NULL,
    appreciation      VARCHAR(255) NULL,
    PRIMARY KEY (id_deliberation, id_eleve),
    CONSTRAINT ck_resultat_moyenne CHECK (moyenne_generale >= 0 AND moyenne_generale <= 20),
    CONSTRAINT ck_resultat_rang CHECK (rang >= 1),
    CONSTRAINT fk_resultat_deliberation
        FOREIGN KEY (id_deliberation) REFERENCES deliberation(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_resultat_eleve
        FOREIGN KEY (id_eleve) REFERENCES eleve(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Moyenne d'un eleve dans une matiere a une deliberation (instantane fige)
CREATE TABLE IF NOT EXISTS moyenne_matiere (
    id_deliberation  INT NOT NULL,
    id_eleve         INT NOT NULL,
    id_matiere       INT NOT NULL,
    moyenne          DECIMAL(4,2) NOT NULL,
    PRIMARY KEY (id_deliberation, id_eleve, id_matiere),
    CONSTRAINT ck_moyenne_matiere CHECK (moyenne >= 0 AND moyenne <= 20),
    CONSTRAINT fk_moymat_deliberation
        FOREIGN KEY (id_deliberation) REFERENCES deliberation(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_moymat_eleve
        FOREIGN KEY (id_eleve) REFERENCES eleve(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_moymat_matiere
        FOREIGN KEY (id_matiere) REFERENCES matiere(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;


-- 5. Donnees de reference (necessaires au fonctionnement des regles)
--    Ce ne sont pas des donnees de test : les donnees fictives
--    (eleves, classes, notes...) sont a ajouter separement.


INSERT IGNORE INTO instance_validation (libelle, ordre) VALUES
    ('Enseignant', 1),
    ('Administrateur pédagogique', 2);

INSERT IGNORE INTO type_evaluation (libelle) VALUES
    ('Interrogation'),
    ('Devoir 1'),
    ('Devoir 2');

INSERT IGNORE INTO role (libelle) VALUES
    ('Directeur'),
    ('Administrateur pédagogique'),
    ('Enseignant'),
    ('Élève');

-- Serie utilisee pour les classes qui n'ont pas de serie
INSERT IGNORE INTO serie (libelle) VALUES
    ('Tronc commun');


-- Rappel : le tout premier compte (directeur) ne peut pas etre invite par personne.
--  Il sera cree directement dans la table utilisateur
-- (avec un mot de passe hache, statut 'actif'), par le backend.

