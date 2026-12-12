import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  GraduationCap,
  Users,
  CalendarDays,
  Eye
} from "lucide-react";

import api from "../services/api.js";

import "../styles/eleves.css";

const formulaireInitial = {
  nom: "",
  prenom: "",
  date_naissance: ""
};

function Eleves() {

  const [eleves, setEleves] = useState([]);

  const [recherche, setRecherche] = useState("");

  const [formulaire, setFormulaire] = useState(formulaireInitial);

  const [editing, setEditing] = useState(null);

  const [formOpen, setFormOpen] = useState(false);

  const [historiqueOpen, setHistoriqueOpen] = useState(false);

  const [inscriptions, setInscriptions] = useState([]);

  const [eleveSelectionne, setEleveSelectionne] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // CHARGEMENT DES ELEVES

  async function chargerEleves() {

    setLoading(true);
    setError("");

    try {

      const response = await api.get("/eleves");

      if (response.data?.success !== true) {
        throw new Error("Impossible de récupérer les élèves.");
      }

      setEleves(response.data.data);

    } catch (err) {

      setError(
        err.response?.data?.message ||
        err.message ||
        "Erreur de chargement."
      );

    } finally {

      setLoading(false);

    }
  }

  useEffect(() => {
    chargerEleves();
  }, []);

  // RECHERCHE

  const elevesFiltres = useMemo(() => {

    return eleves.filter((eleve) => {

      const texte = `
        ${eleve.nom}
        ${eleve.prenom}
        ${eleve.matricule}
      `.toLowerCase();

      return texte.includes(recherche.toLowerCase());

    });

  }, [eleves, recherche]);

  // OUVERTURE DU FORMULAIRE

  function ouvrirFormulaire(eleve = null) {
  setEditing(eleve);
  setError("");
  setSuccess("");
  setFormulaire(
    eleve
      ? {
          nom: eleve.nom,
          prenom: eleve.prenom,
          date_naissance: eleve.date_naissance
        }
      : formulaireInitial
  );

  setFormOpen(true);
  }

  // ENREGISTREMENT

  async function enregistrerEleve(event) {

  event.preventDefault();

  setError("");
  setSuccess("");

  try {

    const payload = {
      nom: formulaire.nom.trim(),
      prenom: formulaire.prenom.trim(),
      date_naissance: formulaire.date_naissance
    };

    if (editing) {

      await api.put(`/eleves/${editing.id}`, payload);

      setSuccess("Élève modifié avec succès.");

    } else {

      const response = await api.post("/eleves", payload);

      setSuccess(
        `Élève ajouté avec succès. Matricule : ${response.data.data.matricule}`
      );

    }

    await chargerEleves();

    setFormOpen(false);
    setEditing(null);
    setFormulaire(formulaireInitial);

  } catch (err) {

    setError(
      err.response?.data?.message ||
      "Impossible d'enregistrer cet élève."
    );

  }
  }

  // SUPPRESSION

  async function supprimerEleve(eleve) {

    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer ${eleve.prenom} ${eleve.nom} ?`
    );

    if (!confirmation) return;

    try {

      await api.delete(`/eleves/${eleve.id}`);

      setSuccess("Élève supprimé avec succès.");

      await chargerEleves();

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Impossible de supprimer cet élève."
      );

    }
  }

  // HISTORIQUE DES INSCRIPTIONS

  async function afficherHistorique(eleve) {

    setEleveSelectionne(eleve);

    setHistoriqueOpen(true);

    setInscriptions([]);

    try {

      const response = await api.get(
        `/inscriptions?id_eleve=${eleve.id}`
      );

      if (response.data?.success !== true) {
        throw new Error("Impossible de récupérer les inscriptions.");
      }

      setInscriptions(response.data.data);

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Erreur lors du chargement des inscriptions."
      );

    }
  }

  return (

    <div className="academic-page eleves-page">

      {/* EN-TETE */}

      <header className="academic-page-header">

        <div>

          <h1>Gestion des élèves</h1>

          <p>
            Gérez les dossiers scolaires et les informations
            des élèves de votre établissement.
          </p>

        </div>

        <button
          className="academic-primary"
          onClick={() => ouvrirFormulaire()}
        >

          <Plus size={17} />

          Ajouter un élève

        </button>

      </header>

      {/* NOTIFICATIONS */}

      {error && (

        <div className="eleves-alert error" role="alert">

          {error}

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>

        </div>

      )}

      {success && (

        <div className="eleves-alert success" role="status">

          {success}

          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>

        </div>

      )}

      {/* STATISTIQUES */}

      <section className="eleves-stats">

        <article className="academic-card eleve-stat">

          <Users size={23} />

          <div>

            <span>Total des élèves</span>

            <strong>{eleves.length}</strong>

          </div>

        </article>

        <article className="academic-card eleve-stat">

          <GraduationCap size={23} />

          <div>

            <span>Dossiers enregistrés</span>

            <strong>{eleves.length}</strong>

          </div>

        </article>

        <article className="academic-card eleve-stat">

          <CalendarDays size={23} />

          <div>

            <span>Gestion scolaire</span>

            <strong>Active</strong>

          </div>

        </article>

      </section>

      {/* RECHERCHE */}

      <section className="academic-card eleves-toolbar">

        <Search size={18} />

        <input
          type="search"
          placeholder="Rechercher par nom, prénom ou matricule..."
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />

      </section>

      {/* TABLEAU */}

      <section className="academic-card eleves-table-card">

        <div className="eleves-table-heading">

          <h2>Liste des élèves</h2>

          <span>{elevesFiltres.length} résultat(s)</span>

        </div>

        <div className="academic-table-wrap">

          <table className="academic-table">

            <thead>

              <tr>

                <th>Matricule</th>

                <th>Nom et prénom</th>

                <th>Date de naissance</th>

                <th>Actions</th>

              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td colSpan="4">
                    Chargement des élèves...
                  </td>

                </tr>

              ) : elevesFiltres.length === 0 ? (

                <tr>

                  <td colSpan="4" className="academic-empty">
                    Aucun élève trouvé.
                  </td>

                </tr>

              ) : (

                elevesFiltres.map((eleve) => (

                  <tr key={eleve.id}>

                    <td>
                      <strong>{eleve.matricule}</strong>
                    </td>

                    <td>
                      {eleve.prenom} {eleve.nom}
                    </td>

                    <td>
                      {eleve.date_naissance}
                    </td>

                    <td>

                      <div className="eleves-actions">

                        <button
                          title="Voir les inscriptions"
                          onClick={() => afficherHistorique(eleve)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Modifier"
                          onClick={() => ouvrirFormulaire(eleve)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Supprimer"
                          onClick={() => supprimerEleve(eleve)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* FORMULAIRE AJOUT / MODIFICATION */}

      {formOpen && (

        <div className="eleves-modal-backdrop">

          <section className="eleves-modal academic-card">

            <header>

              <div>

                <h2>
                  {editing ? "Modifier un élève" : "Ajouter un élève"}
                </h2>

                <p>
                  Renseignez les informations scolaires.
                </p>

              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
              >

                <X size={20} />

              </button>

            </header>

            <form onSubmit={enregistrerEleve}>

              <div className="eleves-form-grid">

                <label>

                  Nom

                  <input
                    value={formulaire.nom}
                    onChange={(e) =>
                      setFormulaire({
                        ...formulaire,
                        nom: e.target.value
                      })
                    }
                    required
                  />

                </label>

                <label>

                  Prénom

                  <input
                    value={formulaire.prenom}
                    onChange={(e) =>
                      setFormulaire({
                        ...formulaire,
                        prenom: e.target.value
                      })
                    }
                    required
                  />

                </label>

              </div>

              <label>

                Date de naissance

                <input
                  type="date"
                  value={formulaire.date_naissance}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) =>
                    setFormulaire({
                      ...formulaire,
                      date_naissance: e.target.value
                    })
                  }
                  required
                />

              </label>

              <footer>

                <button
                  type="button"
                  className="academic-secondary"
                  onClick={() => setFormOpen(false)}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="academic-primary"
                >
                  {editing ? "Enregistrer" : "Ajouter l'élève"}
                </button>

              </footer>

            </form>

          </section>

        </div>

      )}

      {/* HISTORIQUE */}

      {historiqueOpen && (

        <div className="eleves-modal-backdrop">

          <section className="eleves-modal academic-card">

            <header>

              <div>

                <h2>Historique des inscriptions</h2>

                <p>
                  {eleveSelectionne?.prenom} {eleveSelectionne?.nom}
                </p>

              </div>

              <button
                onClick={() => setHistoriqueOpen(false)}
              >
                <X size={20} />
              </button>

            </header>

            {inscriptions.length === 0 ? (

              <p className="academic-empty">
                Aucune inscription enregistrée.
              </p>

            ) : (

              <div className="academic-table-wrap">

                <table className="academic-table">

                  <thead>

                    <tr>
                      <th>Classe</th>
                      <th>Série</th>
                      <th>Année scolaire</th>
                    </tr>

                  </thead>

                  <tbody>

                    {inscriptions.map((item) => (

                      <tr key={item.id}>

                        <td>{item.classe}</td>

                        <td>{item.serie}</td>

                        <td>{item.annee_scolaire}</td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        </div>

      )}

    </div>

  );

}

export default Eleves;