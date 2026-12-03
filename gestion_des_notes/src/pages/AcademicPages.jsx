import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, Plus, Printer, Save, Search, Download, UserRound, Building2, CalendarDays, Layers, UsersRound, BellRing, Camera, Trash2, LockKeyhole, Database } from "lucide-react";
import "../styles/academic-pages.css";
import "../styles/settings.css";
import { apiBaseURL } from "../services/api.js";
import { setDataMode, useDataMode } from "../services/dataMode.js";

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
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Les pages restent utilisables si le stockage local est indisponible.
    }
  }, [key, value]);

  return [value, setValue];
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
  const [evaluations, setEvaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [form, setForm] = useState({ name: "", subject: "Mathématiques", className: "1ère A", series: "A", teacher: "", period: "1er trimestre", date: "", schoolYear: "2026-2027", maxGrade: 20, type: "Devoir" });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const onChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const onSubmit = (event) => {
    event.preventDefault();
    const normalized = { ...form, maxGrade: Number(form.maxGrade) };
    setEvaluations((items) => editingId ? items.map((item) => item.id === editingId ? { ...item, ...normalized } : item) : [{ ...normalized, id: "EV-" + Date.now(), status: "Programmée" }, ...items]);
    setForm({ ...form, name: "", date: "", teacher: "" });
    setFormOpen(false);
    setEditingId(null);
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
  const classes = [...new Set(evaluations.map((item) => item.className))];
  const subjects = [...new Set(evaluations.map((item) => item.subject))];
  const periods = [...new Set(evaluations.map((item) => item.period))];
  return (
    <div className="academic-page"><PageHeader title="Gestion des évaluations" description="Planifiez et suivez les devoirs, interrogations et compositions." action={<button className="academic-primary" onClick={() => { if (!formOpen) { setEditingId(null); setForm({ name: "", subject: "Mathématiques", className: "1ère A", series: "A", teacher: "", period: "1er trimestre", date: "", schoolYear: yearFilter || "2026-2027", maxGrade: 20, type: "Devoir" }); } setFormOpen((value) => !value); }}><Plus size={16} /> Créer une évaluation</button>} />
      <div className="academic-metrics evaluation-metrics"><Metric label="Évaluations programmées" value={scheduled} hint="À venir" /><Metric label="Évaluations en cours" value={ongoing} hint="Saisies ouvertes" /><Metric label="Évaluations terminées" value={completed} hint="Historique des évaluations" /></div>
      {formOpen && <form className="academic-card academic-form-grid" onSubmit={onSubmit}>
        <h2 className="evaluation-form-title">{editingId ? "Modifier l’évaluation" : "Créer une évaluation"}</h2>
        <label>Intitulé de l’évaluation<input name="name" value={form.name} onChange={onChange} placeholder="Ex. Devoir surveillé n°2" required /></label>
        <label>Matière<select name="subject" value={form.subject} onChange={onChange}>{["Mathématiques", "Français", "Physique-Chimie", "SVT", "Anglais", "Histoire-Géo"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Classe<select name="className" value={form.className} onChange={onChange}><option>1ère A</option><option>3ème A</option><option>4ème B</option><option>Terminale L</option></select></label>
        <label>Série<select name="series" value={form.series} onChange={onChange}><option>A</option><option>B</option><option>C</option><option>D</option><option>L</option></select></label>
        <label>Enseignant responsable<input name="teacher" value={form.teacher} onChange={onChange} required placeholder="Nom de l’enseignant" /></label>
        <label>Type<select name="type" value={form.type} onChange={onChange}><option>Devoir</option><option>Interrogation</option><option>Composition</option></select></label>
        <label>Période<select name="period" value={form.period} onChange={onChange}><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option><option>1er semestre</option><option>2e semestre</option></select></label>
        <label>Date<input type="date" name="date" value={form.date} onChange={onChange} required /></label>
        <label>Année scolaire<select name="schoolYear" value={form.schoolYear} onChange={onChange}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label>
        <label>Barème<input type="number" name="maxGrade" min="1" step="0.5" value={form.maxGrade} onChange={onChange} required /></label>
        <button className="academic-primary" type="submit"><Plus size={16} /> {editingId ? "Enregistrer les modifications" : "Enregistrer"}</button>
      </form>}
      <section className="academic-card evaluations-list-card">
        <div className="evaluation-filters">
          <label className="evaluation-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher une évaluation…" /></label>
          <label><span className="sr-only">Classe</span><select aria-label="Filtrer par classe" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">Toutes les classes</option>{classes.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Matière</span><select aria-label="Filtrer par matière" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">Toutes les matières</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Période</span><select aria-label="Filtrer par période" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes les périodes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="sr-only">Année scolaire</span><select aria-label="Filtrer par année scolaire" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="">Toutes les années</option><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label>
        </div>
        <Table columns={["Intitulé de l’évaluation", "Matière", "Classe", "Série", "Type", "Date", "Période", "Enseignant", "Barème", "Statut", "Actions"]}>
          {visible.map((item) => {
            const status = statusFor(item);
            const statusTone = status === "Terminée" ? "complete" : status === "En cours" ? "pending" : "info";
            return <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.subject}</td><td>{item.className}</td><td>{item.series || "—"}</td><td>{item.type || "Devoir"}</td><td>{item.date ? new Date(item.date + "T00:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td><td>{item.period}</td><td>{item.teacher || "—"}</td><td>/{item.maxGrade}</td><td><span className={"status-pill " + statusTone}>{status}</span></td><td><button className="academic-link-button" onClick={() => editEvaluation(item)}>Modifier</button><button className="academic-link-button" aria-label={"Supprimer " + item.name} onClick={() => { if (window.confirm(`Supprimer l’évaluation « ${item.name} » ?`)) setEvaluations((list) => list.filter((entry) => entry.id !== item.id)); }}>Supprimer</button></td></tr>;
          })}
        </Table>
      </section>
    </div>
  );
}
function GradesPage() {
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades, setGrades] = useStoredState("edumanager.grades.v1", initialGrades);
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
  const classStudents = students.filter((student) => student.className === evaluation?.className);
  const currentGrades = grades[evaluation?.id] || {};
  const enteredCount = classStudents.filter((student) => currentGrades[student.id] !== undefined && currentGrades[student.id] !== "").length;
  const progress = classStudents.length ? Math.round(enteredCount / classStudents.length * 100) : 0;
  const isValidated = validatedEvaluations.includes(evaluation?.id);
  const isSubmitted = submittedEvaluations.includes(evaluation?.id);
  const updateGrade = (studentId, value) => {
    if (isValidated) return;
    setSaved(false);
    setSubmitted(false);
    setSubmittedEvaluations((list) => list.filter((id) => id !== evaluation.id));
    setGrades((previous) => ({ ...previous, [evaluation.id]: { ...(previous[evaluation.id] || {}), [studentId]: value } }));
  };
  const updateObservation = (studentId, value) => setObservations((previous) => ({ ...previous, [evaluation.id]: { ...(previous[evaluation.id] || {}), [studentId]: value } }));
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
  const saveGrades = (event) => { event.preventDefault(); setSaved(true); };
  const submitGrades = () => { if (!classStudents.length || enteredCount !== classStudents.length || isValidated) return; setRejectedEvaluations((list) => list.filter((id) => id !== evaluation.id)); setRejectionReasons((list) => { const next = { ...list }; delete next[evaluation.id]; return next; }); setSubmittedEvaluations((list) => list.includes(evaluation.id) ? list : [...list, evaluation.id]); setSubmitted(true); };
  return (
    <div className="academic-page"><PageHeader title="Saisie des notes" description="Saisissez les résultats de la classe et transmettez-les pour validation." />
      <section className="academic-card grade-selectors">
        <label>Année académique<select value={schoolYear} onChange={(event) => { const value = event.target.value; setSchoolYear(value); const next = evaluations.find((item) => (item.schoolYear || "2026-2027") === value); setClassName(next?.className || ""); setSubject(next?.subject || ""); setEvaluationId(next?.id || ""); setPeriod(""); setSaved(false); }}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label>
        <label>Classe<select value={className} onChange={(event) => selectClass(event.target.value)}>{classes.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Série<input value={seriesForClass(className) || "—"} readOnly aria-readonly="true" /></label>
        <label>Matière<select value={subject} onChange={(event) => selectSubject(event.target.value)}>{[...new Set(periodEvaluations.map((item) => item.subject))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Période<select value={period} onChange={(event) => { setPeriod(event.target.value); setSaved(false); }}><option value="">Toutes les périodes</option>{[...new Set(classEvaluations.map((item) => item.period))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Évaluation<select value={evaluation?.id || ""} onChange={(event) => { setEvaluationId(event.target.value); setSaved(false); }}><option value="">Choisir une évaluation</option>{subjectEvaluations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      </section>
      {evaluation && <><section className="academic-card grade-progress-card"><div><strong>Détails de l’évaluation :</strong> Classe : {evaluation.className} | Effectif : {classStudents.length} élèves | {evaluation.subject} | {evaluation.period} | Coefficient : {evaluation.coefficient || 1}</div><div className="grade-progress"><span>Progression de la saisie : {enteredCount} / {classStudents.length} élèves ({progress}%)</span><div className="progress-track"><i style={{ width: progress + "%" }} /></div></div></section>
        <form className="academic-card grade-entry-card" onSubmit={saveGrades}><h2>Liste des élèves et saisie des notes</h2><Table columns={["Matricule", "Nom et prénom", "Note obtenue", "Note maximale", "Observation", "Statut"]}>
          {classStudents.map((student) => { const value = currentGrades[student.id]; const isEntered = value !== undefined && value !== ""; return <tr key={student.id}><td>{student.id}</td><td><strong>{student.name}</strong></td><td><input className="grade-input" aria-label={"Note de " + student.name} type="number" min="0" max={evaluation.maxGrade} step="0.5" value={value ?? ""} disabled={isValidated} onChange={(event) => updateGrade(student.id, event.target.value)} /></td><td>/{evaluation.maxGrade}</td><td><input className="observation-input" aria-label={"Observation pour " + student.name} value={observations[evaluation.id]?.[student.id] || ""} disabled={isValidated} onChange={(event) => updateObservation(student.id, event.target.value)} placeholder="Observation…" /></td><td><span className={"status-pill " + (isValidated ? "complete" : isSubmitted ? "complete" : isEntered ? "pending" : "pending")}>{isValidated ? "Validée" : isSubmitted ? "Soumise" : isEntered ? "Brouillon" : "En attente"}</span></td></tr>; })}
        </Table><div className="academic-card-footer"><span className="academic-muted">Les notes sont conservées dans ce navigateur. Une note validée est verrouillée.</span><div className="grade-actions"><button className="academic-secondary" type="submit" disabled={isValidated}><Save size={16} /> Enregistrer les notes</button><button className="academic-primary" type="button" disabled={!classStudents.length || enteredCount !== classStudents.length || isValidated} onClick={submitGrades}><Check size={16} /> Soumettre à validation</button></div></div>{saved && <p className="academic-success"><Check size={16} /> Notes enregistrées.</p>}{submitted && <p className="academic-success"><Check size={16} /> Saisie soumise pour validation (démo locale).</p>}</form></>}
      {!evaluation && <section className="academic-card academic-empty">Aucune évaluation disponible pour cette sélection.</section>}
    </div>
  );
}
function PeriodsPage() {
  const [periods, setPeriods] = useStoredState("edumanager.periods.v1", initialPeriods);
  const [form, setForm] = useState({ name: "", start: "", end: "" });
  const [viewType, setViewType] = useState("Trimestres");
  const [schoolYear, setSchoolYear] = useState("2026-2027");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const addPeriod = (event) => {
    event.preventDefault();
    if (form.start >= form.end) { setFormError("La date de fin doit être postérieure à la date de début."); return; }
    setPeriods((list) => editingId ? list.map((period) => period.id === editingId ? { ...period, ...form, schoolYear } : period) : [...list, { ...form, schoolYear, id: "P-" + Date.now(), status: "À venir" }]);
    setForm({ name: "", start: "", end: "" });
    setShowForm(false);
    setEditingId(null);
    setFormError("");
  };
  const visiblePeriods = periods.filter((item) => (item.schoolYear || "2026-2027") === schoolYear && (viewType === "Semestres" ? item.name.toLowerCase().includes("semestre") : !item.name.toLowerCase().includes("semestre")));
  const setActive = (periodId) => setPeriods((list) => list.map((item) => ({ ...item, status: item.id === periodId ? "En cours" : item.status === "En cours" ? "À venir" : item.status })));
  const editPeriod = (period) => { setForm({ name: period.name, start: period.start, end: period.end }); setEditingId(period.id); setFormError(""); setShowForm(true); };
  const formatDate = (value) => value ? new Date(value + "T00:00:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  return (
    <div className="academic-page periods-page"><PageHeader title="Gestion des périodes" description="Organisez l’année scolaire en trimestres ou semestres." />
      <div className="periods-toolbar"><div className="period-tabs" role="tablist" aria-label="Type de période"><button className={viewType === "Trimestres" ? "active" : ""} onClick={() => setViewType("Trimestres")}>Trimestres</button><button className={viewType === "Semestres" ? "active" : ""} onClick={() => setViewType("Semestres")}>Semestres</button></div><div className="periods-toolbar-actions"><label>Année scolaire<select value={schoolYear} onChange={(event) => setSchoolYear(event.target.value)}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label><button className="academic-primary" onClick={() => { setEditingId(null); setForm({ name: "", start: "", end: "" }); setFormError(""); setShowForm((value) => !value); }}><Plus size={16} /> Ajouter une période</button></div></div>
      {showForm && <form className="academic-card academic-form-grid" onSubmit={addPeriod}><label>Nom de la période<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex. 1er trimestre" required /></label><label>Date de début<input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /></label><label>Date de fin<input type="date" min={form.start || undefined} value={form.end} onChange={(e) => { setForm({ ...form, end: e.target.value }); setFormError(""); }} required /></label><button className="academic-primary" type="submit"><Plus size={16} /> {editingId ? "Enregistrer les modifications" : "Enregistrer"}</button>{formError && <p className="users-form-error" role="alert">{formError}</p>}</form>}
      <section className="period-timeline" aria-label="Calendrier des périodes">{visiblePeriods.map((period) => {
        const isActive = period.status === "En cours";
        const statusClass = isActive ? "complete" : period.status === "Terminée" ? "closed" : "upcoming";
        const duration = Math.max(1, Math.ceil((new Date(period.end) - new Date(period.start)) / (1000 * 60 * 60 * 24 * 7)));
        return <article className={"period-timeline-card " + (isActive ? "is-active" : "")} key={period.id}><span className={"period-node " + statusClass} /><div className="period-card-content"><div className="period-card-copy"><h2>{period.name}</h2><p>{viewType.slice(0, -1)} · {period.schoolYear || "2026-2027"}</p><strong>{formatDate(period.start)} – {formatDate(period.end)}</strong><small>Durée : {duration} semaines</small></div><div className="period-card-status"><span className={"status-pill " + (isActive ? "complete" : "pending")}>{period.status}</span>{!isActive && period.status !== "Terminée" && <button className="academic-secondary" type="button" onClick={() => setActive(period.id)}>Définir comme période active</button>}{period.status !== "Terminée" && <button className="academic-link-button" type="button" onClick={() => editPeriod(period)}>Modifier</button>}</div></div></article>;
      })}{visiblePeriods.length === 0 && <div className="academic-card academic-empty">Aucune période de ce type. Ajoutez-en une pour commencer.</div>}</section>
    </div>
  );
}
function ValidationPage() {
  const [allEvaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [submittedIds] = useStoredState("edumanager.submitted.v1", initialEvaluations.map((item) => item.id));
  const evaluations = allEvaluations.filter((item) => submittedIds.includes(item.id));
  const [validated, setValidated] = useStoredState("edumanager.validated.v1", []);
  const [rejected, setRejected] = useStoredState("edumanager.rejected.v1", []);
  const [rejectionReasons, setRejectionReasons] = useStoredState("edumanager.rejectionReasons.v1", {});
  const [selectedId, setSelectedId] = useState(evaluations[0]?.id || "");
  const [classFilter, setClassFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const statusFor = (item) => validated.includes(item.id) ? "Validée" : rejected.includes(item.id) ? "Refusée" : "En attente de validation";
  const enteredCount = (item) => Object.values(grades[item.id] || {}).filter((value) => value !== "").length;
  const pendingCount = evaluations.filter((item) => statusFor(item) === "En attente de validation").length;
  const validatedCount = evaluations.filter((item) => statusFor(item) === "Validée").length;
  const rejectedCount = evaluations.filter((item) => statusFor(item) === "Refusée").length;
  const visible = evaluations.filter((item) => (!classFilter || item.className === classFilter) && (!subjectFilter || item.subject === subjectFilter) && (!periodFilter || item.period === periodFilter));
  const selected = visible.find((item) => item.id === selectedId) || visible[0];
  const values = selected ? Object.entries(grades[selected.id] || {}).filter((entry) => entry[1] !== "").map((entry) => ({ student: students.find((item) => item.id === entry[0]), value: Number(entry[1]) })).filter((entry) => entry.student) : [];
  const numbers = values.map((item) => item.value);
  const mean = numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : 0;
  const validateSelected = () => { if (!selected || !enteredCount(selected)) return; setRejected((list) => list.filter((id) => id !== selected.id)); setRejectionReasons((list) => { const next = { ...list }; delete next[selected.id]; return next; }); setValidated((list) => list.includes(selected.id) ? list : [...list, selected.id]); };
  const rejectSelected = () => { if (!selected || !rejectReason.trim()) return; setValidated((list) => list.filter((id) => id !== selected.id)); setRejected((list) => list.includes(selected.id) ? list : [...list, selected.id]); setRejectionReasons((list) => ({ ...list, [selected.id]: rejectReason.trim() })); setRejectReason(""); };
  return (
    <div className="academic-page"><PageHeader title="Validation des notes" description="Vérifiez et approuvez les notes transmises par les enseignants." />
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
function subjectCoefficient(evaluation) {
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

function studentAverage(studentId, grades, evaluations) {
  let total = 0; let weight = 0;
  evaluations.forEach((evaluation) => {
    const value = Number(grades[evaluation.id]?.[studentId]);
    if (Number.isFinite(value) && grades[evaluation.id]?.[studentId] !== "") {
      const coefficient = subjectCoefficient(evaluation);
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
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [classFilter, setClassFilter] = useState("");
  const [seriesFilter, setSeriesFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const classes = [...new Set(students.map((item) => item.className))];
  const yearEvaluations = evaluations.filter((item) => (item.schoolYear || "2026-2027") === yearFilter);
  const subjects = [...new Set(yearEvaluations.map((item) => item.subject))];
  const periods = [...new Set(yearEvaluations.map((item) => item.period))];
  const filteredEvaluations = yearEvaluations.filter((item) =>
    (!classFilter || item.className === classFilter) &&
    (!subjectFilter || item.subject === subjectFilter) &&
    (!periodFilter || item.period === periodFilter)
  );
  const reportStudents = students.filter((item) => (!classFilter || item.className === classFilter) && (!seriesFilter || seriesForClass(item.className) === seriesFilter));
  const results = reportStudents.map((student) => ({ ...student, average: studentAverage(student.id, grades, filteredEvaluations) })).filter((student) => student.average !== null);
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

  return (
    <div className="academic-page statistics-page"><PageHeader title="Statistiques" description="Suivez les résultats, les moyennes et la progression des élèves." />
      <div className="statistics-filters"><label>Année scolaire<select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label><label>Classe<select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">Toutes</option>{classes.map((item) => <option key={item}>{item}</option>)}</select></label><label>Série<select value={seriesFilter} onChange={(event) => setSeriesFilter(event.target.value)}><option value="">Toutes</option>{[...new Set(students.map((item) => seriesForClass(item.className)).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Matière<select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">Toutes</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label><label>Période<select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><button className="academic-primary statistics-export" onClick={exportStatistics}><Download size={16} /> Exporter les statistiques</button></div>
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
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [className, setClassName] = useState("Toutes les classes");
  const [period, setPeriod] = useState("Toutes les périodes");
  const periods = [...new Set(evaluations.map((item) => item.period))];
  const filteredEvaluations = evaluations.filter((item) => period === "Toutes les périodes" || item.period === period);
  const results = students.filter((student) => className === "Toutes les classes" || student.className === className)
    .map((student) => ({ ...student, average: studentAverage(student.id, grades, filteredEvaluations) }));
  const evaluated = results.filter((student) => student.average !== null);
  const average = evaluated.length ? evaluated.reduce((sum, student) => sum + student.average, 0) / evaluated.length : 0;
  const admitted = evaluated.filter((student) => student.average >= 10).length;
  return (
    <div className="academic-page"><PageHeader title="Délibérations" description="Examinez les résultats avant la validation du conseil de classe." />
      <div className="academic-notice">Les propositions affichées sont provisoires. La décision officielle doit être confirmée par le conseil de classe.</div>
      <section className="academic-card deliberation-filters">
        <label>Année scolaire<select defaultValue="2026-2027"><option>2026-2027</option></select></label>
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
  const [evaluations] = useStoredState("edumanager.evaluations.v1", initialEvaluations);
  const [grades] = useStoredState("edumanager.grades.v1", initialGrades);
  const [studentId, setStudentId] = useState(students[0].id);
  const [classFilter, setClassFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("1er trimestre");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const [statusFilter, setStatusFilter] = useState("");
  const student = students.find((item) => item.id === studentId);
  const yearEvaluations = evaluations.filter((item) => (item.schoolYear || "2026-2027") === yearFilter);
  const periods = [...new Set(yearEvaluations.map((item) => item.period))];
  const classStudents = students.filter((item) => !classFilter || item.className === classFilter);
  const selectedEvaluations = yearEvaluations.filter((ev) => !periodFilter || ev.period === periodFilter);
  const studentStats = classStudents.map((item) => ({ ...item, average: studentAverage(item.id, grades, selectedEvaluations) }));
  const visibleStudentStats = studentStats.filter((item) => !statusFilter || (statusFilter === "Généré" ? item.average !== null : item.average === null));
  const rows = yearEvaluations.filter((item) => item.className === student?.className && (!periodFilter || item.period === periodFilter)).map((item) => ({ evaluation: item, grade: grades[item.id]?.[studentId] }));
  const present = rows.filter((row) => row.grade !== undefined && row.grade !== "");
  const average = studentAverage(studentId, grades, selectedEvaluations);
  const sorted = [...studentStats].filter((item) => item.average !== null).sort((a, b) => b.average - a.average);
  const rank = sorted.findIndex((item) => item.id === studentId) + 1;
  const classAverage = sorted.length ? sorted.reduce((sum, item) => sum + item.average, 0) / sorted.length : null;
  return (
    <div className="academic-page"><PageHeader title="Bulletins scolaires" description="Consultez et imprimez les aperçus provisoires." action={<button className="academic-secondary" onClick={() => window.print()}><Printer size={16} /> Télécharger / imprimer en PDF</button>} />
      <section className="academic-card bulletin-filters"><label>Année scolaire<select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option>2026-2027</option><option>2025-2026</option><option>2024-2025</option></select></label><label>Classe<select value={classFilter} onChange={(event) => { const value = event.target.value; setClassFilter(value); const next = students.find((item) => !value || item.className === value); if (next) setStudentId(next.id); }}><option value="">Toutes les classes</option>{[...new Set(students.map((item) => item.className))].map((item) => <option key={item}>{item}</option>)}</select></label><label>Période<select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}><option value="">Toutes les périodes</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Statut<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Tous</option><option>Généré</option><option>En attente</option></select></label></section>
      <div className="bulletin-workspace">
        <section className="academic-card bulletin-list"><h2>Liste des bulletins</h2><Table columns={["Matricule", "Nom et prénom", "Classe", "Moyenne", "Rang", "Statut", ""]}>
          {visibleStudentStats.map((item) => { const itemRank = sorted.findIndex((entry) => entry.id === item.id) + 1; const isSelected = item.id === studentId; return <tr className={isSelected ? "selected-row" : ""} key={item.id} onClick={() => setStudentId(item.id)}><td>{item.id}</td><td><strong>{item.name}</strong></td><td>{item.className}</td><td>{item.average === null ? "—" : item.average.toFixed(2)}</td><td>{itemRank ? itemRank + "e / " + sorted.length : "—"}</td><td><span className={"status-pill " + (item.average === null ? "pending" : "complete")}>{item.average === null ? "En attente" : "Généré"}</span></td><td><button className="academic-link-button" aria-label={"Voir le bulletin de " + item.name} onClick={() => setStudentId(item.id)}>Voir</button></td></tr>; })}
        </Table><div className="bulletin-list-footer">Affichage de {visibleStudentStats.length} bulletin(s)</div></section>
        <section className="academic-card bulletin-preview-panel"><h2>Aperçu du bulletin</h2><div className="bulletin-paper"><div className="bulletin-school-head"><img className="bulletin-logo" src="/logo.png" alt="Logo EduManager" /><div className="bulletin-school-name"><strong>ÉTABLISSEMENT SCOLAIRE</strong><small>Année scolaire 2026-2027</small></div></div><h3>BULLETIN DE NOTES{periodFilter ? " - " + periodFilter.toUpperCase() : ""}</h3><div className="bulletin-student-meta"><span><b>Nom :</b> {student?.name}</span><span><b>Matricule :</b> {student?.id}</span><span><b>Classe :</b> {student?.className}</span><span><b>Effectif :</b> {students.filter((item) => item.className === student?.className).length} élèves</span></div>
          <Table columns={["Matière", "Coeff.", "Note", "Appréciation"]}>{present.map(({ evaluation, grade }) => <tr key={evaluation.id}><td>{evaluation.subject}</td><td>{subjectCoefficient(evaluation)}</td><td>{Number(grade).toFixed(2)} / {evaluation.maxGrade}</td><td>{Number(grade) >= 14 ? "Très bon travail." : Number(grade) >= 10 ? "Ensemble convenable." : "À renforcer."}</td></tr>)}</Table>
          {!present.length && <p className="academic-empty">Aucune note saisie pour cet élève.</p>}<div className="bulletin-summary"><strong>Moyenne générale : {average === null ? "—" : average.toFixed(2) + " / 20"}</strong><strong>Rang : {rank ? rank + "e / " + sorted.length : "—"}</strong><span>Moyenne de classe : {classAverage === null ? "—" : classAverage.toFixed(2) + " / 20"}</span></div><div className="bulletin-signatures"><span>La Direction</span><span>Le Professeur principal</span></div></div></section>
      </div>
    </div>
  );
}
function NotificationsPage() {
  const [items, setItems] = useStoredState("edumanager.notifications.v1", [
    { id: 1, title: "Validation des notes - Mathématiques (3ème A)", body: "Les notes saisies par M. Martin attendent une validation.", date: "Aujourd’hui, 10h15", recipient: "M. Robert Dupont", channel: "Email", read: false, status: "Envoyée", path: "/validations" },
    { id: 2, title: "Publication des bulletins - 1er trimestre", body: "Les bulletins sont prêts pour la consultation.", date: "Hier, 14h30", recipient: "Parents (3ème A)", channel: "Email", read: true, status: "Envoyée", path: "/bulletins" },
    { id: 3, title: "Rappel : clôture de la saisie des notes", body: "La saisie du premier trimestre ferme prochainement.", date: "14 déc., 09h00", recipient: "Tous les enseignants", channel: "Email", read: true, status: "Envoyée", path: "/notes" },
    { id: 4, title: "Informations académiques - Conseil de classe", body: "Le conseil de classe se tiendra cette semaine.", date: "12 déc., 11h00", recipient: "Enseignants, parents", channel: "WhatsApp", read: true, status: "Envoyée", path: "/deliberations" },
  ]);
  const [activeTab, setActiveTab] = useState("Toutes");
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", recipient: "Tous les enseignants", channel: "Email" });
  const unread = items.filter((item) => !item.read).length;
  const statusFor = (item) => item.status || "Envoyée";
  const sent = items.filter((item) => statusFor(item) === "Envoyée").length;
  const pending = items.filter((item) => statusFor(item) === "En attente").length;
  const visible = items.filter((item) => activeTab === "Toutes" || (activeTab === "Non lues" && !item.read) || (activeTab === "Envoyées" && statusFor(item) === "Envoyée") || (activeTab === "En attente" && statusFor(item) === "En attente"));
  const addNotification = (event) => {
    event.preventDefault();
    setItems((list) => [{ ...draft, id: Date.now(), date: "À l’instant", read: false, status: "En attente", path: "/notifications" }, ...list]);
    setDraft({ title: "", body: "", recipient: "Tous les enseignants", channel: "Email" });
    setShowForm(false);
    setActiveTab("Toutes");
  };
  return (
    <div className="academic-page"><PageHeader title="Notifications" description="Consultez et gérez les communications de l’établissement." action={<div className="notification-header-actions">{unread > 0 && <button className="academic-secondary" onClick={() => setItems((list) => list.map((item) => ({ ...item, read: true })))}>Tout marquer comme lu</button>}<button className="academic-primary" onClick={() => setShowForm((value) => !value)}><Plus size={16} /> Nouvelle notification</button></div>} />
      <div className="academic-metrics notification-metrics"><Metric label="Total des notifications" value={items.length} hint="Toutes les communications" /><Metric label="Non lues" value={unread} hint="À consulter" /><Metric label="Envoyées" value={sent} hint="Communications délivrées" /><Metric label="En attente" value={pending} hint="À transmettre" /></div>
      {showForm && <form className="academic-card notification-compose" onSubmit={addNotification}><label>Titre<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label><label>Message<textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} required /></label><label>Destinataires<select value={draft.recipient} onChange={(event) => setDraft({ ...draft, recipient: event.target.value })}><option>Tous les enseignants</option><option>Tous les parents</option><option>Personnel administratif</option></select></label><label>Canal<select value={draft.channel} onChange={(event) => setDraft({ ...draft, channel: event.target.value })}><option>Email</option><option>WhatsApp</option></select></label><button className="academic-primary" type="submit"><Bell size={16} /> Créer la notification</button></form>}
      <div className="notification-tabs" role="tablist" aria-label="Filtrer les notifications">{["Toutes", "Non lues", "Envoyées", "En attente"].map((tab) => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}{tab === "Non lues" ? " (" + unread + ")" : ""}</button>)}</div>
      <section className="academic-card notification-table-card"><Table columns={["Notification", "Destinataire", "Date d’envoi", "Canal", "Statut", ""]}>
        {visible.map((item) => <tr key={item.id} className={!item.read ? "unread-row" : ""}><td><strong>{item.title}</strong><small className="academic-subtext">{item.body}</small></td><td>{item.recipient || "Tous les utilisateurs"}</td><td>{item.date}</td><td><span className={"channel-pill " + (item.channel === "WhatsApp" ? "whatsapp" : "")}><Bell size={14} />{item.channel || "Email"}</span></td><td><span className={"status-pill " + (statusFor(item) === "Envoyée" ? "complete" : "pending")}>{statusFor(item)}</span><small className="academic-subtext">{item.read ? "Lue" : "Non lue"}</small></td><td><Link className="academic-link-button" to={item.path || "/notifications"} onClick={() => setItems((list) => list.map((entry) => entry.id === item.id ? { ...entry, read: true } : entry))}>Ouvrir</Link></td></tr>)}
      </Table></section>
    </div>
  );
}
function SettingsPage() {
  const dataMode = useDataMode();
  const [storedSettings, setStoredSettings] = useStoredState("edumanager.settings.v1", {
    firstName: "Robert", lastName: "Dupont", phone: "+33 6 12 34 56 78", email: "robert.dupont@edumanager.fr", role: "Directeur Académique",
    schoolName: "Mon établissement", schoolYear: "2026-2027", gradeScale: 20, twoFactor: true,
    classNames: "6ème, 5ème, 4ème, 3ème, 2nde, 1ère, Terminale", notificationsEmail: true, notificationsInApp: true,
  });
  const [settings, setSettings] = useState(storedSettings);
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("Mon profil");
  const [permissionRole, setPermissionRole] = useState("Enseignant");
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
      <h2>Sécurité &amp; mot de passe</h2><div className="settings-fields three"><label>Mot de passe actuel<input type="password" autoComplete="current-password" placeholder="Saisir le mot de passe actuel" /></label><label>Nouveau mot de passe<input type="password" autoComplete="new-password" placeholder="Laisser vide si inchangé" /></label><label>Confirmer le nouveau mot de passe<input type="password" autoComplete="new-password" placeholder="Laisser vide si inchangé" /></label></div>
      <label className="settings-toggle"><input type="checkbox" checked={settings.twoFactor} onChange={(event) => update("twoFactor", event.target.checked)} /> Double authentification (2FA)</label>
    </>;
    if (activeSection === "Établissement") return <><h2>Informations de l’établissement</h2><div className="settings-school-logo"><div><h3>Logo de l’établissement</h3><img src={settings.schoolLogoData || "/logo.png"} alt="Aperçu du logo de l’établissement" /></div><label className="academic-secondary settings-upload">Choisir un logo<input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 1024 * 1024) { event.target.value = ""; return; } const reader = new FileReader(); reader.onload = () => update("schoolLogoData", reader.result); reader.readAsDataURL(file); }} /></label><button className="academic-link-button" type="button" onClick={() => update("schoolLogoData", "")}>Restaurer le logo EduManager</button></div><div className="settings-fields">{textField("Nom de l’établissement", "schoolName", { required: true })}{textField("Adresse e-mail de contact", "schoolEmail", { type: "email" })}{textField("Téléphone", "schoolPhone", { type: "tel" })}{textField("Adresse", "schoolAddress")}</div></>;
    if (activeSection === "Année scolaire") return <><h2>Année scolaire</h2><p className="academic-muted">Définissez l’année de référence utilisée dans les évaluations et les bulletins.</p><div className="settings-fields">{textField("Année scolaire en cours", "schoolYear", { placeholder: "2026-2027", required: true })}<label>Début de l’année<input type="date" value={settings.yearStart ?? ""} onChange={(event) => update("yearStart", event.target.value)} /></label><label>Fin de l’année<input type="date" value={settings.yearEnd ?? ""} min={settings.yearStart || undefined} onChange={(event) => update("yearEnd", event.target.value)} /></label><label>Organisation scolaire<select value={settings.periodType ?? "Trimestres"} onChange={(event) => update("periodType", event.target.value)}><option>Trimestres</option><option>Semestres</option></select></label></div></>;
    if (activeSection === "Classes et séries") return <><h2>Classes et séries</h2><p className="academic-muted">Une classe par ligne ou séparée par des virgules.</p><label>Classes disponibles<textarea rows="6" value={settings.classNames} onChange={(event) => update("classNames", event.target.value)} /></label></>;
    if (activeSection === "Système de notation") return <><h2>Système de notation</h2><div className="settings-fields"><label>Barème maximal<input type="number" min="1" max="100" value={settings.gradeScale} onChange={(event) => update("gradeScale", Number(event.target.value))} required /></label><label>Précision des notes<select value={settings.gradePrecision ?? "0.5"} onChange={(event) => update("gradePrecision", event.target.value)}><option value="1">Nombre entier</option><option value="0.5">Demi-point</option><option value="0.25">Quart de point</option><option value="0.1">Dixième</option></select></label></div></>;
    if (activeSection === "Utilisateurs et rôles") {
      const permissions = { ...initialRolePermissions, ...(settings.rolePermissions || {}) };
      const selectedPermissions = { ...initialRolePermissions[permissionRole], ...(permissions[permissionRole] || {}) };
      return <><h2>Utilisateurs et rôles</h2><p className="academic-muted">Réglez les rubriques visibles pour chaque profil dans cette démonstration. Le backend devra appliquer les permissions réelles.</p><Link to="/utilisateurs" className="academic-secondary settings-reset-link">Accéder à la gestion des utilisateurs</Link><label>Profil<select value={permissionRole} onChange={(event) => setPermissionRole(event.target.value)}>{Object.keys(initialRolePermissions).map((role) => <option key={role}>{role}</option>)}</select></label><div className="settings-permission-list" role="group" aria-label={`Rubriques accessibles au profil ${permissionRole}`}>{permissionModules.map(([key, label]) => <label className="settings-permission-row" key={key}><span>{label}</span><input type="checkbox" checked={Boolean(selectedPermissions[key])} onChange={(event) => update("rolePermissions", { ...permissions, [permissionRole]: { ...selectedPermissions, [key]: event.target.checked } })} /><small>{selectedPermissions[key] ? "Autorisé" : "Masqué"}</small></label>)}</div></>;
    }
    if (activeSection === "Données et intégration") return <><h2>Mode de données</h2><p className="academic-muted">Le mode fictif permet de travailler sans backend. Le mode API est prêt à recevoir les routes au fur et à mesure de leur accord.</p><label>Source des données<select value={dataMode} onChange={(event) => setDataMode(event.target.value)}><option value="mock">Mode fictif — données locales</option><option value="api">Mode API — backend</option></select></label><div className="settings-data-mode-note"><strong>{dataMode === "mock" ? "Mode fictif actif" : "Mode API sélectionné"}</strong><span>{dataMode === "mock" ? "Les écrans de démonstration continuent à utiliser les données de cet appareil." : "Adresse configurée : " + apiBaseURL + ". Les routes et formats de chaque fonctionnalité seront raccordés après validation."}</span></div><p className="academic-muted">Format de réponse paginée attendu : {"{ data: [], meta: { page, limit, total } }"}. Les erreurs API affichent le message et les détails fournis par le serveur.</p></>;
    if (activeSection === "Notifications") return <><h2>Préférences de notification</h2><label className="settings-toggle"><input type="checkbox" checked={settings.notificationsEmail} onChange={(event) => update("notificationsEmail", event.target.checked)} /> Recevoir les notifications par e-mail</label><label className="settings-toggle"><input type="checkbox" checked={settings.notificationsInApp} onChange={(event) => update("notificationsInApp", event.target.checked)} /> Recevoir les notifications dans l’application</label></>;
    return <><h2>Sécurité</h2><p className="academic-muted">Protégez l’accès à votre espace.</p><label className="settings-toggle"><input type="checkbox" checked={settings.twoFactor} onChange={(event) => update("twoFactor", event.target.checked)} /> Activer la double authentification (2FA)</label><Link to="/mot-de-passe-oublie" className="academic-secondary settings-reset-link">Réinitialiser mon mot de passe</Link></>;
  };
  return (
    <div className="academic-page settings-page"><PageHeader title="Paramètres" description="Configurez et personnalisez votre espace EduManager." />
      <form className="settings-layout" onSubmit={(event) => { event.preventDefault(); setStoredSettings(settings); setSaved(true); }}>
        <nav className="academic-card settings-nav" aria-label="Rubriques des paramètres">{sections.map(([label, Icon]) => <button key={label} type="button" className={activeSection === label ? "active" : ""} onClick={() => { setActiveSection(label); setSaved(false); }}><Icon size={18} />{label}</button>)}</nav>
        <section className="academic-card settings-content">{renderSection()}<footer className="settings-footer"><button type="button" className="academic-secondary" onClick={() => { setSettings(storedSettings); setSaved(false); }}>Annuler</button><button className="academic-primary" type="submit"><Save size={16} /> Enregistrer les modifications</button></footer>{saved && <p className="academic-success" role="status"><Check size={16} /> Modifications enregistrées sur cet appareil.</p>}</section>
      </form>
    </div>
  );
}

export { EvaluationsPage, GradesPage, PeriodsPage, ValidationPage, StatisticsPage, DeliberationsPage, BulletinsPage, NotificationsPage, SettingsPage };












