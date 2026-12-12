import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, Plus, Printer, Save, Search, Download, UserRound, Building2, CalendarDays, Layers, UsersRound, BellRing, Camera, Trash2, LockKeyhole, Database } from "lucide-react";
import "../styles/academic-pages.css";
import "../styles/settings.css";
import { apiBaseURL } from "../services/api.js";
import { setDataMode, useDataMode } from "../services/dataMode.js";
import api from "../services/api.js";
import { useAuth } from "../services/authContext.js";

const students = [
  { id: "ST-001", name: "Aïcha Mensah", className: "1ère A" },
  { id: "ST-002", name: "Koffi Adjinakou", className: "1ère A" },
  { id: "ST-003", name: "Mariam Dossou", className: "1ère A" },
  { id: "ST-004", name: "Jean Hounkpe", className: "1ère A" },
  { id: "ST-005", name: "Léa Assogba", className: "3ème A" },
  { id: "ST-006", name: "David Houngbédji", className: "3ème A" },
];

const initialEvaluations = [
  { id: "EV-001", name: "Devoir surveillé n°1", subject: "Mathématiques", className: "1ère A", series: "A", teacher: "M. Martin", period: "1er trimestre", date: "2026-10-16", schoolYear: "2026-2027", maxGrade: 20 },
  { id: "EV-002", name: "Interrogation de lecture", subject: "Français", className: "1ère A", series: "A", teacher: "Mme Dossou", period: "1er trimestre", date: "2026-10-22", schoolYear: "2026-2027", maxGrade: 20 },
  { id: "EV-003", name: "Contrôle de SVT", subject: "SVT", className: "3ème A", series: "A", teacher: "M. Koffi", period: "1er trimestre", date: "2026-10-28", schoolYear: "2026-2027", maxGrade: 20 },
];

const initialGrades = {
  "EV-001": { "ST-001": 16, "ST-002": 13, "ST-003": 18, "ST-004": 11 },
  "EV-002": { "ST-001": 14, "ST-002": 15, "ST-003": 12, "ST-004": 16 },
  "EV-003": { "ST-005": 17, "ST-006": 12 },
};

const initialPeriods = [
  { id: "P-1", name: "1er trimestre", start: "2026-09-15", end: "2026-12-20", schoolYear: "2026-2027", status: "En cours" },
  { id: "P-2", name: "2e trimestre", start: "2027-01-05", end: "2027-03-31", schoolYear: "2026-2027", status: "À venir" },
  { id: "P-3", name: "3e trimestre", start: "2027-04-12", end: "2027-06-30", schoolYear: "2026-2027", status: "À venir" },
];

const initialRolePermissions = {
  Administrateur: { dashboard: true, subjects: true, evaluations: true, grades: true, periods: true, validations: true, statistics: true, deliberations: true, bulletins: true, notifications: true, users: true, settings: true },
  Enseignant: { dashboard: true, subjects: true, evaluations: true, grades: true, periods: false, validations: false, statistics: true, deliberations: false, bulletins: false, notifications: true, users: false, settings: false },
  Élève: { dashboard: true, subjects: false, evaluations: false, grades: true, periods: false, validations: false, statistics: false, deliberations: false, bulletins: true, notifications: true, users: false, settings: false },
  Parent: { dashboard: true, subjects: false, evaluations: false, grades: true, periods: false, validations: false, statistics: false, deliberations: false, bulletins: true, notifications: true, users: false, settings: false },
};
const permissionModules = [["dashboard", "Tableau de bord"], ["subjects", "Matières et coefficients"], ["evaluations", "Évaluations"], ["grades", "Saisie des notes"], ["periods", "Périodes scolaires"], ["validations", "Validation des notes"], ["statistics", "Statistiques"], ["deliberations", "Délibérations"], ["bulletins", "Bulletins"], ["notifications", "Notifications"], ["users", "Utilisateurs"], ["settings", "Paramètres"]];

function useStoredState(key, initialValue) {
  const dataMode = useDataMode();
  const emptyValue = Array.isArray(initialValue) ? [] : {};
  const [value, setValue] = useState(() => {
    if (dataMode === "api") return emptyValue;
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    const load = async () => {
      try {
        if (key === "edumanager.evaluations.v1") {
          const response = await api.get("/evaluations");
          if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide des évaluations.");
          if (active) setValue((response.data.data || []).map((item) => ({ id: Number(item.id), name: item.titre, subject: item.matiere, className: item.classe, series: "—", teacher: "", period: item.periode, date: item.date_evaluation, schoolYear: item.annee_scolaire || "—", id_annee_scolaire: Number(item.id_annee_scolaire), maxGrade: 20, type: item.type_evaluation, id_type_evaluation: Number(item.id_type_evaluation), id_matiere: Number(item.id_matiere), id_classe: Number(item.id_classe), id_periode: Number(item.id_periode) })));
        } else if (key === "edumanager.periods.v1") {
          const response = await api.get("/periodes");
          if (response.data?.success === true && active) setValue((response.data.data || []).map((item) => ({ id: Number(item.id), name: item.libelle, type: item.type, start: item.date_debut, end: item.date_fin, schoolYear: item.annee_scolaire, id_school_year: Number(item.id_annee_scolaire), status: new Date(item.date_debut) <= new Date() && new Date(item.date_fin) >= new Date() ? "En cours" : new Date(item.date_fin) < new Date() ? "Terminée" : "À venir" })));
        } else if (key === "edumanager.grades.v1") {
          // Les notes sont chargées par écran avec le filtre d’évaluation ou d’élève autorisé.
        } else if (key === "edumanager.submitted.v1" || key === "edumanager.validated.v1" || key === "edumanager.rejected.v1") {
          if (active) setValue([]);
        }
      } catch {
        if (active) setValue(emptyValue);
      }
    };
    load();
    return () => { active = false; };
  }, [dataMode, key]);

  useEffect(() => {
    if (dataMode !== "mock") return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage local facultatif */ }
  }, [dataMode, key, value]);

  return [value, setValue];
}

function useStudents() {
  const dataMode = useDataMode();
  const [studentList, setStudentList] = useState(() => dataMode === "api" ? [] : students);
  useEffect(() => {
    if (dataMode !== "api") { setStudentList(students); return; }
    let active = true;
    api.get("/inscriptions").then((response) => {
      if (!active) return;
      if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide.");
      setStudentList(response.data.data.map((item) => ({ id: String(item.id_eleve), name: `${item.prenom_eleve} ${item.nom_eleve}`, className: item.classe, series: item.serie, schoolYear: item.annee_scolaire, id_classe: Number(item.id_classe), id_serie: Number(item.id_serie), id_annee_scolaire: Number(item.id_annee_scolaire), matricule: item.matricule })));
    }).catch(() => { if (active) setStudentList([]); });
    return () => { active = false; };
  }, [dataMode]);
  return studentList;
}

function useCoefficients() {
  const dataMode = useDataMode();
  const [coefficients, setCoefficients] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (dataMode !== "api") { setCoefficients([]); setError(""); return; }
    let active = true;
    api.get("/coefficients").then((response) => {
      if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide pour les coefficients.");
      if (active) { setCoefficients(response.data.data); setError(""); }
    }).catch((err) => { if (active) { setCoefficients([]); setError(err.message || "Chargement des coefficients impossible."); } });
    return () => { active = false; };
  }, [dataMode]);
  return { coefficients, error };
}

