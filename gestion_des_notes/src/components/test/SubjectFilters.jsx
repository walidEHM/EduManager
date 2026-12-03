
import { Search } from "lucide-react";

function SubjectFilters({
  search,
  setSearch,
  selectedClass,
  setSelectedClass,
  selectedSeries,
  setSelectedSeries,
  schoolYear,
  setSchoolYear,
  subjects
}) {
  const classes = [...new Set(
    subjects.map((subject) => subject.className)
  )];

  return (
    <div className="subjects-toolbar">

      {/* Recherche */}
      <div className="subject-search">
        <Search size={17} />

        <input
          type="text"
          placeholder="Rechercher une matière..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Filtre classe */}
      <select
        value={selectedClass}
        onChange={(e) => setSelectedClass(e.target.value)}
      >
        <option value="">Toutes les classes</option>

        {classes.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      {/* Filtre série */}
      <select
        value={selectedSeries}
        onChange={(e) => setSelectedSeries(e.target.value)}
      >
        <option value="">Toutes les séries</option>
        <option value="A">Série A</option>
        <option value="C">Série C</option>
        <option value="D">Série D</option>
        <option value="L">Série L</option>
        <option value="-">Sans série</option>
      </select>

      {/* Année scolaire */}
      <select
        value={schoolYear}
        onChange={(e) => setSchoolYear(e.target.value)}
      >
        <option value="2026-2027">2026-2027</option>
        <option value="2025-2026">2025-2026</option>
        <option value="2024-2025">2024-2025</option>
        <option value="2023-2024">2023-2024</option>
      </select>

    </div>
  );
}

export default SubjectFilters;
