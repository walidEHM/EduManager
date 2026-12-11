import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import SubjectFilters from "../components/test/SubjectFilters";
import SubjectTable from "../components/test/SubjectTable";
import SubjectForm from "../components/test/SubjectForm";
import api from "../services/api.js";
import { useDataMode } from "../services/dataMode.js";
import "../styles/Subjects.css";

const STORAGE_KEY = "edumanager.subjects.v1";
const DEFAULT_SCHOOL_YEAR = "2026-2027";
const initialSubjects = [
  { id: 1, name: "Mathématiques", code: "MAT-A", className: "1ère A", series: "-", coefficient: 4, teacher: "M. Martin", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 2, name: "Français", code: "FRA-A", className: "1ère A", series: "-", coefficient: 4, teacher: "Mme Leblanc", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 3, name: "Physique-Chimie", code: "PHY-B", className: "4ème B", series: "-", coefficient: 3, teacher: "M. Koffi", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 4, name: "SVT", code: "SVT-A", className: "3ème A", series: "-", coefficient: 2, teacher: "M. Thomas", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 5, name: "Histoire-Géo", code: "HIST-L", className: "Terminale L", series: "L", coefficient: 4, teacher: "Mme Dossou", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 6, name: "Anglais", code: "ANG-2A", className: "3ème A", series: "-", coefficient: 2, teacher: "Mme Dubois", schoolYear: DEFAULT_SCHOOL_YEAR },
  { id: 7, name: "Philosophie", code: "PHILO-A", className: "Terminale L", series: "L", coefficient: 3, teacher: "M. Ouandji", schoolYear: DEFAULT_SCHOOL_YEAR },
];

function loadSubjects() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return Array.isArray(parsed) ? parsed.map((subject) => ({ ...subject, schoolYear: subject.schoolYear || DEFAULT_SCHOOL_YEAR })) : initialSubjects;
  } catch { return initialSubjects; }
}