function PageHeader({ title, description, action }) {
  const breadcrumb = title === "Gestion des évaluations" ? "Évaluations" : title === "Gestion des périodes" ? "Semestres et trimestres" : title;
  const pageTitle = title === "Statistiques" ? "Statistiques et performances" : title;
  return (
    <div className="academic-page-header">
      <div className="academic-page-title">
        <nav className="academic-breadcrumb" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><span>/</span><span>{breadcrumb}</span></nav>
        <h1>{pageTitle}</h1><p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function Metric({ label, value, hint }) {
  return <article className="academic-metric"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>;
}

function Table({ columns, children, empty }) {
  return (
    <div className="academic-table-wrap"><table className="academic-table"><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
      <tbody>{children || <tr><td colSpan={columns.length} className="academic-empty">{empty || "Aucune donnée à afficher."}</td></tr>}</tbody>
    </table></div>
  );
}

function EvaluationsPage() {
  const dataMode = useDataMode();
  const { user } = useAuth();
  const [evaluations, setEvaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [references, setReferences] = useState({ subjects: [], classes: [], periods: [], types: [], years: [] });
  const [apiError, setApiError] = useState("");
  const [form, setForm] = useState({ name: "", subject: "Mathématiques", className: "1ère A", series: "A", teacher: "", period: "1er trimestre", date: "", schoolYear: "2026-2027", maxGrade: 20, type: "Devoir" });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(dataMode === "api" ? "" : "2026-2027");
  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    (async () => {
      const evaluationResponse = await api.get("/evaluations");
      const referencesResult = await Promise.allSettled([api.get("/matieres"), api.get("/classes"), api.get("/periodes"), api.get("/types-evaluation"), api.get("/annees-scolaires")]);
      if (!active) return;
      if (evaluationResponse.data?.success !== true || !Array.isArray(evaluationResponse.data.data)) throw new Error("Impossible de charger les évaluations.");
      const evaluationRows = evaluationResponse.data.data;
      const [subjects, classes, periods, types, years] = referencesResult.map((item) => item.status === "fulfilled" && item.value.data?.success === true && Array.isArray(item.value.data.data) ? item.value.data.data : []);
      setReferences({ subjects, classes, periods, types, years });
      setYearFilter((current) => current || years[0]?.libelle || evaluationRows[0]?.annee_scolaire || "");
      setEvaluations(evaluationRows.map((item) => ({ id: Number(item.id), name: item.titre, subject: item.matiere, className: item.classe, series: "—", teacher: "", period: item.periode, date: item.date_evaluation, schoolYear: item.annee_scolaire || "—", id_annee_scolaire: Number(item.id_annee_scolaire), maxGrade: 20, type: item.type_evaluation, id_type_evaluation: Number(item.id_type_evaluation), id_matiere: Number(item.id_matiere), id_classe: Number(item.id_classe), id_periode: Number(item.id_periode) })));
      setApiError("");
    })().catch((err) => { if (active) setApiError(err.message || "Chargement des évaluations impossible."); });
    return () => { active = false; };
  }, [dataMode]);
  const onChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const selectedYearReference = references.years?.find((item) => item.libelle === yearFilter);
  const periodsForSelectedYear = selectedYearReference ? references.periods.filter((item) => Number(item.id_annee_scolaire) === Number(selectedYearReference.id)) : references.periods;
  const onSubmit = async (event) => {
    event.preventDefault();
    const normalized = { ...form, maxGrade: Number(form.maxGrade) };
    if (dataMode === "api") {
      try {
        const selected = (list, key, value) => list.find((item) => String(item[key]) === String(value) || item.libelle === value || item.name === value);
        const subject = selected(references.subjects, "libelle", form.subject);
        const schoolClass = selected(references.classes, "libelle", form.className);
        const period = selected(periodsForSelectedYear, "libelle", form.period);
        const type = selected(references.types, "libelle", form.type);
        if (!subject || !schoolClass || !period || !type) throw new Error("Choisissez une matière, une classe, un type et une période présents dans la base.");
        const payload = { titre: form.name.trim(), date_evaluation: form.date, id_type_evaluation: Number(type.id), id_matiere: Number(subject.id), id_classe: Number(schoolClass.id), id_periode: Number(period.id), ...(editingId ? { id: Number(editingId) } : {}) };
        const response = editingId ? await api.put(`/evaluations/${editingId}`, payload) : await api.post("/evaluations", payload);
        if (response.data?.success !== true) throw new Error(response.data?.message || "Enregistrement impossible.");
        const refreshed = await api.get("/evaluations");
        const rows = refreshed.data.data || [];
        setEvaluations(rows.map((item) => ({ id: Number(item.id), name: item.titre, subject: item.matiere, className: item.classe, series: "—", teacher: "", period: item.periode, date: item.date_evaluation, schoolYear: item.annee_scolaire || "—", id_annee_scolaire: Number(item.id_annee_scolaire), maxGrade: 20, type: item.type_evaluation, id_type_evaluation: Number(item.id_type_evaluation), id_matiere: Number(item.id_matiere), id_classe: Number(item.id_classe), id_periode: Number(item.id_periode) })));
        setApiError("");
      } catch (err) { setApiError(err.message || "Impossible d’enregistrer l’évaluation."); return; }
    } else {
    setEvaluations((items) => editingId ? items.map((item) => item.id === editingId ? { ...item, ...normalized } : item) : [{ ...normalized, id: "EV-" + Date.now(), status: "Programmée" }, ...items]);
    }
    setForm({ ...form, name: "", date: "", teacher: "" });
    setFormOpen(false);
    setEditingId(null);
  };
  const removeEvaluation = async (item) => {
    if (!window.confirm(`Supprimer l’évaluation « ${item.name} » ?`)) return;
    if (dataMode !== "api") { setEvaluations((list) => list.filter((entry) => entry.id !== item.id)); return; }
    try {
      const response = await api.delete(`/evaluations/${item.id}`, { data: { id: Number(item.id) } });
      if (response.data?.success !== true) throw new Error(response.data?.message || "Suppression impossible.");
      setEvaluations((list) => list.filter((entry) => entry.id !== item.id)); setApiError("");
    } catch (err) { setApiError(err.message || "Impossible de supprimer l’évaluation."); }
  };
  const editEvaluation = (item) => { setForm({ ...form, ...item }); setEditingId(item.id); setFormOpen(true); };
  const statusFor = (item) => item.status || (item.date && new Date(item.date + "T23:59:59") < new Date() ? "Terminée" : "Programmée");
  const visible = evaluations.filter((item) =>
    (!search || (item.name + " " + item.subject).toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))) &&
    (!classFilter || item.className === classFilter) &&
    (!subjectFilter || item.subject === subjectFilter) &&
    (!periodFilter || item.period === periodFilter) &&
    (!yearFilter || (item.schoolYear || "2026-2027") === yearFilter)
  );
  const scheduled = evaluations.filter((item) => statusFor(item) === "Programmée").length;
  const ongoing = evaluations.filter((item) => statusFor(item) === "En cours").length;
  const completed = evaluations.filter((item) => statusFor(item) === "Terminée").length;
  const classes = dataMode === "api" ? references.classes.map((item) => item.libelle) : [...new Set(evaluations.map((item) => item.className))];
  const subjects = dataMode === "api" ? references.subjects.map((item) => item.libelle) : [...new Set(evaluations.map((item) => item.subject))];
  const periods = dataMode === "api" ? [...new Set(references.periods.map((item) => item.libelle))] : [...new Set(evaluations.map((item) => item.period))];
  return (
      <div className="academic-page evaluations-page"><PageHeader title="Gestion des évaluations" description="Planifiez et suivez les devoirs, interrogations et compositions." action={(dataMode !== "api" || user?.id_role === 1) && <button className="academic-primary" onClick={() => { if (!formOpen) { setEditingId(null); setForm({ name: "", subject: references.subjects[0]?.libelle || "", className: references.classes[0]?.libelle || "", series: "A", teacher: "", period: references.periods[0]?.libelle || "", date: "", schoolYear: yearFilter || "2026-2027", maxGrade: 20, type: references.types[0]?.libelle || "" }); } setFormOpen((value) => !value); }}><Plus size={16} /> Créer une évaluation</button>} />
      {dataMode === "api" && (!references.years.length || !references.classes.length || !references.periods.length) && <p className="academic-notice" role="status">La base ne contient pas encore toutes les années scolaires, classes et périodes nécessaires. Crée-les dans Paramètres et Périodes avant de planifier une évaluation.</p>}
      <div className="academic-metrics evaluation-metrics"><Metric label="Évaluations programmées" value={scheduled} hint="À venir" /><Metric label="Évaluations en cours" value={ongoing} hint="Saisies ouvertes" /><Metric label="Évaluations terminées" value={completed} hint="Historique des évaluations" /></div>
      {formOpen && <form className="academic-card academic-form-grid" onSubmit={onSubmit}>
        <h2 className="evaluation-form-title">{editingId ? "Modifier l’évaluation" : "Créer une évaluation"}</h2>
        <label>Intitulé de l’évaluation<input name="name" value={form.name} onChange={onChange} placeholder="Ex. Devoir surveillé n°2" required /></label>
        {apiError && <p className="users-form-error" role="alert">{apiError}</p>}
        <label>Matière<select name="subject" value={form.subject} onChange={onChange}>{(dataMode === "api" ? references.subjects.map((item) => item.libelle) : ["Mathématiques", "Français", "Physique-Chimie", "SVT", "Anglais", "Histoire-Géo"]).map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Classe<select name="className" value={form.className} onChange={onChange}>{(dataMode === "api" ? references.classes.map((item) => item.libelle) : ["1ère A", "3ème A", "4ème B", "Terminale L"]).map((item) => <option key={item}>{item}</option>)}</select></label>
        {dataMode !== "api" && <><label>Série<select name="series" value={form.series} onChange={onChange}><option>A</option><option>B</option><option>C</option><option>D</option><option>L</option></select></label><label>Enseignant responsable<input name="teacher" value={form.teacher} onChange={onChange} required placeholder="Nom de l’enseignant" /></label></>}
        <label>Type<select name="type" value={form.type} onChange={onChange}>{(dataMode === "api" ? references.types.map((item) => item.libelle) : ["Devoir", "Interrogation", "Composition"]).map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Période<select name="period" value={form.period} onChange={onChange}>{(dataMode === "api" ? periodsForSelectedYear.map((item) => item.libelle) : ["1er trimestre", "2e trimestre", "3e trimestre", "1er semestre", "2e semestre"]).map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Date<input type="date" name="date" value={form.date} onChange={onChange} required /></label>
        {dataMode !== "api" && <><label>Année scolaire<select name="schoolYear" value={form.schoolYear} onChange={onChange}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label><label>Barème<input type="number" name="maxGrade" min="1" step="0.5" value={form.maxGrade} onChange={onChange} required /></label></>}
        <button className="academic-primary" type="submit"><Plus size={16} /> {editingId ? "Enregistrer les modifications" : "Enregistrer"}</button>
      </form>}
      <section className="academic-card evaluations-list-card">
        <div className="evaluation-filters">
          <label className="evaluation-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher une évaluation…" /></label>
          <label><span className="sr-only">Classe</span><select aria-label="Filtrer par classe" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">Toutes les classes</option>{classes.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Matière</span><select aria-label="Filtrer par matière" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">Toutes les matières</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Période</span><select aria-label="Filtrer par période" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes les périodes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Année scolaire</span><select aria-label="Filtrer par année scolaire" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="">Toutes les années</option>{dataMode === "api" ? references.years.map((item) => <option key={item.id} value={item.libelle}>{item.libelle}</option>) : <><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></>}</select></label>
        </div>
        <Table columns={["Intitulé de l’évaluation", "Matière", "Classe", "Série", "Type", "Date", "Période", "Enseignant", "Barème", "Statut", "Actions"]}>
          {visible.map((item) => {
            const status = statusFor(item);
            const statusTone = status === "Terminée" ? "complete" : status === "En cours" ? "pending" : "info";
            return <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.subject}</td><td>{item.className}</td><td>{item.series || "—"}</td><td>{item.type || "Devoir"}</td><td>{item.date ? new Date(item.date + "T00:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td><td>{item.period}</td><td>{item.teacher || "—"}</td><td>/{item.maxGrade}</td><td><span className={"status-pill " + statusTone}>{status}</span></td><td>{(dataMode !== "api" || user?.id_role === 1) && <><button className="academic-link-button" onClick={() => editEvaluation(item)}>Modifier</button><button className="academic-link-button" aria-label={"Supprimer " + item.name} onClick={() => removeEvaluation(item)}>Supprimer</button></>}</td></tr>;
          })}
        </Table>
      </section>
    </div>
  );
}
function GradesPage() {
  const dataMode = useDataMode();
  const { user } = useAuth();
  const studentList = useStudents();
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades, setGrades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [roster, setRoster] = useState([]);
  const [noteRows, setNoteRows] = useState([]);
  const [apiError, setApiError] = useState("");
  const [observations, setObservations] = useStoredState("edumanager.observations.v1", {});
  const [submittedEvaluations, setSubmittedEvaluations] = useStoredState("edumanager.submitted.v1", initialEvaluations.map((item) => item.id));
  const [validatedEvaluations] = useStoredState("edumanager.validated.v1", []);
  const [, setRejectedEvaluations] = useStoredState("edumanager.rejected.v1", []);
  const [, setRejectionReasons] = useStoredState("edumanager.rejectionReasons.v1", {});
  const [schoolYear, setSchoolYear] = useState("2026-2027");
  const yearEvaluations = evaluations.filter((item) => (item.schoolYear || "2026-2027") === schoolYear);
  const classes = [...new Set(yearEvaluations.map((item) => item.className))];
  const [className, setClassName] = useState(yearEvaluations[0]?.className || "");
  const [period, setPeriod] = useState("");
  const classEvaluations = yearEvaluations.filter((item) => item.className === className);
  const [evaluationId, setEvaluationId] = useState(classEvaluations[0]?.id || "");
  const [subject, setSubject] = useState(classEvaluations[0]?.subject || "");
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const periodEvaluations = classEvaluations.filter((item) => !period || item.period === period);
  const subjectEvaluations = periodEvaluations.filter((item) => !subject || item.subject === subject);
  const visibleEvaluation = subjectEvaluations.find((item) => item.id === evaluationId) || subjectEvaluations[0];
  const evaluation = visibleEvaluation;
  const classStudents = dataMode === "api" ? roster : studentList.filter((student) => student.className === evaluation?.className);
  const currentGrades = grades[evaluation?.id] || {};
  const enteredCount = classStudents.filter((student) => currentGrades[student.id] !== undefined && currentGrades[student.id] !== "").length;
  const progress = classStudents.length ? Math.round(enteredCount / classStudents.length * 100) : 0;
  const isValidated = dataMode === "api"
    ? noteRows.length > 0 && noteRows.every((note) => note.statut_validation === "validee")
    : validatedEvaluations.includes(evaluation?.id);
  const isSubmitted = dataMode === "api"
    ? classStudents.length > 0 && classStudents.every((student) => {
      const note = noteRows.find((row) => String(row.id_eleve) === String(student.id));
      return note && !["saisie", "rejetee"].includes(note.statut_validation);
    })
    : submittedEvaluations.includes(evaluation?.id);
  useEffect(() => {
    if (dataMode !== "api" || !evaluations.length) return;
    const first = evaluations[0];
    setSchoolYear(first.schoolYear || ""); setClassName(first.className); setSubject(first.subject); setEvaluationId(first.id);
  }, [dataMode, evaluations]);
  useEffect(() => {
    if (dataMode === "api" && evaluations[0]?.schoolYear && evaluations[0].schoolYear !== "—") setSchoolYear(evaluations[0].schoolYear);
  }, [dataMode, evaluations]);
  const updateGrade = (studentId, value) => {
    if (isValidated) return;
    setSaved(false);
    setSubmitted(false);
    setSubmittedEvaluations((list) => list.filter((id) => id !== evaluation.id));
    setGrades((previous) => ({ ...previous, [evaluation.id]: { ...(previous[evaluation.id] || {}), [studentId]: value } }));
  };
  const updateObservation = (studentId, value) => {
    setObservations((previous) => ({ ...previous, [evaluation.id]: { ...(previous[evaluation.id] || {}), [studentId]: value } }));
  };
  const selectClass = (value) => {
    const next = yearEvaluations.find((item) => item.className === value);
    setClassName(value);
    setEvaluationId(next?.id || "");
    setSubject(next?.subject || "");
    setPeriod("");
    setSaved(false);
  };
  const selectSubject = (value) => {
    const next = periodEvaluations.find((item) => item.subject === value);
    setSubject(value);
    setEvaluationId(next?.id || "");
    setSaved(false);
  };
  useEffect(() => {
    if (dataMode !== "api" || !evaluation?.id || !evaluation.id_annee_scolaire) return;
    let active = true;
    Promise.all([api.get("/inscriptions", { params: { id_evaluation: evaluation.id } }), api.get("/notes", { params: { id_evaluation: evaluation.id } })]).then(([rosterResponse, noteResponse]) => {
      if (!active) return;
      if (rosterResponse.data?.success !== true || noteResponse.data?.success !== true) throw new Error("Le serveur n’a pas renvoyé la liste de classe et les notes.");
      const nextRoster = (rosterResponse.data.data || []).map((row) => ({ id: String(row.id_eleve), matricule: row.matricule, name: `${row.prenom_eleve} ${row.nom_eleve}`, className: row.classe }));
      const nextNotes = noteResponse.data.data || [];
      setRoster(nextRoster); setNoteRows(nextNotes);
      setGrades((previous) => ({ ...previous, [evaluation.id]: Object.fromEntries(nextNotes.map((note) => [String(note.id_eleve), note.valeur])) }));
      setObservations((previous) => ({ ...previous, [evaluation.id]: Object.fromEntries(nextNotes.map((note) => [String(note.id_eleve), note.observation || ""])) }));
      setApiError("");
    }).catch((err) => { if (active) { setRoster([]); setApiError(err.message || "Chargement des élèves et des notes impossible."); } });
    return () => { active = false; };
  }, [dataMode, evaluation?.id, evaluation?.id_classe, evaluation?.id_annee_scolaire]);
  const saveGrades = async (event) => {
    event.preventDefault();
    if (dataMode !== "api") { setSaved(true); return; }
    try {
      const writes = classStudents.filter((student) => {
        if (currentGrades[student.id] === undefined || currentGrades[student.id] === "") return false;
        const existing = noteRows.find((note) => String(note.id_eleve) === String(student.id));
        return !existing || ["saisie", "rejetee"].includes(existing.statut_validation);
      }).map((student) => {
        const existing = noteRows.find((note) => String(note.id_eleve) === String(student.id));
        const payload = { valeur: Number(currentGrades[student.id]), id_eleve: Number(student.id), id_evaluation: Number(evaluation.id), observation: observations[evaluation.id]?.[student.id] || "" };
        return existing ? api.put(`/notes/${existing.id}`, { ...payload, id: Number(existing.id) }) : api.post("/notes", payload);
      });
      const responses = await Promise.all(writes);
      const failed = responses.find((response) => response.data?.success !== true);
      if (failed) throw new Error(failed.data?.message || "Une ou plusieurs notes n’ont pas été enregistrées.");
      const refreshed = await api.get("/notes", { params: { id_evaluation: evaluation.id } });
      if (refreshed.data?.success !== true || !Array.isArray(refreshed.data.data)) throw new Error("Les notes ont été envoyées, mais leur confirmation n’a pas pu être relue.");
      setNoteRows(refreshed.data.data); setApiError(""); setSaved(true);
    } catch (err) { setApiError(err.message || "Impossible d’enregistrer les notes."); }
  };
  const submitGrades = async () => {
    if (!classStudents.length || enteredCount !== classStudents.length || isValidated || !saved || user?.id_role !== 3) return;
    if (dataMode !== "api") {
      setRejectedEvaluations((list) => list.filter((id) => id !== evaluation.id));
      setRejectionReasons((list) => { const next = { ...list }; delete next[evaluation.id]; return next; });
      setSubmittedEvaluations((list) => list.includes(evaluation.id) ? list : [...list, evaluation.id]);
      setSubmitted(true);
      return;
    }
    try {
      const pendingNotes = noteRows.filter((note) => ["saisie", "rejetee"].includes(note.statut_validation));
      if (!pendingNotes.length) throw new Error("Aucune note enregistrée ne peut être transmise. Enregistrez les notes en brouillon d’abord.");
      const responses = await Promise.all(pendingNotes.map((note) => api.post("/validations", { id_note: Number(note.id), decision: "validee" })));
      const failure = responses.find((response) => response.data?.success !== true);
      if (failure) throw new Error(failure.data?.message || "La transmission des notes a échoué.");
      const refreshed = await api.get("/notes", { params: { id_evaluation: evaluation.id } });
      if (refreshed.data?.success !== true || !Array.isArray(refreshed.data.data)) throw new Error("Transmission faite, mais statut impossible à confirmer.");
      setNoteRows(refreshed.data.data); setApiError(""); setSubmitted(true);
    } catch (err) { setApiError(err.message || "Impossible de transmettre les notes pour validation."); }
  };
  return (
    <div className="academic-page"><PageHeader title="Saisie des notes" description="Saisissez les résultats de la classe et transmettez-les pour validation." />
      <section className="academic-card grade-selectors">
        <label>Année académique<select value={schoolYear} onChange={(event) => { const value = event.target.value; setSchoolYear(value); const next = evaluations.find((item) => item.schoolYear === value); setClassName(next?.className || ""); setSubject(next?.subject || ""); setEvaluationId(next?.id || ""); setPeriod(""); setSaved(false); }}>{dataMode === "api" ? [...new Set(evaluations.map((item) => item.schoolYear).filter((item) => item && item !== "—"))].map((item) => <option key={item}>{item}</option>) : <><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></>}</select></label>
        <label>Classe<select value={className} onChange={(event) => selectClass(event.target.value)}>{classes.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Série<input value={seriesForClass(className) || "—"} readOnly aria-readonly="true" /></label>
        <label>Matière<select value={subject} onChange={(event) => selectSubject(event.target.value)}>{[...new Set(periodEvaluations.map((item) => item.subject))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Période<select value={period} onChange={(event) => { setPeriod(event.target.value); setSaved(false); }}><option value="">Toutes les périodes</option>{[...new Set(classEvaluations.map((item) => item.period))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Évaluation<select value={evaluation?.id || ""} onChange={(event) => { setEvaluationId(event.target.value); setSaved(false); }}><option value="">Choisir une évaluation</option>{subjectEvaluations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      </section>
      {apiError && <p className="users-form-error" role="alert">{apiError}</p>}
      {evaluation && <><section className="academic-card grade-progress-card"><div><strong>Détails de l’évaluation :</strong> Classe : {evaluation.className} | Effectif : {classStudents.length} élèves | {evaluation.subject} | {evaluation.period} | Coefficient : {evaluation.coefficient || 1}</div><div className="grade-progress"><span>Progression de la saisie : {enteredCount} / {classStudents.length} élèves ({progress}%)</span><div className="progress-track"><i style={{ width: progress + "%" }} /></div></div></section>
        <form className="academic-card grade-entry-card" onSubmit={saveGrades}><h2>Liste des élèves et saisie des notes</h2><Table columns={["Matricule", "Nom et prénom", "Note obtenue", "Note maximale", "Observation", "Statut"]}>
          {classStudents.map((student) => { const value = currentGrades[student.id]; const isEntered = value !== undefined && value !== ""; const noteStatus = noteRows.find((note) => String(note.id_eleve) === String(student.id))?.statut_validation; const rowLocked = isValidated || (dataMode === "api" && noteStatus && !["saisie", "rejetee"].includes(noteStatus)); return <tr key={student.id}><td>{student.matricule || student.id}</td><td><strong>{student.name}</strong></td><td><input className="grade-input" aria-label={"Note de " + student.name} type="number" min="0" max={evaluation.maxGrade} step="0.5" value={value ?? ""} disabled={rowLocked} onChange={(event) => updateGrade(student.id, event.target.value)} /></td><td>/{evaluation.maxGrade}</td><td><input className="observation-input" aria-label={"Observation pour " + student.name} value={observations[evaluation.id]?.[student.id] || ""} disabled={rowLocked} maxLength={500} onChange={(event) => updateObservation(student.id, event.target.value)} placeholder="Observation…" /></td><td><span className={"status-pill " + (isValidated || isSubmitted ? "complete" : isEntered ? "pending" : "pending")}>{isValidated ? "Validée" : isSubmitted ? "Soumise" : isEntered ? "Brouillon" : "En attente"}</span></td></tr>; })}
        </Table><div className="academic-card-footer"><span className="academic-muted">Les notes et observations sont enregistrées dans la base. Une note validée est verrouillée.</span><div className="grade-actions"><button className="academic-secondary" type="submit" disabled={isValidated || isSubmitted}><Save size={16} /> Enregistrer les notes</button>{(dataMode !== "api" || user?.id_role === 3) && <button className="academic-primary" type="button" disabled={!classStudents.length || enteredCount !== classStudents.length || isValidated || isSubmitted || (dataMode === "api" && !saved)} onClick={submitGrades}><Check size={16} /> Soumettre à validation</button>}</div></div>{saved && <p className="academic-success"><Check size={16} /> Notes enregistrées{dataMode === "api" ? " dans la base de données." : "."}</p>}{submitted && <p className="academic-success"><Check size={16} /> {dataMode === "api" ? "Notes transmises au circuit de validation." : "Saisie soumise pour validation (démo locale)."}</p>}</form></>}
      {!evaluation && <section className="academic-card academic-empty">Aucune évaluation disponible pour cette sélection.</section>}
    </div>
  );
}
function PeriodsPage() {
  const dataMode = useDataMode();
  const { user } = useAuth();
  const [periods, setPeriods] = useStoredState("edumanager.periods.v1", initialPeriods);
  const [schoolYears, setSchoolYears] = useState([]);
  const [apiError, setApiError] = useState("");
  const [form, setForm] = useState({ name: "", start: "", end: "" });
  const [viewType, setViewType] = useState("Trimestres");
  const [schoolYear, setSchoolYear] = useState("2026-2027");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    Promise.all([api.get("/periodes"), api.get("/annees-scolaires")]).then(([periodResponse, yearResponse]) => {
      if (!active) return;
      if (periodResponse.data?.success !== true || yearResponse.data?.success !== true) throw new Error("Réponse invalide du serveur.");
      const years = yearResponse.data.data || [];
      setSchoolYears(years);
      if (years[0]) setSchoolYear(years[0].libelle);
      setPeriods((periodResponse.data.data || []).map((item) => ({ id: Number(item.id), name: item.libelle, type: item.type, start: item.date_debut, end: item.date_fin, schoolYear: item.annee_scolaire, id_school_year: Number(item.id_annee_scolaire), status: new Date(item.date_debut) <= new Date() && new Date(item.date_fin) >= new Date() ? "En cours" : new Date(item.date_fin) < new Date() ? "Terminée" : "À venir" })));
    }).catch((err) => { if (active) setApiError(err.message || "Chargement des périodes impossible."); });
    return () => { active = false; };
  }, [dataMode]);
  const addPeriod = async (event) => {
    event.preventDefault();
    if (form.start >= form.end) { setFormError("La date de fin doit être postérieure à la date de début."); return; }
    if (dataMode === "api") {
      try {
        const year = schoolYears.find((item) => item.libelle === schoolYear);
        if (!year) throw new Error("L’année scolaire sélectionnée n’existe pas dans la base.");
        const existing = periods.find((item) => item.id === editingId);
        const payload = { libelle: form.name, type: (existing?.type || (viewType === "Semestres" ? "semestre" : "trimestre")).toLowerCase().replace(/s$/, ""), date_debut: form.start, date_fin: form.end, id_annee_scolaire: Number(year.id), ...(editingId ? { id: Number(editingId) } : {}) };
        const response = editingId ? await api.put(`/periodes/${editingId}`, payload) : await api.post("/periodes", payload);
        if (response.data?.success !== true) throw new Error(response.data?.message || "Enregistrement impossible.");
        const refresh = await api.get("/periodes");
        setPeriods((refresh.data.data || []).map((item) => ({ id: Number(item.id), name: item.libelle, type: item.type, start: item.date_debut, end: item.date_fin, schoolYear: item.annee_scolaire, id_school_year: Number(item.id_annee_scolaire), status: new Date(item.date_debut) <= new Date() && new Date(item.date_fin) >= new Date() ? "En cours" : new Date(item.date_fin) < new Date() ? "Terminée" : "À venir" })));
        setApiError("");
      } catch (err) { setFormError(err.message || "Enregistrement impossible."); return; }
    } else setPeriods((list) => editingId ? list.map((period) => period.id === editingId ? { ...period, ...form, schoolYear } : period) : [...list, { ...form, schoolYear, id: "P-" + Date.now(), status: "À venir", type: viewType === "Semestres" ? "semestre" : "trimestre" }]);
    setForm({ name: "", start: "", end: "" });
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };
  
  const visiblePeriods = periods.filter((item) => {
    const sameYear = (item.schoolYear || "2026-2027") === schoolYear;

    // Déterminer le type de période
    const type = (item.type || (
      item.name?.toLowerCase().includes("semestre")
        ? "semestre"
        : "trimestre"
    )).toLowerCase();

    // Déterminer le type sélectionné
    const selectedType = viewType === "Semestres"
      ? "semestre"
      : "trimestre";

    return sameYear && type === selectedType;
  });

  const setActive = (periodId) => setPeriods((list) => list.map((item) => ({ ...item, status: item.id === periodId ? "En cours" : item.status === "En cours" ? "À venir" : item.status })));
  const editPeriod = (period) => { setForm({ name: period.name, start: period.start, end: period.end }); setEditingId(period.id); setFormError(""); setShowForm(true); };
  const formatDate = (value) => value ? new Date(value + "T00:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  return (
    <div className="academic-page periods-page"><PageHeader title="Gestion des périodes" description="Organisez l’année scolaire en trimestres ou semestres." />
      {apiError && <p className="users-form-error" role="alert">{apiError}</p>}
      <div className="periods-toolbar"><div className="period-tabs" role="tablist" aria-label="Type de période"><button className={viewType === "Trimestres" ? "active" : ""} onClick={() => setViewType("Trimestres")}>Trimestres</button><button className={viewType === "Semestres" ? "active" : ""} onClick={() => setViewType("Semestres")}>Semestres</button></div><div className="periods-toolbar-actions"><label>Année scolaire<select value={schoolYear} onChange={(event) => setSchoolYear(event.target.value)}>{dataMode === "api" ? schoolYears.map((year) => <option key={year.id} value={year.libelle}>{year.libelle}</option>) : <><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></>}</select></label><button className="academic-primary" onClick={() => { setEditingId(null); setForm({ name: "", start: "", end: "" }); setFormError(""); setShowForm((value) => !value); }}><Plus size={16} /> Ajouter une période</button></div></div>
      {showForm && <form className="academic-card academic-form-grid" onSubmit={addPeriod}><label>Nom de la période<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex. 1er trimestre" required /></label><label>Date de début<input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /></label><label>Date de fin<input type="date" min={form.start || undefined} value={form.end} onChange={(e) => { setForm({ ...form, end: e.target.value }); setFormError(""); }} required /></label><button className="academic-primary" type="submit"><Plus size={16} /> {editingId ? "Enregistrer les modifications" : "Enregistrer"}</button>{formError && <p className="users-form-error" role="alert">{formError}</p>}</form>}
      <section className="period-timeline" aria-label="Calendrier des périodes">{visiblePeriods.map((period) => {
        const isActive = period.status === "En cours";
        const statusClass = isActive ? "complete" : period.status === "Terminée" ? "closed" : "upcoming";
        const duration = Math.max(1, Math.ceil((new Date(period.end) - new Date(period.start)) / (1000 * 60 * 60 * 24 * 7)));
        return <article className={"period-timeline-card " + (isActive ? "is-active" : "")} key={period.id}><span className={"period-node " + statusClass} /><div className="period-card-content"><div className="period-card-copy"><h2>{period.name}</h2><p>{viewType.slice(0, -1)} · {period.schoolYear || "2026-2027"}</p><strong>{formatDate(period.start)} – {formatDate(period.end)}</strong><small>Durée : {duration} semaines</small></div><div className="period-card-status"><span className={"status-pill " + (isActive ? "complete" : "pending")}>{period.status}</span>{dataMode !== "api" && !isActive && period.status !== "Terminée" && <button className="academic-secondary" type="button" onClick={() => setActive(period.id)}>Définir comme période active</button>}{period.status !== "Terminée" && (dataMode !== "api" || user?.id_role === 1) && <button className="academic-link-button" type="button" onClick={() => editPeriod(period)}>Modifier</button>}</div></div></article>;
      })}{visiblePeriods.length === 0 && <div className="academic-card academic-empty">Aucune période de ce type. Ajoutez-en une pour commencer.</div>}</section>
    </div>
  );
}
function ValidationPage() {
  const dataMode = useDataMode();
  const studentList = useStudents();
  const [allEvaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades, setGrades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [submittedIds] = useStoredState("edumanager.submitted.v1", initialEvaluations.map((item) => item.id));
  const [validated, setValidated] = useStoredState("edumanager.validated.v1", []);
  const [rejected, setRejected] = useStoredState("edumanager.rejected.v1", []);
  const [rejectionReasons, setRejectionReasons] = useStoredState("edumanager.rejectionReasons.v1", {});
  const [selectedId, setSelectedId] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [pendingApiRows, setPendingApiRows] = useState([]);
  const [remoteStudents, setRemoteStudents] = useState([]);
  const [apiError, setApiError] = useState("");
  const loadPending = async () => {
    const response = await api.get("/validations");
    if (response.data?.success !== true || !Array.isArray(response.data.data?.notes)) throw new Error("Réponse invalide du serveur de validation.");
    const rows = response.data.data.notes;
    setPendingApiRows(rows);
    const grouped = [...new Set(rows.map((row) => Number(row.id_evaluation)))];
    const gradeResponses = await Promise.all(grouped.map((id) => api.get("/notes", { params: { id_evaluation: id } })));
    const nextGrades = {}; const nextStudents = [];
    gradeResponses.forEach((result, index) => {
      const evaluationId = grouped[index];
      if (result.data?.success !== true) return;
      nextGrades[evaluationId] = {};
      for (const note of result.data.data || []) {
        nextGrades[evaluationId][String(note.id_eleve)] = Number(note.valeur);
        if (!nextStudents.some((student) => String(student.id) === String(note.id_eleve))) nextStudents.push({ id: String(note.id_eleve), name: `${note.prenom_eleve} ${note.nom_eleve}`, className: "", matricule: note.matricule });
      }
    });
    setGrades(nextGrades); setRemoteStudents(nextStudents); setApiError("");
  };
  useEffect(() => { if (dataMode === "api") loadPending().catch((err) => setApiError(err.message || "Chargement des validations impossible.")); }, [dataMode]);
  const apiGrouped = dataMode === "api" ? [...new Map(pendingApiRows.map((row) => [Number(row.id_evaluation), row])).values()].map((row) => ({ ...allEvaluations.find((item) => Number(item.id) === Number(row.id_evaluation)), id: Number(row.id_evaluation), id_note: Number(row.id), apiStatus: row.statut_validation, apiRows: pendingApiRows.filter((note) => Number(note.id_evaluation) === Number(row.id_evaluation)) })).filter((item) => item.name) : [];
  const evaluations = dataMode === "api" ? apiGrouped : allEvaluations.filter((item) => submittedIds.includes(item.id));
  const statusFor = (item) => dataMode === "api" ? (item.apiStatus === "validee_enseignant" ? "En attente de validation pédagogique" : "En attente de validation") : validated.includes(item.id) ? "Validée" : rejected.includes(item.id) ? "Refusée" : "En attente de validation";
  const enteredCount = (item) => Object.values(grades[item.id] || {}).filter((value) => value !== "").length;
  const pendingCount = evaluations.filter((item) => statusFor(item) === "En attente de validation").length;
  const validatedCount = evaluations.filter((item) => statusFor(item) === "Validée").length;
  const rejectedCount = evaluations.filter((item) => statusFor(item) === "Refusée").length;
  const visible = evaluations.filter((item) => (!classFilter || item.className === classFilter) && (!subjectFilter || item.subject === subjectFilter) && (!periodFilter || item.period === periodFilter));
  const selected = visible.find((item) => item.id === selectedId) || visible[0];
  const values = selected ? Object.entries(grades[selected.id] || {}).filter((entry) => entry[1] !== "").map((entry) => ({ student: (dataMode === "api" ? remoteStudents : studentList).find((item) => String(item.id) === String(entry[0])), value: Number(entry[1]) })).filter((entry) => entry.student) : [];
  const numbers = values.map((item) => item.value);
  const mean = numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : 0;
  const validateSelected = async () => { if (!selected || !enteredCount(selected)) return; if (dataMode === "api") { try { const notes = selected.apiRows || [{ id: selected.id_note }]; const responses = await Promise.all(notes.map((note) => api.post("/validations", { id_note: Number(note.id), decision: "validee" }))); const failed = responses.find((response) => response.data?.success !== true); if (failed) throw new Error(failed.data?.message || "Certaines notes n’ont pas pu être validées."); await loadPending(); } catch (err) { setApiError(err.message || "Validation impossible."); } return; } setRejected((list) => list.filter((id) => id !== selected.id)); setRejectionReasons((list) => { const next = { ...list }; delete next[selected.id]; return next; }); setValidated((list) => list.includes(selected.id) ? list : [...list, selected.id]); };
  const rejectSelected = async () => { if (!selected || !rejectReason.trim()) return; if (dataMode === "api") { try { const notes = selected.apiRows || [{ id: selected.id_note }]; const responses = await Promise.all(notes.map((note) => api.post("/validations", { id_note: Number(note.id), decision: "rejetee", commentaire: rejectReason.trim() }))); const failed = responses.find((response) => response.data?.success !== true); if (failed) throw new Error(failed.data?.message || "Certaines notes n’ont pas pu être renvoyées."); setRejectReason(""); await loadPending(); } catch (err) { setApiError(err.message || "Rejet impossible."); } return; } setValidated((list) => list.filter((id) => id !== selected.id)); setRejected((list) => list.includes(selected.id) ? list : [...list, selected.id]); setRejectionReasons((list) => ({ ...list, [selected.id]: rejectReason.trim() })); setRejectReason(""); };
  return (
    <div className="academic-page"><PageHeader title="Validation des notes" description="Vérifiez et approuvez les notes transmises par les enseignants." />
      {apiError && <p className="users-form-error" role="alert">{apiError} <button type="button" onClick={() => loadPending().catch((err) => setApiError(err.message))}>Réessayer</button></p>}
      <div className="academic-metrics validation-metrics"><Metric label="En attente" value={pendingCount} hint="Évaluations à valider" /><Metric label="Validées" value={validatedCount} hint="Validées pour cette période" /><Metric label="Refusées" value={rejectedCount} hint="Renvoyées pour correction" /></div>
      <div className="validation-filters"><span>Filtrer par :</span><label>Classe<select aria-label="Classe" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">Toutes</option>{[...new Set(evaluations.map((item) => item.className))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Matière<select aria-label="Matière" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">Toutes</option>{[...new Set(evaluations.map((item) => item.subject))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Période<select aria-label="Période" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes</option>{[...new Set(evaluations.map((item) => item.period))].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      <div className="validation-workspace"><section className="academic-card validation-list-card"><Table columns={["Enseignant", "Matière", "Classe", "Évaluation", "Date d’envoi", "Notes", "Statut", "Action"]}>
        {visible.map((item) => { const status = statusFor(item); const teacher = item.teacher || (item.subject === "Mathématiques" ? "M. Martin" : item.subject === "Français" ? "Mme Dossou" : "M. Koffi"); return <tr key={item.id} className={selected?.id === item.id ? "selected-row" : ""} onClick={() => setSelectedId(item.id)}><td>{teacher}</td><td>{item.subject}</td><td>{item.className}</td><td>{item.name}</td><td>{item.date || "—"}</td><td>{enteredCount(item)}</td><td><span className={"status-pill " + (status === "Validée" ? "complete" : status === "Refusée" ? "rejected" : "pending")}>{status}</span></td><td><button className="academic-link-button" onClick={() => setSelectedId(item.id)}>Consulter</button></td></tr>; })}
      </Table></section>
      {selected && <aside className="academic-card validation-detail"><div className="validation-detail-head"><h2>Détail de la soumission</h2><span className={"status-pill " + (statusFor(selected) === "Validée" ? "complete" : statusFor(selected) === "Refusée" ? "rejected" : "pending")}>{statusFor(selected)}</span></div><h3>{selected.subject} · {selected.className}</h3><p className="academic-muted">Saisie par {selected.teacher || "l’enseignant"} · {selected.date || "date non renseignée"}</p><div className="validation-summary"><span>Moy. <strong>{mean.toFixed(1)}</strong></span><span>Max. <strong>{numbers.length ? Math.max(...numbers).toFixed(1) : "—"}</strong></span><span>Min. <strong>{numbers.length ? Math.min(...numbers).toFixed(1) : "—"}</strong></span></div><h3>Élèves et notes ({values.length})</h3><div className="validation-grade-list">{values.map(({ student, value }) => <div key={student.id}><span>{student.name}</span><strong>{value.toFixed(1)} / {selected.maxGrade}</strong></div>)}</div>{statusFor(selected) === "Refusée" && rejectionReasons[selected.id] && <p className="academic-notice">Motif du refus : {rejectionReasons[selected.id]}</p>}<label>Motif du refus<textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Obligatoire pour renvoyer la saisie" required={statusFor(selected) !== "Refusée"} /></label><div className="validation-actions"><button className="academic-danger" disabled={!rejectReason.trim()} onClick={rejectSelected}>Refuser</button><button className="academic-primary" disabled={!values.length} onClick={validateSelected}><Check size={16} /> Valider les notes</button></div></aside>}
      </div>
    </div>
  );
}
function subjectCoefficient(evaluation, coefficients = [], dataMode = "mock") {
  if (dataMode === "api") {
    const match = coefficients.find((item) => Number(item.id_classe) === Number(evaluation.id_classe) && Number(item.id_matiere) === Number(evaluation.id_matiere));
    const value = Number(match?.coefficient);
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  try {
    const subjects = JSON.parse(localStorage.getItem("edumanager.subjects.v1") || "[]");
    const sameContext = (subject) => subject.name === evaluation.subject && subject.className === evaluation.className && (!evaluation.schoolYear || subject.schoolYear === evaluation.schoolYear);
    const match = subjects.find((subject) => sameContext(subject) && evaluation.series && subject.series === evaluation.series) || subjects.find(sameContext);
    if (Number(match?.coefficient) > 0) return Number(match.coefficient);
  } catch {
    // Utilise le coefficient de démonstration si le stockage n’est pas lisible.
  }
  return Math.max(0.01, Number(evaluation.coefficient) || 1);
}

function studentAverage(studentId, grades, evaluations, coefficients = [], dataMode = "mock") {
  let total = 0; let weight = 0;
  evaluations.forEach((evaluation) => {
    const value = Number(grades[evaluation.id]?.[studentId]);
    if (Number.isFinite(value) && grades[evaluation.id]?.[studentId] !== "") {
      const coefficient = subjectCoefficient(evaluation, coefficients, dataMode);
      if (!coefficient) return;
      total += (value / Number(evaluation.maxGrade || 20)) * 20 * coefficient;
      weight += coefficient;
    }
  });
  return weight ? total / weight : null;
}

function seriesForClass(className = "") {
  if (/terminale\s+l/i.test(className)) return "L";
  const letter = className.trim().slice(-1).toUpperCase();
  return ["A", "B", "C", "D"].includes(letter) ? letter : "";
}

function StatisticsPage() {
  const dataMode = useDataMode();
  const students = useStudents();
  const { coefficients, error: coefficientError } = useCoefficients();
  const [apiStats, setApiStats] = useState(null);
  const [apiStatsError, setApiStatsError] = useState("");
  const [apiStatsLoading, setApiStatsLoading] = useState(false);
  useEffect(() => {
    if (dataMode !== "api") { setApiStats(null); setApiStatsError(""); return; }
    let active = true;
    setApiStatsLoading(true);
    api.get("/statistiques").then((response) => {
      if (response.data?.success !== true || !response.data.data || !Array.isArray(response.data.data.effectifs_par_classe) || !Array.isArray(response.data.data.notes_par_statut)) throw new Error("Réponse invalide des statistiques.");
      if (active) { setApiStats(response.data.data); setApiStatsError(""); }
    }).catch((err) => { if (active) { setApiStats(null); setApiStatsError(err.message || "Chargement des statistiques impossible."); } })
      .finally(() => { if (active) setApiStatsLoading(false); });
    return () => { active = false; };
  }, [dataMode]);
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [classFilter, setClassFilter] = useState("");
  const [seriesFilter, setSeriesFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const schoolYears = [...new Set(evaluations.map((item) => item.schoolYear).filter((item) => item && item !== "—"))];
  useEffect(() => { if (dataMode === "api" && schoolYears[0]) setYearFilter(schoolYears[0]); }, [dataMode, schoolYears.join("|")]);
  const classes = [...new Set(students.map((item) => item.className))];
  const yearEvaluations = evaluations.filter((item) => (item.schoolYear || "2026-2027") === yearFilter);
  const subjects = [...new Set(yearEvaluations.map((item) => item.subject))];
  const periods = [...new Set(yearEvaluations.map((item) => item.period))];
  const filteredEvaluations = yearEvaluations.filter((item) =>
    (!classFilter || item.className === classFilter) &&
    (!subjectFilter || item.subject === subjectFilter) &&
    (!periodFilter || item.period === periodFilter)
  );
  const reportStudents = students.filter((item) => (dataMode !== "api" || !item.schoolYear || item.schoolYear === yearFilter) && (!classFilter || item.className === classFilter) && (!seriesFilter || seriesForClass(item.className) === seriesFilter));
  const results = reportStudents.map((student) => ({ ...student, average: studentAverage(student.id, grades, filteredEvaluations, coefficients, dataMode) })).filter((student) => student.average !== null);
  const average = results.length ? results.reduce((sum, student) => sum + student.average, 0) / results.length : 0;
  const passRate = results.length ? Math.round((results.filter((student) => student.average >= 10).length / results.length) * 100) : 0;
  const best = results.length ? Math.max(...results.map((student) => student.average)) : 0;
  const classAverages = [...new Set(reportStudents.map((student) => student.className))].map((className) => {
    const classResults = results.filter((student) => student.className === className);
    return { className, average: classResults.length ? classResults.reduce((sum, student) => sum + student.average, 0) / classResults.length : null };
  }).filter((item) => item.average !== null);
  const subjectAverages = [...new Set(filteredEvaluations.map((item) => item.subject))].map((subject) => {
    const values = filteredEvaluations.filter((item) => item.subject === subject).flatMap((item) =>
      reportStudents.filter((student) => !classFilter || student.className === classFilter).map((student) => {
        const grade = grades[item.id]?.[student.id];
        return grade === undefined || grade === "" ? null : Number(grade) / Number(item.maxGrade || 20) * 20;
      }).filter((value) => value !== null && Number.isFinite(value))
    );
    return { name: subject, average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0 };
  });
  const trend = [...filteredEvaluations].sort((a, b) => a.date.localeCompare(b.date)).map((item) => {
    const values = reportStudents.filter((student) => !classFilter || student.className === classFilter).map((student) => {
      const grade = grades[item.id]?.[student.id];
      return grade === undefined || grade === "" ? null : Number(grade) / Number(item.maxGrade || 20) * 20;
    }).filter((value) => value !== null && Number.isFinite(value));
    return { label: item.date ? new Date(item.date + "T00:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }) : item.name, average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0 };
  });
  const linePoints = trend.map((item, index) => {
    const x = trend.length < 2 ? 300 : 30 + index * (540 / (trend.length - 1));
    const y = 160 - Math.max(0, Math.min(20, item.average)) * 7;
    return x + "," + y;
  }).join(" ");
  const bands = [{ label: "Moins de 8", min: 0, max: 8 }, { label: "8 à 10", min: 8, max: 10 }, { label: "10 à 12", min: 10, max: 12 }, { label: "12 à 14", min: 12, max: 14 }, { label: "14 à 16", min: 14, max: 16 }, { label: "Plus de 16", min: 16, max: 21 }].map((band) => ({ ...band, count: results.filter((student) => student.average >= band.min && student.average < band.max).length }));
  const maxBand = Math.max(1, ...bands.map((item) => item.count));
  const exportStatistics = () => {
    const rows = [["Élève", "Classe", "Moyenne / 20"], ...[...results].sort((a, b) => b.average - a.average).map((student) => [student.name, student.className, student.average.toFixed(2)])];
    const content = rows.map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "statistiques-edumanager.csv"; link.click(); URL.revokeObjectURL(url);
  };

  if (dataMode === "api") return (
    <div className="academic-page statistics-page"><PageHeader title="Statistiques" description="Indicateurs calculés et renvoyés par le backend." />
      {apiStatsError && <p className="users-form-error" role="alert">{apiStatsError}</p>}
      {apiStatsLoading && <p className="academic-muted" role="status">Chargement des statistiques depuis l’API…</p>}
      {!apiStatsLoading && apiStats && <>
        <div className="academic-metrics statistics-metrics"><Metric label="Moyenne des résultats enregistrés" value={apiStats.moyenne_generale === null ? "—" : Number(apiStats.moyenne_generale).toFixed(2) + " / 20"} hint="Résultats issus des délibérations sauvegardées" /><Metric label="Classes recensées" value={apiStats.effectifs_par_classe.length} hint="Effectifs fournis par le backend" /><Metric label="Notes enregistrées" value={apiStats.notes_par_statut.reduce((sum, row) => sum + Number(row.total || 0), 0)} hint="Réparties par statut de validation" /></div>
        <div className="statistics-dashboard-grid">
          <section className="academic-card statistics-visual-card"><h2>Effectifs par classe</h2><Table columns={["Classe", "Effectif"]}>{apiStats.effectifs_par_classe.map((row) => <tr key={row.classe}><td>{row.classe}</td><td>{Number(row.effectif).toLocaleString("fr-FR")}</td></tr>)}</Table>{!apiStats.effectifs_par_classe.length && <p className="academic-empty">Aucune classe n’est renvoyée par l’API.</p>}</section>
          <section className="academic-card statistics-visual-card"><h2>Notes par statut</h2><Table columns={["Statut", "Nombre"]}>{apiStats.notes_par_statut.map((row) => <tr key={row.statut_validation}><td>{row.statut_validation}</td><td>{Number(row.total).toLocaleString("fr-FR")}</td></tr>)}</Table>{!apiStats.notes_par_statut.length && <p className="academic-empty">Aucune note enregistrée.</p>}</section>
        </div>
      </>}
    </div>
  );

  return (
    <div className="academic-page statistics-page"><PageHeader title="Statistiques" description="Suivez les résultats, les moyennes et la progression des élèves." />
      {dataMode === "api" && coefficientError && <p className="users-form-error" role="alert">{coefficientError} Les moyennes pondérées ne peuvent pas être calculées sans les coefficients API.</p>}
      <div className="statistics-filters"><label>Année scolaire<select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>{dataMode === "api" ? schoolYears.map((item) => <option key={item}>{item}</option>) : <><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></>}</select></label><label>Classe<select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">Toutes</option>{classes.map((item) => <option key={item}>{item}</option>)}</select></label><label>Série<select value={seriesFilter} onChange={(event) => setSeriesFilter(event.target.value)}><option value="">Toutes</option>{[...new Set(students.map((item) => seriesForClass(item.className)).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Matière<select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">Toutes</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label><label>Période<select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><button className="academic-primary statistics-export" onClick={exportStatistics}><Download size={16} /> Exporter les statistiques</button></div>
      {!results.length && <div className="academic-empty">Aucun résultat disponible pour les filtres sélectionnés.</div>}
      <div className="academic-metrics statistics-metrics"><Metric label="Moyenne générale" value={results.length ? average.toFixed(2) + " / 20" : "—"} hint="Toutes les notes saisies" /><Metric label="Taux de réussite" value={results.length ? passRate + "%" : "—"} hint="Moyenne égale ou supérieure à 10" /><Metric label="Meilleure moyenne" value={results.length ? best.toFixed(2) + " / 20" : "—"} hint="Parmi les élèves évalués" /><Metric label="Plus faible moyenne" value={results.length ? Math.min(...results.map((student) => student.average)).toFixed(2) + " / 20" : "—"} hint="Parmi les élèves évalués" /><Metric label="Nombre d’étudiants" value={results.length} hint={"Sur " + reportStudents.length + " élèves"} /></div>
      <div className="statistics-dashboard-grid">
        <section className="academic-card statistics-visual-card"><h2>Comparaison des moyennes par classe</h2>{classAverages.length ? <div className="statistics-bars">{classAverages.map((item) => <div className="statistics-bar-row" key={item.className}><span>{item.className}</span><div className="average-track"><i style={{ width: `${Math.min(100, item.average * 5)}%` }} /></div><strong>{item.average.toFixed(1)}</strong></div>)}</div> : <p className="academic-empty">Les moyennes de classe s’afficheront après la saisie des notes.</p>}</section>
        <section className="academic-card statistics-visual-card"><h2>Performance par matière</h2><div className="subject-column-chart"><div className="subject-chart-axis"><span>20</span><span>15</span><span>10</span><span>5</span><span>0</span></div><div className="subject-chart-plot">{subjectAverages.map((item) => <div className="subject-chart-column" key={item.name}><span className="subject-bar-value">{item.average.toFixed(1)}</span><div className="subject-bar-track"><i style={{ height: Math.max(2, item.average * 5) + "%" }} /></div><span className="subject-chart-label">{item.name}</span></div>)}</div></div></section>
        <section className="academic-card statistics-visual-card"><h2>Évolution des performances</h2><div className="performance-trend-chart"><div className="trend-chart-axis"><span>20</span><span>15</span><span>10</span><span>5</span><span>0</span></div><svg viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label="Évolution de la moyenne aux évaluations"><defs><linearGradient id="statsArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2680e8" stopOpacity=".35" /><stop offset="100%" stopColor="#2680e8" stopOpacity=".02" /></linearGradient></defs><polygon points={"0,180 " + linePoints + " 600,180"} fill="url(#statsArea)" /><polyline points={linePoints} fill="none" stroke="#2680e8" strokeWidth="3" vectorEffect="non-scaling-stroke" />{trend.map((item, index) => { const x = trend.length < 2 ? 300 : 30 + index * (540 / (trend.length - 1)); const y = 160 - Math.max(0, Math.min(20, item.average)) * 7; return <circle key={item.label + index} cx={x} cy={y} r="4" fill="#2680e8" />; })}</svg><div className="trend-chart-labels">{trend.map((item, index) => <span key={item.label + index}>{item.label}</span>)}</div></div></section>
        <section className="academic-card statistics-visual-card"><h2>Distribution des notes par tranche</h2><div className="grade-band-chart">{bands.map((band) => <div className="grade-band-row" key={band.label}><span>{band.label}</span><div className="grade-band-track"><i style={{ width: (band.count / maxBand * 100) + "%" }} /></div><strong>{band.count}</strong></div>)}</div></section>
        <section className="academic-card statistics-visual-card"><h2>Classement des élèves</h2><Table columns={["Rang", "Nom de l’étudiant", "Classe", "Moyenne", "Mention"]}>{[...results].sort((a, b) => b.average - a.average).map((student, index) => <tr key={student.id}><td>{index + 1}e</td><td><strong>{student.name}</strong></td><td>{student.className}</td><td>{student.average.toFixed(2)}</td><td><span className={"status-pill " + (student.average >= 14 ? "complete" : "pending")}>{student.average >= 14 ? "Très Bien" : student.average >= 10 ? "Bien" : "À renforcer"}</span></td></tr>)}</Table></section>
      </div>
      <p className="academic-muted">Calcul provisoire à partir des notes disponibles ; les coefficients définitifs seront appliqués selon le paramétrage de chaque matière.</p>
    </div>
  );
}
function DeliberationsPage() {
  const dataMode = useDataMode();
  const students = useStudents();
  const { coefficients, error: coefficientError } = useCoefficients();
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [apiDeliberations, setApiDeliberations] = useState([]);
  const [apiClasses, setApiClasses] = useState([]);
  const [apiYears, setApiYears] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedYearId, setSelectedYearId] = useState("");
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const [apiDeliberationError, setApiDeliberationError] = useState("");
  const [apiDeliberationMessage, setApiDeliberationMessage] = useState("");
  const [apiDeliberationLoading, setApiDeliberationLoading] = useState(false);
  const [apiDeliberationSaving, setApiDeliberationSaving] = useState(false);
  const loadApiDeliberations = async () => {
    const [deliberationResponse, classResponse, yearResponse] = await Promise.all([api.get("/deliberations"), api.get("/classes"), api.get("/annees-scolaires")]);
    for (const response of [deliberationResponse, classResponse, yearResponse]) if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide du backend de délibération.");
    setApiDeliberations(deliberationResponse.data.data);
    setApiClasses(classResponse.data.data);
    setApiYears(yearResponse.data.data);
    setSelectedClassId((current) => current || String(classResponse.data.data[0]?.id || ""));
    setSelectedYearId((current) => current || String(yearResponse.data.data[0]?.id || ""));
    setApiDeliberationError("");
  };
  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    setApiDeliberationLoading(true);
    loadApiDeliberations().catch((err) => { if (active) { setApiDeliberationError(err.message || "Chargement des délibérations impossible."); setApiDeliberations([]); } })
      .finally(() => { if (active) setApiDeliberationLoading(false); });
    return () => { active = false; };
  }, [dataMode]);
  const createApiDeliberation = async (event) => {
    event.preventDefault();
    if (!selectedClassId || !selectedYearId) return;
    setApiDeliberationSaving(true); setApiDeliberationError(""); setApiDeliberationMessage("");
    try {
      const response = await api.post("/deliberations", { id_classe: Number(selectedClassId), id_annee_scolaire: Number(selectedYearId), id_periode: selectedPeriodId ? Number(selectedPeriodId) : null });
      if (response.data?.success !== true) throw new Error(response.data?.message || "La délibération n’a pas été enregistrée.");
      setApiDeliberationMessage(response.data.data?.message || "Délibération enregistrée.");
      await loadApiDeliberations();
    } catch (err) { setApiDeliberationError(err.message || "Impossible d’enregistrer la délibération."); }
    finally { setApiDeliberationSaving(false); }
  };
  const [className, setClassName] = useState("Toutes les classes");
  const [period, setPeriod] = useState("Toutes les périodes");
  const [year, setYear] = useState("2026-2027");
  const years = [...new Set(evaluations.map((item) => item.schoolYear).filter((item) => item && item !== "—"))];
  useEffect(() => { if (dataMode === "api" && years[0]) setYear(years[0]); }, [dataMode, years.join("|")]);
  const periods = [...new Set(evaluations.map((item) => item.period))];
  const filteredEvaluations = evaluations.filter((item) => (dataMode !== "api" || item.schoolYear === year) && (period === "Toutes les périodes" || item.period === period));
  const results = students.filter((student) => (dataMode !== "api" || !student.schoolYear || student.schoolYear === year) && (className === "Toutes les classes" || student.className === className))
    .map((student) => ({ ...student, average: studentAverage(student.id, grades, filteredEvaluations, coefficients, dataMode) }));
  const evaluated = results.filter((student) => student.average !== null);
  const average = evaluated.length ? evaluated.reduce((sum, student) => sum + student.average, 0) / evaluated.length : 0;
  const admitted = evaluated.filter((student) => student.average >= 10).length;
  if (dataMode === "api") return (
    <div className="academic-page"><PageHeader title="Délibérations" description="Calcul officiel effectué et enregistré par le backend à la demande du conseil." />
      <p className="academic-notice">L’enregistrement crée les résultats officiels en base et peut notifier les élèves et leurs parents. Il ne se produit qu’après avoir cliqué sur le bouton ci-dessous.</p>
      {apiDeliberationError && <p className="users-form-error" role="alert">{apiDeliberationError} <button type="button" onClick={() => loadApiDeliberations().catch((err) => setApiDeliberationError(err.message))}>Réessayer</button></p>}
      {apiDeliberationMessage && <p className="academic-success" role="status"><Check size={16} />{apiDeliberationMessage}</p>}
      <form className="academic-card deliberation-filters" onSubmit={createApiDeliberation}>
        <label>Année scolaire<select value={selectedYearId} onChange={(event) => setSelectedYearId(event.target.value)} required><option value="">Choisir une année</option>{apiYears.map((item) => <option key={item.id} value={item.id}>{item.libelle}</option>)}</select></label>
        <label>Classe<select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} required><option value="">Choisir une classe</option>{apiClasses.map((item) => <option key={item.id} value={item.id}>{item.libelle}</option>)}</select></label>
        <label>Période<select value={selectedPeriodId} onChange={(event) => setSelectedPeriodId(event.target.value)}><option value="">Année entière</option>{periods.filter((item) => !selectedYearId || String(item.id_school_year) === String(selectedYearId)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <button className="academic-primary" type="submit" disabled={apiDeliberationSaving || apiDeliberationLoading || !selectedClassId || !selectedYearId}>{apiDeliberationSaving ? "Calcul et enregistrement…" : "Calculer et enregistrer la délibération"}</button>
      </form>
      <section className="academic-card"><h2>Délibérations enregistrées</h2>{apiDeliberationLoading ? <p role="status">Chargement depuis la base de données…</p> : <Table columns={["Date", "Année scolaire", "Période", "Classe", "Statut"]}>{apiDeliberations.map((item) => <tr key={item.id}><td>{item.date_deliberation}</td><td>{item.annee_scolaire}</td><td>{item.periode || "Année entière"}</td><td>{item.classe}</td><td>{item.statut}</td></tr>)}</Table>}{!apiDeliberationLoading && !apiDeliberations.length && !apiDeliberationError && <p className="academic-empty">Aucune délibération n’a encore été enregistrée.</p>}</section>
    </div>
  );
  return (
    <div className="academic-page"><PageHeader title="Délibérations" description="Examinez les résultats avant la validation du conseil de classe." />
      {dataMode === "api" && coefficientError && <p className="users-form-error" role="alert">{coefficientError} Les moyennes pondérées ne peuvent pas être calculées sans les coefficients API.</p>}
      <div className="academic-notice">Les propositions affichées sont provisoires. La décision officielle doit être confirmée par le conseil de classe.</div>
      <section className="academic-card deliberation-filters">
        <label>Année scolaire<select value={year} onChange={(event) => setYear(event.target.value)}>{dataMode === "api" ? years.map((item) => <option key={item}>{item}</option>) : <option>2026-2027</option>}</select></label>
        <label>Classe<select value={className} onChange={(event) => setClassName(event.target.value)}><option>Toutes les classes</option>{[...new Set(students.map((student) => student.className))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Période<select value={period} onChange={(event) => setPeriod(event.target.value)}><option>Toutes les périodes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label>
      </section>
      <div className="academic-metrics deliberation-metrics">
        <Metric label="Élèves examinés" value={evaluated.length + " / " + results.length} hint="Avec au moins une note" />
        <Metric label="Moyenne de la classe" value={evaluated.length ? average.toFixed(2) + " / 20" : "—"} hint="Résultats disponibles" />
        <Metric label="Admis" value={admitted} hint="Moyenne ≥ 10/20" />
        <Metric label="À examiner" value={evaluated.length - admitted} hint="Moyenne inférieure à 10/20" />
      </div>
      <section className="academic-card"><h2>Résultats provisoires</h2><Table columns={["Élève", "Classe", "Moyenne provisoire", "Décision proposée", "Dossier"]}>
        {[...results].sort((a, b) => (b.average ?? -1) - (a.average ?? -1)).map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small className="academic-subtext">{student.id}</small></td><td>{student.className}</td><td>{student.average === null ? "—" : student.average.toFixed(2) + " / 20"}</td><td>{student.average === null ? "En attente des notes" : student.average >= 10 ? "Admis(e)" : "À renforcer"}</td><td><span className={"status-pill " + (student.average !== null && student.average >= 10 ? "complete" : "pending")}>{student.average === null ? "Notes manquantes" : "À examiner"}</span></td></tr>)}
      </Table></section>
    </div>
  );
}
function BulletinsPage() {
  const students = useStudents();
  const dataMode = useDataMode();
  const { user } = useAuth();
  const [apiBulletins, setApiBulletins] = useState([]);
  const [apiBulletinLoading, setApiBulletinLoading] = useState(false);
  const [apiBulletinError, setApiBulletinError] = useState("");
  const [selectedApiBulletin, setSelectedApiBulletin] = useState("");
  const [apiBulletinClass, setApiBulletinClass] = useState("");
  const [apiBulletinYear, setApiBulletinYear] = useState("");
  useEffect(() => {
    if (dataMode !== "api") { setApiBulletins([]); setApiBulletinError(""); return; }
    let active = true;
    const load = async () => {
      setApiBulletinLoading(true); setApiBulletinError("");
      try {
        let rows = [];
        if (Number(user?.id_role) === 5) {
          const childResponse = await api.get("/parent/enfants");
          const children = childResponse.data?.success === true ? childResponse.data.data?.enfants || [] : [];
          const results = await Promise.all(children.map((child) => api.get("/bulletins", { params: { id_eleve: Number(child.id) } })));
          rows = results.flatMap((response) => response.data?.success === true && Array.isArray(response.data.data) ? response.data.data : []);
        } else {
          const response = await api.get("/bulletins");
          if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide des bulletins.");
          rows = response.data.data;
        }
        if (active) { setApiBulletins(rows); setApiBulletinError(""); }
      } catch (err) { if (active) { setApiBulletins([]); setApiBulletinError(err.message || "Chargement des bulletins impossible."); } }
      finally { if (active) setApiBulletinLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [dataMode, user?.id, user?.id_role]);
  const { coefficients, error: coefficientError } = useCoefficients();
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [studentId, setStudentId] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("1er trimestre");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const [statusFilter, setStatusFilter] = useState("");
  useEffect(() => {
    if (dataMode === "api" && students[0]?.schoolYear) setYearFilter(students[0].schoolYear);
  }, [dataMode, students]);
  const student = students.find((item) => item.id === studentId) || students[0];
  const selectedStudentId = student?.id || "";
  const yearEvaluations = evaluations.filter((item) => (item.schoolYear || "2026-2027") === yearFilter);
  const periods = [...new Set(yearEvaluations.map((item) => item.period))];
  const classStudents = students.filter((item) => (dataMode !== "api" || !item.schoolYear || item.schoolYear === yearFilter) && (!classFilter || item.className === classFilter));
  const selectedEvaluations = yearEvaluations.filter((ev) => !periodFilter || ev.period === periodFilter);
  const studentStats = classStudents.map((item) => ({ ...item, average: studentAverage(item.id, grades, selectedEvaluations, coefficients, dataMode) }));
  const visibleStudentStats = studentStats.filter((item) => !statusFilter || (statusFilter === "Généré" ? item.average !== null : item.average === null));
  const rows = yearEvaluations.filter((item) => item.className === student?.className && (!periodFilter || item.period === periodFilter)).map((item) => ({ evaluation: item, grade: grades[item.id]?.[selectedStudentId] }));
  const present = rows.filter((row) => row.grade !== undefined && row.grade !== "");
  const average = selectedStudentId ? studentAverage(selectedStudentId, grades, selectedEvaluations, coefficients, dataMode) : null;
  const sorted = [...studentStats].filter((item) => item.average !== null).sort((a, b) => b.average - a.average);
  const rank = sorted.findIndex((item) => item.id === selectedStudentId) + 1;
  const classAverage = sorted.length ? sorted.reduce((sum, item) => sum + item.average, 0) / sorted.length : null;
  const apiVisibleBulletins = apiBulletins.filter((item) => (!apiBulletinClass || item.classe === apiBulletinClass) && (!apiBulletinYear || item.annee_scolaire === apiBulletinYear));
  const apiBulletinKey = (item) => `${item.id_deliberation}:${item.id_eleve}`;
  const apiBulletin = apiVisibleBulletins.find((item) => apiBulletinKey(item) === selectedApiBulletin) || apiVisibleBulletins[0];
  if (dataMode === "api") return (
    <div className="academic-page"><PageHeader title="Bulletins scolaires" description="Bulletins issus des délibérations enregistrées dans la base de données." action={<button className="academic-secondary" disabled={!apiBulletin} onClick={() => window.print()}><Printer size={16} /> Imprimer le bulletin</button>} />
      {apiBulletinError && <p className="users-form-error" role="alert">{apiBulletinError}</p>}
      <section className="academic-card bulletin-filters"><label>Année scolaire<select value={apiBulletinYear} onChange={(event) => setApiBulletinYear(event.target.value)}><option value="">Toutes</option>{[...new Set(apiBulletins.map((item) => item.annee_scolaire).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Classe<select value={apiBulletinClass} onChange={(event) => setApiBulletinClass(event.target.value)}><option value="">Toutes</option>{[...new Set(apiBulletins.map((item) => item.classe).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label></section>
      <div className="bulletin-workspace"><section className="academic-card bulletin-list"><h2>Bulletins publiés</h2>{apiBulletinLoading ? <p role="status">Chargement depuis le backend…</p> : <Table columns={["Élève", "Classe", "Période", "Moyenne", "Rang", "Décision", ""]}>{apiVisibleBulletins.map((item) => <tr className={apiBulletinKey(item) === apiBulletinKey(apiBulletin || {}) ? "selected-row" : ""} key={apiBulletinKey(item)} onClick={() => setSelectedApiBulletin(apiBulletinKey(item))}><td>{item.prenom_eleve} {item.nom_eleve}<small className="academic-subtext">{item.matricule}</small></td><td>{item.classe}</td><td>{item.periode || "Année"}</td><td>{Number(item.moyenne_generale).toFixed(2)} / 20</td><td>{item.rang}</td><td>{item.decision}</td><td><button className="academic-link-button" onClick={() => setSelectedApiBulletin(apiBulletinKey(item))}>Voir</button></td></tr>)}</Table>}{!apiBulletinLoading && !apiVisibleBulletins.length && !apiBulletinError && <p className="academic-empty">Aucun bulletin officiel n’est disponible pour ces filtres.</p>}</section>
        <section className="academic-card bulletin-preview-panel"><h2>Bulletin officiel</h2>{apiBulletin ? <div className="bulletin-paper"><div className="bulletin-school-head"><img className="bulletin-logo" src="/logo.png" alt="Logo EduManager" /><div className="bulletin-school-name"><strong>ÉTABLISSEMENT SCOLAIRE</strong><small>{apiBulletin.annee_scolaire}</small></div></div><h3>BULLETIN DE NOTES{apiBulletin.periode ? " - " + apiBulletin.periode.toUpperCase() : ""}</h3><div className="bulletin-student-meta"><span><b>Nom :</b> {apiBulletin.prenom_eleve} {apiBulletin.nom_eleve}</span><span><b>Matricule :</b> {apiBulletin.matricule}</span><span><b>Classe :</b> {apiBulletin.classe}</span><span><b>Date :</b> {apiBulletin.date_deliberation}</span></div><Table columns={["Matière", "Moyenne / 20"]}>{(apiBulletin.moyennes_matiere || []).map((item) => <tr key={item.matiere}><td>{item.matiere}</td><td>{Number(item.moyenne).toFixed(2)}</td></tr>)}</Table><div className="bulletin-summary"><strong>Moyenne générale : {Number(apiBulletin.moyenne_generale).toFixed(2)} / 20</strong><strong>Rang : {apiBulletin.rang}</strong><span>Décision : {apiBulletin.decision}</span>{apiBulletin.appreciation && <span>Appréciation : {apiBulletin.appreciation}</span>}</div><div className="bulletin-signatures"><span>La Direction</span><span>Le Professeur principal</span></div></div> : <p className="academic-empty">Sélectionne un bulletin disponible.</p>}</section></div>
    </div>
  );
  return (
    <div className="academic-page"><PageHeader title="Bulletins scolaires" description="Consultez et imprimez les aperçus provisoires." action={<button className="academic-secondary" onClick={() => window.print()}><Printer size={16} /> Télécharger / imprimer en PDF</button>} />
      {dataMode === "api" && coefficientError && <p className="users-form-error" role="alert">{coefficientError} Les moyennes pondérées ne peuvent pas être calculées sans les coefficients API.</p>}
      <section className="academic-card bulletin-filters"><label>Année scolaire<select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>{dataMode === "api" ? [...new Set(students.map((item) => item.schoolYear).filter(Boolean))].map((item) => <option key={item}>{item}</option>) : <><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></>}</select></label><label>Classe<select value={classFilter} onChange={(event) => { const value = event.target.value; setClassFilter(value); const next = students.find((item) => !value || item.className === value); if (next) setStudentId(next.id); }}><option value="">Toutes les classes</option>{[...new Set(students.map((item) => item.className))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Période<select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes les périodes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Statut<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Tous</option><option>Généré</option><option>En attente</option></select></label></section>
      <div className="bulletin-workspace">
        <section className="academic-card bulletin-list"><h2>Liste des bulletins</h2><Table columns={["Matricule", "Nom et prénom", "Classe", "Moyenne", "Rang", "Statut", ""]}>
          {visibleStudentStats.map((item) => { const itemRank = sorted.findIndex((entry) => entry.id === item.id) + 1; const isSelected = item.id === selectedStudentId; return <tr className={isSelected ? "selected-row" : ""} key={item.id} onClick={() => setStudentId(item.id)}><td>{item.matricule || item.id}</td><td><strong>{item.name}</strong></td><td>{item.className}</td><td>{item.average === null ? "—" : item.average.toFixed(2)}</td><td>{itemRank ? itemRank + "e / " + sorted.length : "—"}</td><td><span className={"status-pill " + (item.average === null ? "pending" : "complete")}>{item.average === null ? "En attente" : "Généré"}</span></td><td><button className="academic-link-button" aria-label={"Voir le bulletin de " + item.name} onClick={() => setStudentId(item.id)}>Voir</button></td></tr>; })}
        </Table><div className="bulletin-list-footer">Affichage de {visibleStudentStats.length} bulletin(s)</div></section>
        <section className="academic-card bulletin-preview-panel"><h2>Aperçu du bulletin</h2><div className="bulletin-paper"><div className="bulletin-school-head"><img className="bulletin-logo" src="/logo.png" alt="Logo EduManager" /><div className="bulletin-school-name"><strong>ÉTABLISSEMENT SCOLAIRE</strong><small>Année scolaire 2026-2027</small></div></div><h3>BULLETIN DE NOTES{periodFilter ? " - " + periodFilter.toUpperCase() : ""}</h3><div className="bulletin-student-meta"><span><b>Nom :</b> {student?.name}</span><span><b>Matricule :</b> {student?.id}</span><span><b>Classe :</b> {student?.className}</span><span><b>Effectif :</b> {students.filter((item) => item.className === student?.className).length} élèves</span></div>
          <Table columns={["Matière", "Coeff.", "Note", "Appréciation"]}>{present.map(({ evaluation, grade }) => <tr key={evaluation.id}><td>{evaluation.subject}</td><td>{subjectCoefficient(evaluation, coefficients, dataMode) ?? "—"}</td><td>{Number(grade).toFixed(2)} / {evaluation.maxGrade}</td><td>{Number(grade) >= 14 ? "Très bon travail." : Number(grade) >= 10 ? "Ensemble convenable." : "À renforcer."}</td></tr>)}</Table>
          {!present.length && <p className="academic-empty">Aucune note saisie pour cet élève.</p>}<div className="bulletin-summary"><strong>Moyenne générale : {average === null ? "—" : average.toFixed(2) + " / 20"}</strong><strong>Rang : {rank ? rank + "e / " + sorted.length : "—"}</strong><span>Moyenne de classe : {classAverage === null ? "—" : classAverage.toFixed(2) + " / 20"}</span></div><div className="bulletin-signatures"><span>La Direction</span><span>Le Professeur principal</span></div></div></section>
      </div>
    </div>
  );
}
function NotificationsPage() {
  const dataMode = useDataMode();
  const { user } = useAuth();
  const [items, setItems] = useStoredState("edumanager.notifications.v1", dataMode === "api" ? [] : [
    { id: 1, title: "Validation des notes - Mathématiques (3ème A)", body: "Les notes saisies par M. Martin attendent une validation.", date: "Aujourd’hui, 10h15", recipient: "M. Robert Dupont", channel: "Email", read: false, status: "Envoyée", path: "/validations" },
    { id: 2, title: "Publication des bulletins - 1er trimestre", body: "Les bulletins sont prêts pour la consultation.", date: "Hier, 14h30", recipient: "Parents (3ème A)", channel: "Email", read: true, status: "Envoyée", path: "/bulletins" },
    { id: 3, title: "Rappel : clôture de la saisie des notes", body: "La saisie du premier trimestre ferme prochainement.", date: "14 déc., 09h00", recipient: "Tous les enseignants", channel: "Email", read: true, status: "Envoyée", path: "/notes" },
    { id: 4, title: "Informations académiques - Conseil de classe", body: "Le conseil de classe se tiendra cette semaine.", date: "12 déc., 11h00", recipient: "Enseignants, parents", channel: "WhatsApp", read: true, status: "Envoyée", path: "/deliberations" },
  ]);
  const [activeTab, setActiveTab] = useState("Toutes");
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", recipient: "Tous les enseignants", channel: dataMode === "api" ? "application" : "Email" });
  const [apiError, setApiError] = useState("");
  const loadNotifications = async () => {
    const response = await api.get("/notifications");
    if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("Réponse invalide des notifications.");
    setItems(response.data.data.map((item) => ({ id: Number(item.id), title: item.titre, body: item.message, date: new Date(item.date_creation).toLocaleString("fr-FR"), recipient: "Mon compte", channel: item.canal === "email" ? "Email" : item.canal === "whatsapp" ? "WhatsApp" : "Application", read: Number(item.lu) === 1 || item.lu === true, status: item.statut_envoi === "echec" ? "Échec" : "Envoyée", path: "/notifications" })));
    setApiError("");
  };
  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    loadNotifications().catch((err) => { if (active) { setItems([]); setApiError(err.message || "Chargement des notifications impossible."); } });
    setShowForm(false);
    return () => { active = false; };
  }, [dataMode]);
  const unread = items.filter((item) => !item.read).length;
  const statusFor = (item) => item.status || "Envoyée";
  const sent = items.filter((item) => statusFor(item) === "Envoyée").length;
  const pending = items.filter((item) => statusFor(item) === "En attente").length;
  const visible = items.filter((item) => activeTab === "Toutes" || (activeTab === "Non lues" && !item.read) || (activeTab === "Envoyées" && statusFor(item) === "Envoyée") || (activeTab === "En attente" && statusFor(item) === "En attente"));
  const addNotification = async (event) => {
    event.preventDefault();
    if (dataMode === "api") {
      try { const groupes = { "Tous les enseignants": "enseignants", "Tous les parents": "parents", "Personnel administratif": "personnel" }; const response = await api.post("/notifications", { titre: draft.title, message: draft.body, groupe: groupes[draft.recipient], canal: draft.channel }); if (response.data?.success !== true) throw new Error(response.data?.message || "Création de la notification impossible."); await loadNotifications(); setDraft({ title: "", body: "", recipient: "Tous les enseignants", channel: "application" }); setShowForm(false); setActiveTab("Toutes"); if(response.data.data?.echecs) setApiError(`${response.data.data.envoyees} envoi(s) réussi(s), ${response.data.data.echecs} échec(s). Consulte les statuts dans la liste.`); }
      catch (err) { setApiError(err.message || "Création de la notification impossible."); }
      return;
    }
    setItems((list) => [{ ...draft, id: Date.now(), date: "À l’instant", read: false, status: "En attente", path: "/notifications" }, ...list]);
    setDraft({ title: "", body: "", recipient: "Tous les enseignants", channel: "Email" });
    setShowForm(false);
    setActiveTab("Toutes");
  };
  const markRead = async (item) => {
    if (dataMode !== "api") { setItems((list) => list.map((entry) => entry.id === item.id ? { ...entry, read: true } : entry)); return; }
    if (item.read) return;
    try { await api.patch(`/notifications/${item.id}`, { id: Number(item.id) }); await loadNotifications(); }
    catch (err) { setApiError(err.message || "Impossible de marquer la notification comme lue."); }
  };
  const markAllRead = async () => {
    if (dataMode !== "api") { setItems((list) => list.map((item) => ({ ...item, read: true }))); return; }
    try { await Promise.all(items.filter((item) => !item.read).map((item) => api.patch(`/notifications/${item.id}`, { id: Number(item.id) }))); await loadNotifications(); }
    catch (err) { setApiError(err.message || "Certaines notifications n’ont pas pu être marquées comme lues."); await loadNotifications().catch(() => {}); }
  };
  return (
    <div className="academic-page"><PageHeader title="Notifications" description="Consultez les notifications liées à votre compte." action={<div className="notification-header-actions">{unread > 0 && <button className="academic-secondary" onClick={markAllRead}>Tout marquer comme lu</button>}<button className="academic-primary" disabled={dataMode === "api" && ![1,2].includes(Number(user?.id_role))} onClick={() => setShowForm((value) => !value)}><Plus size={16} /> Nouvelle notification</button></div>} />
      {dataMode === "api" && <p className="academic-notice">Choisis le canal application, e-mail ou WhatsApp. Les canaux e-mail et WhatsApp requièrent leurs paramètres serveur ainsi que le consentement des destinataires.</p>}
      {apiError && <p className="users-form-error" role="alert">{apiError} <button type="button" onClick={() => loadNotifications().catch((err) => setApiError(err.message))}>Réessayer</button></p>}
      <div className="academic-metrics notification-metrics"><Metric label="Total des notifications" value={items.length} hint="Toutes les communications" /><Metric label="Non lues" value={unread} hint="À consulter" /><Metric label="Envoyées" value={sent} hint="Communications délivrées" /><Metric label="En attente" value={pending} hint="À transmettre" /></div>
      {showForm && <form className="academic-card notification-compose" onSubmit={addNotification}><label>Titre<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label><label>Message<textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} required /></label><label>Destinataires<select value={draft.recipient} onChange={(event) => setDraft({ ...draft, recipient: event.target.value })}><option>Tous les enseignants</option><option>Tous les parents</option><option>Personnel administratif</option></select></label><label>Canal<select value={draft.channel} onChange={(event) => setDraft({ ...draft, channel: event.target.value })}>{dataMode === "api" ? <><option value="application">Dans l’application</option><option value="email">E-mail</option><option value="whatsapp">WhatsApp</option></> : <><option>Email</option><option>WhatsApp</option></>}</select></label><button className="academic-primary" type="submit"><Bell size={16} /> Créer la notification</button></form>}
      <div className="notification-tabs" role="tablist" aria-label="Filtrer les notifications">{["Toutes", "Non lues", "Envoyées", "En attente"].map((tab) => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}{tab === "Non lues" ? " (" + unread + ")" : ""}</button>)}</div>
      <section className="academic-card notification-table-card"><Table columns={["Notification", "Destinataire", "Date d’envoi", "Canal", "Statut", ""]}>
        {visible.map((item) => <tr key={item.id} className={!item.read ? "unread-row" : ""}><td><strong>{item.title}</strong><small className="academic-subtext">{item.body}</small></td><td>{item.recipient || "Mon compte"}</td><td>{item.date}</td><td><span className={"channel-pill " + (item.channel === "WhatsApp" ? "whatsapp" : "")}><Bell size={14} />{item.channel || "Application"}</span></td><td><span className={"status-pill " + (statusFor(item) === "Envoyée" ? "complete" : "pending")}>{statusFor(item)}</span><small className="academic-subtext">{item.read ? "Lue" : "Non lue"}</small></td><td><Link className="academic-link-button" to={item.path || "/notifications"} onClick={() => markRead(item)}>Ouvrir</Link></td></tr>)}
      </Table></section>
    </div>
  );
}
function SettingsPage() {
  const dataMode = useDataMode();
  const [apiSettingsError, setApiSettingsError] = useState("");
  const [apiSettingsLoading, setApiSettingsLoading] = useState(false);
  const [passwordFields, setPasswordFields] = useState({ current: "", next: "", confirm: "" });
  const [storedSettings, setStoredSettings] = useStoredState("edumanager.settings.v1", {
    firstName: "Robert", lastName: "Dupont", phone: "+33 6 12 34 56 78", email: "robert.dupont@edumanager.fr", role: "Directeur Académique",
    schoolName: "Mon établissement", schoolYear: "2026-2027", gradeScale: 20, twoFactor: true,
    classNames: "6ème, 5ème, 4ème, 3ème, 2nde, 1ère, Terminale", notificationsEmail: true, notificationsInApp: true,
  });
  const [settings, setSettings] = useState(storedSettings);
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("Mon profil");
  const [permissionRole, setPermissionRole] = useState("Enseignant");
  const [schoolYearsApi, setSchoolYearsApi] = useState([]);
  const [classesApi, setClassesApi] = useState([]);
  const [seriesApi, setSeriesApi] = useState([]);
  const [classDraft, setClassDraft] = useState({ libelle: "", niveau: "" });
  const [seriesDraft, setSeriesDraft] = useState("");
  useEffect(() => {
    if (dataMode !== "api") return;
    let active = true;
    setApiSettingsLoading(true); setApiSettingsError("");
    api.get("/parametres").then((response) => {
      const payload = response.data?.data;
      if (response.data?.success !== true || !payload) throw new Error("Réponse invalide des paramètres.");
      if (!active) return;
      const profile = payload.profil || {}; const school = payload.etablissement || {};
      const preferences = payload.preferences || {};
      setSettings((previous) => ({ ...previous, firstName: profile.prenom || "", lastName: profile.nom || "", email: profile.email || "", phone: profile.telephone || "", schoolName: school.nom_etablissement || "", schoolEmail: school.email_contact || "", schoolPhone: school.telephone || "", schoolAddress: school.adresse || "", id_school_year: school.id_annee_scolaire || "", notificationsEmail: Boolean(Number(preferences.notifications_email)), notificationsInApp: Boolean(Number(preferences.notifications_app)), notificationsWhatsapp: Boolean(Number(preferences.whatsapp_opt_in)), gradeScale: Number(school.bareme || 20), gradePrecision: String(school.precision_note || 0.5), periodType: school.type_periode === "semestre" ? "Semestres" : "Trimestres" }));
    }).catch((err) => { if (active) setApiSettingsError(err.message || "Chargement des paramètres impossible."); }).finally(() => { if (active) setApiSettingsLoading(false); });
    return () => { active = false; };
  }, [dataMode]);
  const loadAcademicReferences = async () => {
    const [years, classes, series] = await Promise.all([api.get("/annees-scolaires"), api.get("/classes"), api.get("/series")]);
    if (years.data?.success !== true || classes.data?.success !== true || series.data?.success !== true) throw new Error("Impossible de charger les années, classes et séries.");
    setSchoolYearsApi(years.data.data || []); setClassesApi(classes.data.data || []); setSeriesApi(series.data.data || []);
    setSettings((previous) => { const selected = years.data.data.find((item) => String(item.id) === String(previous.id_school_year)); return selected ? { ...previous, schoolYear: selected.libelle, yearStart: selected.date_debut, yearEnd: selected.date_fin } : previous; });
  };
  useEffect(() => { if (dataMode === "api") loadAcademicReferences().catch((err) => setApiSettingsError(err.message)); }, [dataMode]);
  const createClassApi = async () => { setApiSettingsError(""); try { const r=await api.post("/classes",classDraft); if(r.data?.success!==true)throw new Error(r.data?.message||"Création de classe impossible."); setClassDraft({libelle:"",niveau:""}); await loadAcademicReferences(); } catch(err){setApiSettingsError(err.message||"Création de classe impossible.");} };
  const createSeriesApi = async () => { setApiSettingsError(""); try { const r=await api.post("/series",{libelle:seriesDraft}); if(r.data?.success!==true)throw new Error(r.data?.message||"Création de série impossible."); setSeriesDraft(""); await loadAcademicReferences(); } catch(err){setApiSettingsError(err.message||"Création de série impossible.");} };
  const sections = [
    ["Mon profil", UserRound], ["Établissement", Building2], ["Année scolaire", CalendarDays],
    ["Classes et séries", Layers], ["Système de notation", Layers], ["Utilisateurs et rôles", UsersRound],
    ["Notifications", BellRing], ["Données et intégration", Database], ["Sécurité", LockKeyhole],
  ];
  const update = (key, value) => { setSettings({ ...settings, [key]: value }); setSaved(false); };
  const textField = (label, key, props = {}) => <label key={key}>{label}<input value={settings[key] ?? ""} onChange={(event) => update(key, event.target.value)} {...props} /></label>;
  const renderSection = () => {
    if (activeSection === "Mon profil") return <>
      <div className="settings-photo-row"><div><h2>Photo de profil</h2>{settings.photoData ? <img className="settings-avatar" src={settings.photoData} alt="Photo de profil choisie" /> : <div className="settings-avatar" aria-label="Photo de Robert Dupont">RD</div>}</div><div className="settings-photo-actions"><label className="academic-secondary settings-upload"><Camera size={16} /> Changer la photo<input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 1024 * 1024) { event.target.value = ""; return; } const reader = new FileReader(); reader.onload = () => update("photoData", reader.result); reader.readAsDataURL(file); }} /></label><button type="button" className="settings-delete" onClick={() => update("photoData", "")}><Trash2 size={16} /> Supprimer</button></div></div>
      <h2>Informations personnelles</h2><div className="settings-fields three">{textField("Prénom", "firstName", { required: true })}{textField("Nom", "lastName", { required: true })}{textField("Téléphone", "phone", { type: "tel" })}{textField("Adresse e-mail", "email", { type: "email", required: true })}<label>Rôle<input value={settings.role} readOnly aria-readonly="true" /></label></div>
      <h2>Sécurité &amp; mot de passe</h2><div className="settings-fields three"><label>Mot de passe actuel<input type="password" autoComplete="current-password" value={passwordFields.current} onChange={e=>setPasswordFields({...passwordFields,current:e.target.value})} /></label><label>Nouveau mot de passe<input type="password" autoComplete="new-password" value={passwordFields.next} onChange={e=>setPasswordFields({...passwordFields,next:e.target.value})} /></label><label>Confirmer le nouveau mot de passe<input type="password" autoComplete="new-password" value={passwordFields.confirm} onChange={e=>setPasswordFields({...passwordFields,confirm:e.target.value})} /></label></div>
      <label className="settings-toggle"><input type="checkbox" checked={settings.twoFactor} disabled={dataMode === "api"} onChange={(event) => update("twoFactor", event.target.checked)} /> Double authentification (2FA)</label>{dataMode === "api" && <p className="academic-muted">Cette option reste indisponible : le backend ne propose pas encore de route 2FA.</p>}
    </>;
    if (activeSection === "Établissement") return <><h2>Informations de l’établissement</h2><div className="settings-school-logo"><div><h3>Logo de l’établissement</h3><img src={settings.schoolLogoData || "/logo.png"} alt="Aperçu du logo de l’établissement" /></div><label className="academic-secondary settings-upload">Choisir un logo<input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 1024 * 1024) { event.target.value = ""; return; } const reader = new FileReader(); reader.onload = () => update("schoolLogoData", reader.result); reader.readAsDataURL(file); }} /></label><button className="academic-link-button" type="button" onClick={() => update("schoolLogoData", "")}>Restaurer le logo EduManager</button></div><div className="settings-fields">{textField("Nom de l’établissement", "schoolName", { required: true })}{textField("Adresse e-mail de contact", "schoolEmail", { type: "email" })}{textField("Téléphone", "schoolPhone", { type: "tel" })}{textField("Adresse", "schoolAddress")}</div></>;
    if (activeSection === "Année scolaire") return <><h2>Année scolaire</h2><p className="academic-muted">Sélectionne une année à modifier ou saisis-en une nouvelle, puis précise les dates requises par l’API.</p><label>Année existante<select value={settings.id_school_year || ""} onChange={(event) => { const item=schoolYearsApi.find((x)=>String(x.id)===event.target.value); setSettings({...settings,id_school_year:event.target.value,schoolYear:item?.libelle||"",yearStart:item?.date_debut||"",yearEnd:item?.date_fin||""}); }}><option value="">Nouvelle année</option>{schoolYearsApi.map((item)=><option key={item.id} value={item.id}>{item.libelle}</option>)}</select></label><div className="settings-fields">{textField("Libellé", "schoolYear", { placeholder: "2026-2027", required: true })}<label>Début de l’année<input type="date" value={settings.yearStart ?? ""} onChange={(event) => update("yearStart", event.target.value)} required /></label><label>Fin de l’année<input type="date" value={settings.yearEnd ?? ""} min={settings.yearStart || undefined} onChange={(event) => update("yearEnd", event.target.value)} required /></label><label>Organisation scolaire<select value={settings.periodType ?? "Trimestres"} onChange={(event) => update("periodType", event.target.value)}><option>Trimestres</option><option>Semestres</option></select></label></div></>;
    if (activeSection === "Classes et séries") return <><h2>Classes et séries</h2><p className="academic-muted">Les créations sont envoyées aux routes API dédiées.</p><h3>Classes enregistrées</h3><ul>{classesApi.map((item)=><li key={item.id}>{item.libelle} — niveau {item.niveau}</li>)}</ul><div className="settings-fields"><label>Nom de la classe<input value={classDraft.libelle} onChange={e=>setClassDraft({...classDraft,libelle:e.target.value})} /></label><label>Niveau<input value={classDraft.niveau} onChange={e=>setClassDraft({...classDraft,niveau:e.target.value})} /></label><button type="button" className="academic-secondary" disabled={!classDraft.libelle.trim()||!classDraft.niveau.trim()} onClick={createClassApi}>Ajouter la classe</button></div><h3>Séries enregistrées</h3><ul>{seriesApi.map((item)=><li key={item.id}>{item.libelle}</li>)}</ul><div className="settings-fields"><label>Nouvelle série<input value={seriesDraft} onChange={e=>setSeriesDraft(e.target.value)} /></label><button type="button" className="academic-secondary" disabled={!seriesDraft.trim()} onClick={createSeriesApi}>Ajouter la série</button></div></>;
    if (activeSection === "Système de notation") return <><h2>Système de notation</h2><div className="settings-fields"><label>Barème maximal<input type="number" min="1" max="100" value={settings.gradeScale} onChange={(event) => update("gradeScale", Number(event.target.value))} required /></label><label>Précision des notes<select value={settings.gradePrecision ?? "0.5"} onChange={(event) => update("gradePrecision", event.target.value)}><option value="1">Nombre entier</option><option value="0.5">Demi-point</option><option value="0.25">Quart de point</option><option value="0.1">Dixième</option></select></label></div></>;
    if (activeSection === "Utilisateurs et rôles") {
      const permissions = { ...initialRolePermissions, ...(settings.rolePermissions || {}) };
      const selectedPermissions = { ...initialRolePermissions[permissionRole], ...(permissions[permissionRole] || {}) };
      return <><h2>Utilisateurs et rôles</h2><p className="academic-muted">Les permissions ne sont pas encore enregistrées par le backend. Ces contrôles sont désactivés en mode API pour éviter de présenter des changements locaux comme sauvegardés.</p><Link to="/utilisateurs" className="academic-secondary settings-reset-link">Accéder à la gestion des utilisateurs</Link><label>Profil<select disabled={dataMode === "api"} value={permissionRole} onChange={(event) => setPermissionRole(event.target.value)}>{Object.keys(initialRolePermissions).map((role) => <option key={role}>{role}</option>)}</select></label><div className="settings-permission-list" role="group" aria-label={`Rubriques accessibles au profil ${permissionRole}`}>{permissionModules.map(([key, label]) => <label className="settings-permission-row" key={key}><span>{label}</span><input type="checkbox" disabled={dataMode === "api"} checked={Boolean(selectedPermissions[key])} onChange={(event) => update("rolePermissions", { ...permissions, [permissionRole]: { ...selectedPermissions, [key]: event.target.checked } })} /><small>{selectedPermissions[key] ? "Autorisé" : "Masqué"}</small></label>)}</div></>;
    }
    if (activeSection === "Données et intégration") return <><h2>Mode de données</h2><p className="academic-muted">Le mode fictif utilise les données locales. Le mode API lit et enregistre les données des écrans déjà reliés au backend.</p><label>Source des données<select value={dataMode} onChange={(event) => setDataMode(event.target.value)}><option value="mock">Mode fictif — données locales</option><option value="api">Mode API — backend</option></select></label><div className="settings-data-mode-note"><strong>{dataMode === "mock" ? "Mode fictif actif" : "Mode API sélectionné"}</strong><span>{dataMode === "mock" ? "Les écrans de démonstration continuent à utiliser les données de cet appareil." : "Adresse configurée : " + apiBaseURL + ". Matières, coefficients, affectations, évaluations, périodes, utilisateurs, notes, validations, notifications et préférences de notification utilisent les routes API disponibles. Les permissions par rôle et la double authentification attendent des routes backend."}</span></div><p className="academic-muted">Les erreurs API affichent le message renvoyé par le serveur.</p></>;
    if (activeSection === "Notifications") return <><h2>Préférences de notification</h2><label className="settings-toggle"><input type="checkbox" checked={settings.notificationsEmail} onChange={(event) => update("notificationsEmail", event.target.checked)} /> Recevoir les notifications par e-mail</label><label className="settings-toggle"><input type="checkbox" checked={settings.notificationsInApp} onChange={(event) => update("notificationsInApp", event.target.checked)} /> Recevoir les notifications dans l’application</label><label className="settings-toggle"><input type="checkbox" checked={settings.notificationsWhatsapp || false} onChange={(event) => update("notificationsWhatsapp", event.target.checked)} /> J’accepte de recevoir des notifications par WhatsApp sur mon numéro de compte</label></>;
    return <><h2>Sécurité</h2><p className="academic-muted">Protégez l’accès à votre espace.</p><label className="settings-toggle"><input type="checkbox" checked={settings.twoFactor} disabled={dataMode === "api"} onChange={(event) => update("twoFactor", event.target.checked)} /> Activer la double authentification (2FA)</label>{dataMode === "api" && <p className="academic-muted">La double authentification n’est pas enregistrée : le backend ne propose pas encore cette fonction.</p>}<Link to="/mot-de-passe-oublie" className="academic-secondary settings-reset-link">Réinitialiser mon mot de passe</Link></>;
  };
  return (
    <div className="academic-page settings-page"><PageHeader title="Paramètres" description="Configurez et personnalisez votre espace EduManager." />
      {dataMode === "api" && <p className="academic-notice">Le profil, l’établissement, les préférences, le barème, les années, classes et séries utilisent les routes API. La 2FA et les permissions restent à implémenter côté backend.</p>}
      {apiSettingsLoading && <p role="status">Chargement des paramètres depuis le backend…</p>}{apiSettingsError && <p className="users-form-error" role="alert">{apiSettingsError}</p>}
      <form className="settings-layout" onSubmit={async (event) => { event.preventDefault(); setApiSettingsError(""); if (dataMode !== "api") { setStoredSettings(settings); setSaved(true); return; } try { if (activeSection === "Mon profil") { const response=await api.put("/parametres",{section:"profil",nom:settings.lastName,prenom:settings.firstName,email:settings.email,telephone:settings.phone}); if(response.data?.success!==true) throw new Error(response.data?.message||"Enregistrement du profil impossible."); if(passwordFields.next){if(passwordFields.next!==passwordFields.confirm)throw new Error("La confirmation du mot de passe ne correspond pas."); const pass=await api.post("/parametres/mot-de-passe",{mot_de_passe_actuel:passwordFields.current,nouveau_mot_de_passe:passwordFields.next,confirmation:passwordFields.confirm}); if(pass.data?.success!==true)throw new Error(pass.data?.message||"Modification du mot de passe impossible."); setPasswordFields({current:"",next:"",confirm:""});} } else if(activeSection === "Établissement") { const response=await api.put("/parametres",{section:"etablissement",nom_etablissement:settings.schoolName,email_contact:settings.schoolEmail,telephone:settings.schoolPhone,adresse:settings.schoolAddress}); if(response.data?.success!==true)throw new Error(response.data?.message||"Enregistrement de l’établissement impossible."); } else if(activeSection === "Année scolaire") { if(!settings.yearStart||!settings.yearEnd)throw new Error("Renseigne les dates de début et de fin."); const body={libelle:settings.schoolYear,date_debut:settings.yearStart,date_fin:settings.yearEnd}; const response=settings.id_school_year?await api.put(`/annees-scolaires/${settings.id_school_year}`,{...body,id:Number(settings.id_school_year)}):await api.post("/annees-scolaires",body); if(response.data?.success!==true)throw new Error(response.data?.message||"Enregistrement année scolaire impossible."); const id=settings.id_school_year||response.data?.data?.id||""; setSettings((previous)=>({...previous,id_school_year:id})); await loadAcademicReferences(); } else if(activeSection === "Notifications") { const response=await api.put("/parametres",{section:"preferences",notifications_email:settings.notificationsEmail,notifications_app:settings.notificationsInApp,whatsapp_opt_in:settings.notificationsWhatsapp||false}); if(response.data?.success!==true)throw new Error(response.data?.message||"Enregistrement des préférences impossible."); } else if(activeSection === "Système de notation") { const response=await api.put("/parametres",{section:"academique",bareme:settings.gradeScale,precision_note:settings.gradePrecision,id_annee_scolaire:settings.id_school_year||null,type_periode:settings.periodType === "Semestres" ? "semestre" : "trimestre"}); if(response.data?.success!==true)throw new Error(response.data?.message||"Enregistrement du barème impossible."); } else throw new Error("Utilise les boutons de cette rubrique pour enregistrer les classes et les séries."); setSaved(true); } catch(err){setApiSettingsError(err.message||"Enregistrement impossible.");} }}>
        <nav className="academic-card settings-nav" aria-label="Rubriques des paramètres">{sections.map(([label, Icon]) => <button key={label} type="button" className={activeSection === label ? "active" : ""} onClick={() => { setActiveSection(label); setSaved(false); }}><Icon size={18} />{label}</button>)}</nav>
        <section className="academic-card settings-content">{renderSection()}<footer className="settings-footer"><button type="button" className="academic-secondary" onClick={() => { setSettings(storedSettings); setSaved(false); }}>Annuler</button><button className="academic-primary" type="submit" disabled={apiSettingsLoading || (dataMode === "api" && ["Classes et séries", "Utilisateurs et rôles", "Sécurité"].includes(activeSection))}><Save size={16} /> Enregistrer les modifications</button></footer>{saved && <p className="academic-success" role="status"><Check size={16} /> {dataMode === "api" ? "Modifications enregistrées par le backend." : "Modifications enregistrées sur cet appareil."}</p>}</section>
      </form>
    </div>
  );
}

export { EvaluationsPage, GradesPage, PeriodsPage, ValidationPage, StatisticsPage, DeliberationsPage, BulletinsPage, NotificationsPage, SettingsPage };












