
import {
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

function SubjectTable({
  subjects,
  onEdit,
  onDelete,
  currentPage,
  setCurrentPage
}) {
  const itemsPerPage = 7;

  const totalPages = Math.ceil(
    subjects.length / itemsPerPage
  );

  const displayedSubjects = subjects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="subjects-table-container">

      <table className="subjects-table">

        <thead>
          <tr>
            <th>Nom de la matière</th>
            <th>Code</th>
            <th>Classe</th>
            <th>Série</th>
            <th>Coefficient</th>
            <th>Enseignant</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>

          {displayedSubjects.length > 0 ? (

            displayedSubjects.map((subject) => (

              <tr key={subject.id}>

                <td className="subject-name">
                  {subject.name}
                </td>

                <td>{subject.code}</td>

                <td>{subject.className}</td>

                <td>{subject.series}</td>

                <td>
                  <span className="coefficient-badge">
                    {subject.coefficient}
                  </span>
                </td>

                <td>{subject.teacher}</td>

                <td>
                  <div className="subject-actions">

                    <button
                      className="edit-subject"
                      title="Modifier"
                      onClick={() => onEdit(subject)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="delete-subject"
                      title="Supprimer"
                      onClick={() => onDelete(subject)}
                    >
                      <Trash2 size={16} />
                    </button>

                  </div>
                </td>

              </tr>

            ))

          ) : (

            <tr>
              <td colSpan="7" className="empty-subjects">
                Aucune matière trouvée.
              </td>
            </tr>

          )}

        </tbody>

      </table>

      {/* PAGINATION */}

      <div className="subjects-pagination">

        <span>
          Affichage de{" "}
          {subjects.length === 0
            ? 0
            : (currentPage - 1) * itemsPerPage + 1}
          {" "}à{" "}
          {Math.min(
            currentPage * itemsPerPage,
            subjects.length
          )}
          {" "}sur {subjects.length} matières
        </span>

        <div className="pagination-controls">

          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            <ChevronLeft size={16} />
            Précédent
          </button>

          {Array.from(
            { length: totalPages },
            (_, index) => index + 1
          ).map((page) => (

            <button
              key={page}
              className={
                currentPage === page
                  ? "active-page"
                  : ""
              }
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>

          ))}

          <button
            disabled={
              totalPages === 0 ||
              currentPage === totalPages
            }
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Suivant
            <ChevronRight size={16} />
          </button>

        </div>

      </div>

    </div>
  );
}

export default SubjectTable;
