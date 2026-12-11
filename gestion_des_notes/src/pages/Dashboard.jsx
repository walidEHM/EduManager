
import {
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  CalendarDays,
  Clock,
  CheckCircle2,
  ArrowRight,
  Activity
} from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../services/api.js";
import { useDataMode } from "../services/dataMode.js";
import { useAuth } from "../services/authContext.js";

import "../styles/dashboard.css";

// Données provisoires : elles seront remplacées
// par les données provenant du backend PHP.

const statistics = [
  {
    title: "Nombre d'étudiants",
    value: "1 245",
    icon: Users,
    color: "blue"
  },
  {
    title: "Nombre d'enseignants",
    value: "86",
    icon: GraduationCap,
    color: "purple"
  },
  {
    title: "Matières enregistrées",
    value: "42",
    icon: BookOpen,
    color: "green"
  },
  {
    title: "Notes en attente de validation",
    value: "18",
    icon: ClipboardCheck,
    color: "orange"
  }
];

const validations = [
  {
    subject: "Mathématiques",
    className: "Série A",
    teacher: "M. Martin"
  },
  {
    subject: "Histoire-Géo",
    className: "Terminale L",
    teacher: "Mme Dossou"
  },
  {
    subject: "Physique-Chimie",
    className: "4ème B",
    teacher: "M. Koffi"
  }
];

const activities = [
  {
    time: "Il y a 10 min",
    description: "M. Martin a saisi les notes de Mathématiques (Série A)."
  },
  {
    time: "Il y a 1 h",
    description: "Publication des bulletins du premier trimestre."
  },
  {
    time: "Il y a 2 h",
    description: "Validation des notes d'Anglais par le Directeur."
  }
];

const deadlines = [
  {
    date: "15 Déc.",
    title: "Clôture de la saisie des notes",
    detail: "Trimestre 1"
  },
  {
    date: "18 Déc.",
    title: "Conseil de classe",
    detail: "Premier trimestre"
  },
  {
    date: "22 Déc.",
    title: "Envoi des bulletins par email",
    detail: "Tous les étudiants"
  }
];

// Carte statistique réutilisable

function StatCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="stat-card">

      <div className={`stat-icon ${item.color}`}>
        <Icon size={23} />
      </div>

      <div className="stat-information">
        <p>{item.title}</p>
        <h2>{item.value}</h2>
      </div>

      <span className="stat-indicator">
        <TrendingUp size={14} />
      </span>

    </div>
  );
}

// Graphique académique en SVG

function PerformanceChart() {
  return (
    <section className="dashboard-card performance-card">

      <div className="section-heading">
        <div>
          <h3>Performance académique globale</h3>
          <p>Évolution des moyennes générales</p>
        </div>

        <select defaultValue="2026-2027">
          <option value="2026-2027">2026-2027</option>
          <option value="2025-2026">2025-2026</option>
        </select>
      </div>

      <div className="chart-container">

        <div className="chart-y-axis">
          <span>20</span>
          <span>15</span>
          <span>10</span>
          <span>5</span>
          <span>0</span>
        </div>

        <div className="chart-content">

          <svg
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
            className="performance-svg"
          >

            <defs>
              <linearGradient
                id="performanceGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#2680E8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#2680E8" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <path
              d="M0 145
                 C35 130, 55 100, 90 112
                 S145 150, 180 105
                 S235 90, 270 95
                 S320 115, 360 70
                 S420 55, 450 65
                 S510 35, 540 45
                 S580 15, 600 20
                 L600 220 L0 220 Z"
              fill="url(#performanceGradient)"
            />

            <path
              d="M0 145
                 C35 130, 55 100, 90 112
                 S145 150, 180 105
                 S235 90, 270 95
                 S320 115, 360 70
                 S420 55, 450 65
                 S510 35, 540 45
                 S580 15, 600 20"
              fill="none"
              stroke="#2680E8"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
            />

          </svg>

          <div className="chart-months">
            {["Sept.", "Oct.", "Nov.", "Déc.", "Janv.", "Févr.", "Mars"].map(
              (month) => (
                <span key={month}>{month}</span>
              )
            )}
          </div>

        </div>
      </div>

      <div className="chart-legend">
        <span className="legend-dot"></span>
        Moyenne générale (2026-2027)
      </div>

    </section>
  );
}

// Validations en attente

function PendingValidations() {
  return (
    <section className="dashboard-card">

      <div className="section-heading">
        <h3>Validations en attente</h3>
        <span className="pending-count">18</span>
      </div>

      <div className="validation-list">

        {validations.map((item, index) => (
          <div className="validation-item" key={index}>

            <div className="validation-information">
              <strong>{item.subject} - {item.className}</strong>
              <span>par {item.teacher}</span>
            </div>

            <Link className="validate-button" to="/validations">
              Valider
            </Link>

          </div>
        ))}

      </div>

      <Link className="view-all-button" to="/validations">
        Voir toutes les validations
        <ArrowRight size={15} />
      </Link>

    </section>
  );
}

