
import { useState } from "react";
import { X } from "lucide-react";
import { useDataMode } from "../../services/dataMode.js";

function SubjectForm({
  subject,
  onSave,
  error,
  onClose
}) {
  const dataMode = useDataMode();
  const [form, setForm] = useState(
    subject || {
      name: "",
      code: "",
      className: "",
      series: "-",
      coefficient: 1,
      teacher: ""
    }
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "coefficient"
          ? Number(value)
          : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div
      className="subject-modal-overlay"
      onClick={onClose}
    >

      <div
        className="subject-modal"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="subject-modal-header">

          <div>
            <h2>
              {subject
                ? "Modifier la matière"
                : "Ajouter une matière"}
            </h2>

            <p>
              Renseignez les informations de la matière.
            </p>
          </div>

          <button
            type="button"
            className="close-modal"
            onClick={onClose}
          >
            <X size={20} />
          </button>

        </div>

        <form onSubmit={handleSubmit}>

          <label>
            Nom de la matière

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Ex : Mathématiques"
              required
            />
          </label>

          {dataMode !== "api" && <label>
            Code de la matière

            <input
              name="code"
              value={form.code}
              onChange={handleChange}
              placeholder="Ex : MAT-A"
              required
            />
          </label>}

          {dataMode !== "api" && <><div className="subject-form-row">

            <label>
              Classe

              <select
                name="className"
                value={form.className}
                onChange={handleChange}
                required
              >
                <option value="">
                  Choisir une classe
                </option>

                <option value="6ème">6ème</option>
                <option value="5ème">5ème</option>
                <option value="4ème B">4ème B</option>
                <option value="3ème A">3ème A</option>
                <option value="Seconde A">Seconde A</option>
                <option value="1ère A">1ère A</option>
                <option value="Terminale L">Terminale L</option>
                <option value="Terminale C">Terminale C</option>
              </select>
            </label>

            <label>
              Série

              <select
                name="series"
                value={form.series}
                onChange={handleChange}
              >
                <option value="-">Aucune</option>
                <option value="A">Série A</option>
                <option value="C">Série C</option>
                <option value="D">Série D</option>
                <option value="L">Série L</option>
              </select>
            </label>

          </div>

          <div className="subject-form-row">

            <label>
              Coefficient

              <input
                type="number"
                name="coefficient"
              min="0.01"
              step="0.01"
                value={form.coefficient}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Enseignant

              <input
                name="teacher"
                value={form.teacher}
                onChange={handleChange}
                placeholder="Nom de l'enseignant"
                required
              />
            </label>

          </div></>}

          {error && <p className="subject-form-error" role="alert">{error}</p>}

          <div className="subject-modal-actions">

            <button
              type="button"
              className="cancel-button"
              onClick={onClose}
            >
              Annuler
            </button>

            <button
              type="submit"
              className="save-button"
            >
              {subject ? "Enregistrer" : "Ajouter"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

export default SubjectForm;
