-- Migration non destructive pour la base gestion_notes existante.
-- Sauvegardez la base avant exécution. Compatible MySQL 8 / MariaDB récent.
USE gestion_notes;

CREATE TABLE IF NOT EXISTS parent (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(50) NOT NULL,
    prenom VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    telephone VARCHAR(20) NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parent_eleve (
    id_parent INT NOT NULL,
    id_eleve INT NOT NULL,
    lien_parente VARCHAR(30) NULL,
    PRIMARY KEY (id_parent,id_eleve),
    CONSTRAINT fk_parent_eleve_parent FOREIGN KEY (id_parent) REFERENCES parent(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_parent_eleve_eleve FOREIGN KEY (id_eleve) REFERENCES eleve(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parametre_etablissement (
    id TINYINT PRIMARY KEY,
    nom_etablissement VARCHAR(150) NOT NULL DEFAULT 'Établissement scolaire',
    email_contact VARCHAR(100) NULL,
    telephone VARCHAR(30) NULL,
    adresse VARCHAR(255) NULL,
    bareme DECIMAL(5,2) NOT NULL DEFAULT 20.00,
    precision_note DECIMAL(3,2) NOT NULL DEFAULT 0.50,
    id_annee_scolaire INT NULL,
    type_periode VARCHAR(20) NOT NULL DEFAULT 'trimestre',
    CONSTRAINT fk_parametre_annee FOREIGN KEY (id_annee_scolaire) REFERENCES annee_scolaire(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur INT NOT NULL,
    titre VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    lu TINYINT(1) NOT NULL DEFAULT 0,
    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_utilisateur FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_notification_user_date (id_utilisateur,date_creation)
) ENGINE=InnoDB;

-- Ajout idempotent des colonnes de profil et du lien Parent.
DROP PROCEDURE IF EXISTS migration_utilisateur_parent;
DELIMITER $$
CREATE PROCEDURE migration_utilisateur_parent()
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='utilisateur' AND column_name='id_parent') THEN
        ALTER TABLE utilisateur ADD COLUMN id_parent INT NULL AFTER id_professeur;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='utilisateur' AND column_name='nom') THEN
        ALTER TABLE utilisateur ADD COLUMN nom VARCHAR(50) NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='utilisateur' AND column_name='prenom') THEN
        ALTER TABLE utilisateur ADD COLUMN prenom VARCHAR(50) NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='utilisateur' AND column_name='telephone') THEN
        ALTER TABLE utilisateur ADD COLUMN telephone VARCHAR(20) NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='type_evaluation' AND column_name='poids') THEN
        ALTER TABLE type_evaluation ADD COLUMN poids DECIMAL(5,2) NOT NULL DEFAULT 1.00;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name='utilisateur' AND constraint_name='fk_utilisateur_parent') THEN
        ALTER TABLE utilisateur ADD CONSTRAINT fk_utilisateur_parent FOREIGN KEY (id_parent) REFERENCES parent(id) ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='utilisateur' AND index_name='uq_utilisateur_parent') THEN
        ALTER TABLE utilisateur ADD UNIQUE KEY uq_utilisateur_parent (id_parent);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name='utilisateur' AND constraint_name='ck_utilisateur_statut') THEN
        ALTER TABLE utilisateur DROP CONSTRAINT ck_utilisateur_statut;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name='utilisateur' AND constraint_name='ck_utilisateur_statut_v2') THEN
        ALTER TABLE utilisateur ADD CONSTRAINT ck_utilisateur_statut_v2 CHECK (statut IN ('en_attente','actif','desactive'));
    END IF;
END$$
DELIMITER ;
CALL migration_utilisateur_parent();
DROP PROCEDURE migration_utilisateur_parent;

INSERT INTO role(libelle) SELECT 'Parent' WHERE NOT EXISTS (SELECT 1 FROM role WHERE LOWER(libelle)=LOWER('Parent'));
INSERT INTO parametre_etablissement(id,nom_etablissement) VALUES(1,'Établissement scolaire') ON DUPLICATE KEY UPDATE id=id;

-- Pondération initiale configurable : une interrogation vaut 1, un devoir vaut 2.
UPDATE type_evaluation SET poids=1.00 WHERE LOWER(libelle) LIKE '%interrogation%';
UPDATE type_evaluation SET poids=2.00 WHERE LOWER(libelle) LIKE '%devoir%';
UPDATE utilisateur SET statut='actif' WHERE id_role=1 AND statut='desactive';