// Activités récentes

function RecentActivities() {
  return (
    <section className="dashboard-card">

      <div className="section-heading">
        <h3>Activités récentes</h3>
        <Activity size={19} color="#64748B" />
      </div>

      <div className="activity-list">

        {activities.map((item, index) => (
          <div className="activity-item" key={index}>

            <div className="activity-icon">
              <CheckCircle2 size={17} />
            </div>

            <div className="activity-information">
              <p>{item.description}</p>
              <span>{item.time}</span>
            </div>

          </div>
        ))}

      </div>

    </section>
  );
}

// Échéances académiques

function AcademicDeadlines() {
  return (
    <section className="dashboard-card">

      <div className="section-heading">
        <h3>Échéances académiques</h3>
        <CalendarDays size={19} color="#64748B" />
      </div>

      <div className="deadline-list">

        {deadlines.map((item, index) => (
          <div className="deadline-item" key={index}>

            <div className="deadline-date">
              {item.date}
            </div>

            <div className="deadline-information">
              <strong>{item.title}</strong>
              <span>{item.detail}</span>
            </div>

            <Clock size={16} color="#94A3B8" />

          </div>
        ))}

      </div>

    </section>
  );
}

// Page principale

function Dashboard() {
  const dataMode = useDataMode();
  const { user } = useAuth();
  const [liveCounts, setLiveCounts] = useState(null);
  const [apiError, setApiError] = useState("");
  useEffect(() => {
    if (dataMode !== "api") { setLiveCounts(null); return; }
    let active = true;
    api.get("/tableau-de-bord").then((response) => {
      if (response.data?.success !== true || !response.data.data || typeof response.data.data !== "object") throw new Error("Réponse invalide du tableau de bord.");
      if (!active) return;
      setLiveCounts(response.data.data);
      setApiError("");
    }).catch((err) => { if (active) { setLiveCounts(null); setApiError(err.message || "Le tableau de bord ne peut pas joindre l’API."); } });
    return () => { active = false; };
  }, [dataMode]);
  const liveStatistics = dataMode === "api" && liveCounts ? (() => {
    const role = Number(liveCounts.role);
    const counters = role === 1 || role === 2
      ? [["Nombre d’élèves", liveCounts.eleves], ["Nombre d’enseignants", liveCounts.enseignants], ["Évaluations", liveCounts.evaluations], ["Notes en attente", liveCounts.notes_en_attente]]
      : role === 3
        ? [["Mes évaluations", liveCounts.evaluations], ["Mes notes en attente", liveCounts.notes_en_attente]]
        : role === 4
          ? [["Mes notes", liveCounts.notes], ["Mes bulletins", liveCounts.bulletins]]
          : [["Enfants associés", liveCounts.enfants]];
    return counters.map(([title, value], index) => ({ ...statistics[index], title, value: Number(value || 0).toLocaleString("fr-FR") }));
  })() : dataMode === "api" ? statistics.slice(0, 0) : statistics;
  return (
    <div className="dashboard-page">

      {/* Bienvenue */}

      <div className="dashboard-welcome">
        <div>
          <h1>{dataMode === "api" ? `Bienvenue sur EduManager${user?.email ? `, ${user.email}` : ""}` : "Bienvenue sur EduManager, M. Robert Dupont"}</h1>

          <p>
            Voici un aperçu de l'activité académique
            de votre établissement.
          </p>
        </div>

        <span className="academic-year">
            {dataMode === "api" ? (liveCounts?.utilisateur?.role || "Données du compte") : "Année scolaire 2026-2027"}
        </span>
      </div>

      {/* Statistiques */}

      <div className="statistics-grid">

        {liveStatistics.map((item, index) => (
          <StatCard key={index} item={item} />
        ))}

      </div>

      {apiError && <p className="dashboard-api-error" role="alert">{apiError}</p>}

      {/* Graphique et validations */}

      {dataMode === "mock" ? <>
        <div className="dashboard-middle"><PerformanceChart /><PendingValidations /></div>
        <div className="dashboard-bottom"><RecentActivities /><AcademicDeadlines /></div>
      </> : <section className="dashboard-card"><h3>Données du tableau de bord</h3><p>Les indicateurs affichés sont renvoyés par la route tableau-de-bord de l’API. Les activités et échéances ne sont pas fournies par le backend.</p></section>}

    </div>
  );
}

export default Dashboard;
