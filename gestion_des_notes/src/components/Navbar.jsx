
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  UserRound,
  LogOut
} from "lucide-react";
import { useAuth } from "../services/authContext.js";
import { useDataMode } from "../services/dataMode.js";

import "../styles/navbar.css";

function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const dataMode = useDataMode();
  const [search, setSearch] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const roleNames = { 1: "Directeur", 2: "Administrateur pédagogique", 3: "Enseignant", 4: "Élève" };
  async function handleLogout() {
    setIsLoggingOut(true);
    try { await logout(); } catch { /* l'interface est déconnectée même si le serveur est momentanément indisponible */ }
    navigate("/login", { replace: true });
  }
  const pageTitles = {
    "/": "Tableau de bord",
    "/matieres": "Matières et coefficients",
    "/evaluations": "Évaluations",
    "/notes": "Saisie des notes",
    "/periodes": "Gestion des périodes",
    "/validations": "Validation des notes",
    "/statistiques": "Statistiques",
    "/deliberations": "Délibérations",
    "/bulletins": "Bulletins scolaires",
    "/notifications": "Notifications",
    "/utilisateurs": "Gestion des utilisateurs",
    "/parametres": "Paramètres",
  };
  const matches = Object.entries(pageTitles).filter(([path, title]) => path !== "/" && title.toLocaleLowerCase("fr").includes(search.trim().toLocaleLowerCase("fr"))).slice(0, 5);
  return (
    <header className="navbar">

      {/* Titre de la page */}
      <div className="navbar-title">
        <h2>{pageTitles[pathname] || "Tableau de bord"}</h2>
      </div>

      {/* Partie droite */}
      <div className="navbar-actions">

        {/* Barre de recherche */}
        <div className="navbar-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Rechercher..."
            aria-label="Rechercher"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search.trim() && <div className="navbar-search-results">{matches.length ? matches.map(([path, title]) => <Link key={path} to={path} onClick={() => setSearch("")}>{title}</Link>) : <span>Aucune page trouvée.</span>}</div>}
        </div>

        {/* Notifications */}
        <Link
          className="navbar-notification"
          to="/notifications"
          aria-label="Notifications"
        >
          <Bell size={21} />
          <span className="notification-badge"></span>
        </Link>

        {/* Profil utilisateur */}
        <Link className="navbar-profile" to="/parametres">

          <div className="profile-avatar">
            <UserRound size={21} />
          </div>

          <div className="profile-details">
            <span className="profile-name">
              {dataMode === "api" ? (user?.email || "Compte connecté") : "M. Robert Dupont"}
            </span>

            <span className="profile-role">
              {dataMode === "api" ? (roleNames[user?.id_role] || "Utilisateur") : "Directeur Académique"}
            </span>
          </div>

          <ChevronDown size={17} />

        </Link>

        {dataMode === "api" && user && <button className="navbar-logout" type="button" onClick={handleLogout} disabled={isLoggingOut} aria-label="Se déconnecter" title="Se déconnecter">
          <LogOut size={18} />
          <span>{isLoggingOut ? "Déconnexion…" : "Déconnexion"}</span>
        </button>}

      </div>
    </header>
  );
}

export default Navbar;




