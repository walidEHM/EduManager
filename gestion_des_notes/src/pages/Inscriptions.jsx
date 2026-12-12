import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Trash2,
  X,
  ClipboardList
} from "lucide-react";

import api from "../services/api.js";
import "../styles/inscriptions.css";

function getDateLocale() {
  const date = new Date();
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, "0");
  const jour = String(date.getDate()).padStart(2, "0");

  return `${annee}-${mois}-${jour}`;
}

const initialForm = {
  id_eleve: "",
  id_classe: "",
  id_serie: "",
  id_annee_scolaire: "",
  date_inscription: getDateLocale()
};

function Inscriptions() {
  const [inscriptions, setInscriptions] = useState([]);
  const [eleves, setEleves] = useState([]);
  const [classes, setClasses] = useState([]);
  const [series, setSeries] = useState([]);
  const [annees, setAnnees] = useState([]);

  const [form, setForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // CHARGEMENT DES DONNEES

  async function chargerDonnees() {
    setLoading(true);
    setError("");

    try {
      const [
        inscriptionsRes,
        elevesRes,
        classesRes,
        seriesRes,
        anneesRes
      ] = await Promise.all([
        api.get("/inscriptions"),
        api.get("/eleves"),
        api.get("/classes"),
        api.get("/series"),
        api.get("/annees-scolaires")
      ]);

      const responses = [
        inscriptionsRes,
        elevesRes,
        classesRes,
        seriesRes,
        anneesRes
      ];

      const donneesValides = responses.every(
        response =>
          response.data?.success === true &&
          Array.isArray(response.data.data)
      );

      if (!donneesValides) {
        throw new Error("Réponse invalide du serveur.");
      }

      setInscriptions(inscriptionsRes.data.data);
      setEleves(elevesRes.data.data);
      setClasses(classesRes.data.data);
      setSeries(seriesRes.data.data);
      setAnnees(anneesRes.data.data);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Impossible de charger les données."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    chargerDonnees();
  }, []);

  // RECHERCHE

  const filtered = useMemo(() => {
    const recherche = search.toLowerCase().trim();

    return inscriptions.filter(item => {
      const texte = `
        ${item.matricule}
        ${item.nom_eleve}
        ${item.prenom_eleve}
        ${item.classe}
        ${item.serie}
        ${item.annee_scolaire}
      `.toLowerCase();

      return texte.includes(recherche);
    });
  }, [inscriptions, search]);

  // OUVERTURE DU FORMULAIRE

  function ouvrirFormulaire() {
    setForm({
      ...initialForm,
      date_inscription: getDateLocale()
    });

    setError("");
    setSuccess("");
    setFormOpen(true);
  }

  // MODIFICATION DU FORMULAIRE

  function modifierChamp(champ, valeur) {
    setForm(prev => ({
      ...prev,
      [champ]: valeur
    }));
  }

  // CREATION D'UNE INSCRIPTION

  async function enregistrer(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const payload = {
      id_eleve: Number(form.id_eleve),
      id_classe: Number(form.id_classe),
      id_serie: Number(form.id_serie),
      id_annee_scolaire: Number(form.id_annee_scolaire),
      date_inscription: form.date_inscription
    };

    if (
      !payload.id_eleve ||
      !payload.id_classe ||
      !payload.id_serie ||
      !payload.id_annee_scolaire ||
      !payload.date_inscription
    ) {
      setError("Veuillez compléter tous les champs.");
      return;
    }

    // Vérification des doublons exacts dans l'interface

    const doublon = inscriptions.some(item =>
      Number(item.id_eleve) === payload.id_eleve &&
      Number(item.id_classe) === payload.id_classe &&
      Number(item.id_serie) === payload.id_serie &&
      Number(item.id_annee_scolaire) === payload.id_annee_scolaire
    );

    if (doublon) {
      setError("Cet élève possède déjà cette inscription.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.post("/inscriptions", payload);

      if (response.data?.success !== true) {
        throw new Error(
          response.data?.message || "Inscription impossible."
        );
      }

      setSuccess("Élève affecté à sa classe avec succès.");

      setFormOpen(false);
      setForm(initialForm);

      await chargerDonnees();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Impossible d'effectuer l'inscription."
      );
    } finally {
      setSaving(false);
    }
  }

  // SUPPRESSION

  async function supprimer(id) {
    if (deleting || loading) return;

    const confirmation = window.confirm(
      "Voulez-vous vraiment supprimer cette inscription ?"
    );

    if (!confirmation) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await api.delete(`/inscriptions/${id}`);

      setSuccess("Inscription supprimée avec succès.");

      await chargerDonnees();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Suppression impossible."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="academic-page inscriptions-page">

      <header className="academic-page-header">
        <div>
          <h1>Gestion des inscriptions</h1>
          <p>
            Affectez les élèves aux classes et aux années scolaires.
          </p>
        </div>

        <button
          className="academic-primary"
          onClick={ouvrirFormulaire}
          disabled={loading}
        >
          <Plus size={17} />
          Nouvelle inscription
        </button>
      </header>

      {error && (
        <div className="inscription-alert error">
          {error}

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="inscription-alert success">
          {success}

          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="inscriptions-stats">
        <article className="academic-card">
          <ClipboardList size={24} />

          <div>
            <span>Total des inscriptions</span>
            <strong>{inscriptions.length}</strong>
          </div>
        </article>
      </section>

      <section className="academic-card inscriptions-toolbar">
        <Search size={18} />

        <input
          type="search"
          placeholder="Rechercher un élève, une classe ou une série..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </section>

      <section className="academic-card inscriptions-table-card">

        <div className="inscriptions-heading">
          <h2>Liste des inscriptions</h2>
          <span>{filtered.length} résultat(s)</span>
        </div>

        <div className="academic-table-wrap">
          <table className="academic-table">

            <thead>
              <tr>
                <th>Matricule</th>
                <th>Élève</th>
                <th>Classe</th>
                <th>Série</th>
                <th>Année scolaire</th>
                <th>Date d'inscription</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">Chargement...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="academic-empty">
                    Aucune inscription trouvée.
                  </td>
                </tr>
              ) : (
                filtered.map(item => (
                  <tr key={item.id}>
                    <td>{item.matricule}</td>

                    <td>
                      {item.prenom_eleve} {item.nom_eleve}
                    </td>

                    <td>{item.classe}</td>
                    <td>{item.serie}</td>
                    <td>{item.annee_scolaire}</td>
                    <td>{item.date_inscription}</td>

                    <td>
                      <button
                        className="academic-link-button"
                        title="Supprimer"
                        onClick={() => supprimer(item.id)}
                        disabled={deleting || loading}
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>
      </section>

      {/* FORMULAIRE */}

      {formOpen && (
        <div className="inscription-modal-backdrop">

          <section className="inscription-modal academic-card">

            <header>
              <div>
                <h2>Nouvelle inscription</h2>
                <p>
                  Affectation d'un élève à une classe.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </header>

            <form onSubmit={enregistrer}>

              <label>
                Élève

                <select
                  value={form.id_eleve}
                  onChange={e =>
                    modifierChamp("id_eleve", e.target.value)
                  }
                  required
                >
                  <option value="">
                    Sélectionner un élève
                  </option>

                  {eleves.map(eleve => (
                    <option key={eleve.id} value={eleve.id}>
                      {eleve.prenom} {eleve.nom} — {eleve.matricule}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Classe

                <select
                  value={form.id_classe}
                  onChange={e =>
                    modifierChamp("id_classe", e.target.value)
                  }
                  required
                >
                  <option value="">
                    Sélectionner une classe
                  </option>

                  {classes.map(classe => (
                    <option key={classe.id} value={classe.id}>
                      {classe.libelle}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Série

                <select
                  value={form.id_serie}
                  onChange={e =>
                    modifierChamp("id_serie", e.target.value)
                  }
                  required
                >
                  <option value="">
                    Sélectionner une série
                  </option>

                  {series.map(serie => (
                    <option key={serie.id} value={serie.id}>
                      {serie.libelle}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Année scolaire

                <select
                  value={form.id_annee_scolaire}
                  onChange={e =>
                    modifierChamp("id_annee_scolaire", e.target.value)
                  }
                  required
                >
                  <option value="">
                    Sélectionner une année
                  </option>

                  {annees.map(annee => (
                    <option key={annee.id} value={annee.id}>
                      {annee.libelle}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Date d'inscription

                <input
                  type="date"
                  value={form.date_inscription}
                  onChange={e =>
                    modifierChamp("date_inscription", e.target.value)
                  }
                  required
                />
              </label>

              <footer>
                <button
                  type="button"
                  className="academic-secondary"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="academic-primary"
                  disabled={saving}
                >
                  {saving ? "Enregistrement..." : "Confirmer l'inscription"}
                </button>
              </footer>

            </form>
          </section>
        </div>
      )}

    </div>
  );
}

export default Inscriptions;