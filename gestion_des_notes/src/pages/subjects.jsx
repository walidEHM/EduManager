import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import SubjectFilters from "../components/test/SubjectFilters";
import SubjectTable from "../components/test/SubjectTable";
import SubjectForm from "../components/test/SubjectForm";
import "../styles/Subjects.css";

const STORAGE_KEY = "edumanager.subjects.v1";
const DEFAULT_SCHOOL_YEAR = "2026-2027";

// Données de démonstration pour le premier lancement.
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
    const savedSubjects = localStorage.getItem(STORAGE_KEY);
    if (!savedSubjects) return initialSubjects;

    const parsedSubjects = JSON.parse(savedSubjects);
    if (!Array.isArray(parsedSubjects)) return initialSubjects;

    // Ajoute l’année par défaut aux données créées avant cette version.
    return parsedSubjects.map((subject) => ({
      ...subject,
      schoolYear: subject.schoolYear || DEFAULT_SCHOOL_YEAR,
    }));
  } catch {
    return initialSubjects;
  }
}

function initialSchoolYear() {
  const available = loadSubjects().map((subject) => subject.schoolYear).filter(Boolean);
  return available.includes(DEFAULT_SCHOOL_YEAR) ? DEFAULT_SCHOOL_YEAR : available[0] || DEFAULT_SCHOOL_YEAR;
}

function Subjects() {
  const [subjects, setSubjects] = useState(loadSubjects);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSeries, setSelectedSeries] = useState("");
  const [schoolYear, setSchoolYear] = useState(initialSchoolYear);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formError, setFormError] = useState("");

  // Conserve les changements après actualisation du navigateur.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    } catch {
      // L’écran reste utilisable si le navigateur bloque le stockage local.
    }
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");

    return subjects.filter((subject) => {
      const matchesSearch =
        subject.name.toLocaleLowerCase("fr").includes(normalizedSearch) ||
        subject.code.toLocaleLowerCase("fr").includes(normalizedSearch);
      const matchesClass = !selectedClass || subject.className === selectedClass;
      const matchesSeries = !selectedSeries || subject.series === selectedSeries;
      const matchesYear = subject.schoolYear === schoolYear;

      return matchesSearch && matchesClass && matchesSeries && matchesYear;
    });
  }, [subjects, search, selectedClass, selectedSeries, schoolYear]);

  const openAddModal = () => {
    setEditingSubject(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (subject) => {
    setEditingSubject(subject);
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = (form) => {
    const duplicate = subjects.some((subject) =>
      subject.id !== editingSubject?.id &&
      subject.schoolYear === (editingSubject?.schoolYear || schoolYear) &&
      subject.name.trim().toLocaleLowerCase("fr") === form.name.trim().toLocaleLowerCase("fr") &&
      subject.className === form.className && subject.series === form.series
    );
    if (duplicate) {
      setFormError("Cette matière existe déjà pour cette classe, cette série et cette année scolaire.");
      return false;
    }
    if (editingSubject) {
      setSubjects((previous) =>
        previous.map((subject) =>
          subject.id === editingSubject.id
            ? { ...form, id: editingSubject.id, schoolYear: editingSubject.schoolYear }
            : subject
        )
      );
    } else {
      setSubjects((previous) => [
        ...previous,
        { ...form, id: Date.now(), schoolYear },
      ]);
    }

    setCurrentPage(1);
    setModalOpen(false);
    setEditingSubject(null);
    setFormError("");
    return true;
  };

  const handleDelete = (subject) => {
    let isReferenced = false;
    try {
      const evaluations = JSON.parse(localStorage.getItem("edumanager.evaluations.v1") || "[]");
      isReferenced = evaluations.some((evaluation) => evaluation.subject === subject.name && evaluation.className === subject.className);
    } catch {
      // La confirmation de suppression reste disponible si les références ne sont pas lisibles.
    }
    const warning = isReferenced
      ? `Cette matière est liée à au moins une évaluation pour ${subject.className}. Voulez-vous quand même supprimer ${subject.name} ?`
      : `Voulez-vous supprimer ${subject.name} ?`;
    if (window.confirm(warning)) {
      setSubjects((previous) =>
        previous.filter((item) => item.id !== subject.id)
      );
      setCurrentPage(1);
    }
  };

  const handleSchoolYearChange = (value) => {
    setSchoolYear(value);
    setSelectedClass("");
    setSelectedSeries("");
    setCurrentPage(1);
  };

  return (
    <div className="subjects-page">
      <div className="subjects-header">
        <div>
          <h1>Matières et coefficients</h1>
          <div className="subjects-breadcrumb">
            <span>Accueil</span>
            <span>/</span>
            <strong>Matières et coefficients</strong>
          </div>
        </div>
        <button className="add-subject-button" onClick={openAddModal}>
          <Plus size={17} /> Ajouter une matière
        </button>
      </div>

      <SubjectFilters
        search={search}
        setSearch={(value) => {
          setSearch(value);
          setCurrentPage(1);
        }}
        selectedClass={selectedClass}
        setSelectedClass={(value) => {
          setSelectedClass(value);
          setCurrentPage(1);
        }}
        selectedSeries={selectedSeries}
        setSelectedSeries={(value) => {
          setSelectedSeries(value);
          setCurrentPage(1);
        }}
        schoolYear={schoolYear}
        setSchoolYear={handleSchoolYearChange}
        subjects={subjects.filter((subject) => subject.schoolYear === schoolYear)}
      />

      <SubjectTable
        subjects={filteredSubjects}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onEdit={openEditModal}
        onDelete={handleDelete}
      />

      {modalOpen && (
        <SubjectForm
          key={editingSubject?.id || "new"}
          subject={editingSubject}
          onSave={handleSave}
          error={formError}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}

export default Subjects;