function Subjects() {
  const mode = useDataMode();
  const [subjects, setSubjects] = useState(loadSubjects);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSeries, setSelectedSeries] = useState("");
  const [schoolYear, setSchoolYear] = useState(DEFAULT_SCHOOL_YEAR);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formError, setFormError] = useState("");
  const [coefficients, setCoefficients] = useState([]);
  const [classes, setClasses] = useState([]);
  const [series, setSeries] = useState([]);
  const [coefficientDraft, setCoefficientDraft] = useState({ id_classe: "", id_serie: "", id_matiere: "", valeur: "" });
  const [coefficientError, setCoefficientError] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [years, setYears] = useState([]);
  const [assignmentDraft, setAssignmentDraft] = useState({ id_professeur: "", id_matiere: "", id_classe: "", id_annee_scolaire: "" });
  const [assignmentError, setAssignmentError] = useState("");

  const loadFromApi = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [response, coefficientResponse, classResponse, seriesResponse, assignmentResponse, teacherResponse, yearResponse] = await Promise.all([api.get("/matieres"), api.get("/coefficients"), api.get("/classes"), api.get("/series"), api.get("/affectations"), api.get("/professeurs"), api.get("/annees-scolaires")]);
      if (response.data?.success !== true || !Array.isArray(response.data.data)) throw new Error("La réponse du serveur est invalide.");
      if (coefficientResponse.data?.success !== true || !Array.isArray(coefficientResponse.data.data)) throw new Error("Impossible de charger les coefficients depuis le backend.");
      setCoefficients(coefficientResponse.data.data);
      setClasses(classResponse.data?.data || []);
      setSeries(seriesResponse.data?.data || []);
      setAssignments(assignmentResponse.data?.data || []); setTeachers(teacherResponse.data?.data || []); setYears(yearResponse.data?.data || []);
      const coefficientRows = coefficientResponse.data.data;
      const assignmentRows = assignmentResponse.data?.data || [];
      const uniqueLabels = (values) => [...new Set(values.filter(Boolean))].join(", ") || "—";
      setSubjects(response.data.data.map((item) => {
        const subjectCoefficients = coefficientRows.filter((row) => Number(row.id_matiere) === Number(item.id));
        const subjectAssignments = assignmentRows.filter((row) => Number(row.id_matiere) === Number(item.id));
        return {
          id: Number(item.id),
          name: item.libelle,
          code: "—",
          className: uniqueLabels([...subjectCoefficients.map((row) => row.classe), ...subjectAssignments.map((row) => row.classe)]),
          series: uniqueLabels(subjectCoefficients.map((row) => row.serie)),
          coefficient: uniqueLabels(subjectCoefficients.map((row) => row.coefficient)),
          teacher: uniqueLabels(subjectAssignments.map((row) => row.professeur)),
          schoolYear: uniqueLabels(subjectAssignments.map((row) => row.annee_scolaire)) === "—" ? DEFAULT_SCHOOL_YEAR : uniqueLabels(subjectAssignments.map((row) => row.annee_scolaire)),
        };
      }));
    } catch (requestError) {
      setError(requestError.message || "Impossible de charger les matières depuis la base de données.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (mode !== "api") return;
    const request = window.setTimeout(loadFromApi, 0);
    return () => window.clearTimeout(request);
  }, [mode, loadFromApi]);

  useEffect(() => {
    if (mode === "mock") {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects)); } catch { /* stockage facultatif */ }
    }
  }, [mode, subjects]);

  const filteredSubjects = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");
    return subjects.filter((subject) =>
      (!normalizedSearch || subject.name.toLocaleLowerCase("fr").includes(normalizedSearch) || subject.code.toLocaleLowerCase("fr").includes(normalizedSearch)) &&
      (!selectedClass || subject.className === selectedClass) && (!selectedSeries || subject.series === selectedSeries) &&
      (mode === "api" || subject.schoolYear === schoolYear)
    );
  }, [subjects, search, selectedClass, selectedSeries, schoolYear, mode]);

  const openAddModal = () => { setEditingSubject(null); setFormError(""); setModalOpen(true); };
  const openEditModal = (subject) => { setEditingSubject(subject); setFormError(""); setModalOpen(true); };

  const handleSave = async (form) => {
    setFormError("");
    try {
      if (mode === "api") {
        const payload = { libelle: form.name.trim() };
        const response = editingSubject
          ? await api.put(`/matieres/${editingSubject.id}`, { ...payload, id: editingSubject.id })
          : await api.post("/matieres", payload);
        if (response.data?.success !== true) throw new Error(response.data?.message || "La matière n’a pas pu être enregistrée.");
        await loadFromApi();
      } else if (editingSubject) {
        setSubjects((previous) => previous.map((subject) => subject.id === editingSubject.id ? { ...form, id: editingSubject.id, schoolYear: editingSubject.schoolYear } : subject));
      } else {
        setSubjects((previous) => [...previous, { ...form, id: Date.now(), schoolYear }]);
      }
      setCurrentPage(1); setModalOpen(false); setEditingSubject(null);
      return true;
    } catch (requestError) {
      setFormError(requestError.message || "Impossible d’enregistrer la matière.");
      return false;
    }
  };

  const handleDelete = async (subject) => {
    if (!window.confirm(`Voulez-vous supprimer ${subject.name} ?`)) return;
    setError("");
    if (mode === "api") {
      try {
        const response = await api.delete(`/matieres/${subject.id}`, { data: { id: subject.id } });
        if (response.data?.success !== true) throw new Error(response.data?.message || "La matière n’a pas pu être supprimée.");
        await loadFromApi();
      } catch (requestError) { setError(requestError.message || "Impossible de supprimer la matière."); }
    } else setSubjects((previous) => previous.filter((item) => item.id !== subject.id));
    setCurrentPage(1);
  };

  const saveCoefficient = async (event) => {
    event.preventDefault(); setCoefficientError("");
    try {
      const body = { id_classe: Number(coefficientDraft.id_classe), id_serie: Number(coefficientDraft.id_serie), id_matiere: Number(coefficientDraft.id_matiere), valeur: Number(coefficientDraft.valeur) };
      if (!body.id_classe || !body.id_serie || !body.id_matiere || !Number.isFinite(body.valeur) || body.valeur <= 0) throw new Error("Choisissez une classe, une série, une matière et un coefficient supérieur à zéro.");
      const response = await api.post("/coefficients", body);
      if (response.data?.success !== true) throw new Error(response.data?.message || "Enregistrement du coefficient impossible.");
      setCoefficientDraft({ id_classe: "", id_serie: "", id_matiere: "", valeur: "" }); await loadFromApi();
    } catch (err) { setCoefficientError(err.message || "Enregistrement du coefficient impossible."); }
  };
  const saveAssignment = async (event) => {
    event.preventDefault(); setAssignmentError("");
    try {
      const body = Object.fromEntries(Object.entries(assignmentDraft).map(([key, value]) => [key, Number(value)]));
      if (Object.values(body).some((value) => !value)) throw new Error("Sélectionnez un professeur, une matière, une classe et une année scolaire.");
      const response = await api.post("/affectations", body);
      if (response.data?.success !== true) throw new Error(response.data?.message || "Affectation impossible.");
      setAssignmentDraft({ id_professeur: "", id_matiere: "", id_classe: "", id_annee_scolaire: "" }); await loadFromApi();
    } catch (err) { setAssignmentError(err.message || "Affectation impossible."); }
  };
  const deleteCoefficient = async (row) => {
    if (!window.confirm("Supprimer ce coefficient ?")) return;
    try { const response = await api.delete("/coefficients", { data: { id_classe: Number(row.id_classe), id_serie: row.id_serie ? Number(row.id_serie) : null, id_matiere: Number(row.id_matiere) } }); if (response.data?.success !== true) throw new Error(response.data?.message || "Suppression impossible."); await loadFromApi(); }
    catch (err) { setCoefficientError(err.message || "Suppression du coefficient impossible."); }
  };

  return (
    <div className="subjects-page">
      <div className="subjects-header">
        <div><h1>Matières et coefficients</h1><div className="subjects-breadcrumb"><span>Accueil</span><span>/</span><strong>Matières et coefficients</strong></div></div>
        <button className="add-subject-button" onClick={openAddModal}><Plus size={17} /> Ajouter une matière</button>
      </div>
      {mode === "api" && <p role="status" className="subjects-data-source">Données chargées depuis la base de données.</p>}
      {mode === "api" && error && <p role="alert" className="subject-form-error">{error} <button type="button" onClick={loadFromApi}>Réessayer</button></p>}
      {mode === "api" && <section className="subjects-coefficients"><h2>Affectations des enseignants</h2><p>Relie un professeur, une matière, une classe et une année scolaire.</p>{assignmentError && <p role="alert" className="subject-form-error">{assignmentError}</p>}<form onSubmit={saveAssignment}><label>Enseignant<select required value={assignmentDraft.id_professeur} onChange={e=>setAssignmentDraft({...assignmentDraft,id_professeur:e.target.value})}><option value="">Choisir</option>{teachers.map(x=><option key={x.id} value={x.id}>{x.prenom} {x.nom}</option>)}</select></label><label>Matière<select required value={assignmentDraft.id_matiere} onChange={e=>setAssignmentDraft({...assignmentDraft,id_matiere:e.target.value})}><option value="">Choisir</option>{subjects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Classe<select required value={assignmentDraft.id_classe} onChange={e=>setAssignmentDraft({...assignmentDraft,id_classe:e.target.value})}><option value="">Choisir</option>{classes.map(x=><option key={x.id} value={x.id}>{x.libelle}</option>)}</select></label><label>Année scolaire<select required value={assignmentDraft.id_annee_scolaire} onChange={e=>setAssignmentDraft({...assignmentDraft,id_annee_scolaire:e.target.value})}><option value="">Choisir</option>{years.map(x=><option key={x.id} value={x.id}>{x.libelle}</option>)}</select></label><button type="submit">Enregistrer l’affectation</button></form><table><thead><tr><th>Enseignant</th><th>Matière</th><th>Classe</th><th>Année scolaire</th></tr></thead><tbody>{assignments.map((x,i)=><tr key={x.id_professeur + "-" + x.id_matiere + "-" + x.id_classe + "-" + i}><td>{x.professeur}</td><td>{x.matiere}</td><td>{x.classe}</td><td>{x.annee_scolaire}</td></tr>)}</tbody></table></section>}
      {mode === "api" && <section className="subjects-coefficients"><h2>Coefficients enregistrés</h2><p>Ces valeurs sont chargées et enregistrées par l’API. Le backend réserve leur modification au rôle directeur.</p>{coefficientError && <p role="alert" className="subject-form-error">{coefficientError}</p>}<form onSubmit={saveCoefficient}><label>Classe<select required value={coefficientDraft.id_classe} onChange={e => setCoefficientDraft({...coefficientDraft,id_classe:e.target.value})}><option value="">Choisir</option>{classes.map(x=><option key={x.id} value={x.id}>{x.libelle}</option>)}</select></label><label>Série<select required value={coefficientDraft.id_serie} onChange={e => setCoefficientDraft({...coefficientDraft,id_serie:e.target.value})}><option value="">Choisir</option>{series.map(x=><option key={x.id} value={x.id}>{x.libelle}</option>)}</select></label><label>Matière<select required value={coefficientDraft.id_matiere} onChange={e => setCoefficientDraft({...coefficientDraft,id_matiere:e.target.value})}><option value="">Choisir</option>{subjects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Coefficient<input required type="number" min="0.01" step="0.01" value={coefficientDraft.valeur} onChange={e => setCoefficientDraft({...coefficientDraft,valeur:e.target.value})}/></label><button type="submit">Enregistrer</button></form><table><thead><tr><th>Classe</th><th>Série</th><th>Matière</th><th>Coefficient</th><th></th></tr></thead><tbody>{coefficients.map((x,i)=><tr key={`${x.id_classe}-${x.id_serie}-${x.id_matiere}-${i}`}><td>{x.classe}</td><td>{x.serie || "—"}</td><td>{x.matiere}</td><td>{x.coefficient}</td><td><button type="button" onClick={()=>deleteCoefficient(x)}>Supprimer</button></td></tr>)}</tbody></table></section>}
      <SubjectFilters search={search} setSearch={(value) => { setSearch(value); setCurrentPage(1); }} selectedClass={selectedClass} setSelectedClass={setSelectedClass} selectedSeries={selectedSeries} setSelectedSeries={setSelectedSeries} schoolYear={schoolYear} setSchoolYear={setSchoolYear} subjects={subjects.filter((subject) => mode === "api" || subject.schoolYear === schoolYear)} />
      {loading ? <p role="status">Chargement des matières…</p> : <SubjectTable subjects={filteredSubjects} currentPage={currentPage} setCurrentPage={setCurrentPage} onEdit={openEditModal} onDelete={handleDelete} />}
      {modalOpen && <SubjectForm key={editingSubject?.id || "new"} subject={editingSubject} onSave={handleSave} error={formError} onClose={() => setModalOpen(false)} />}
    </div>
  );
}

export default Subjects;
