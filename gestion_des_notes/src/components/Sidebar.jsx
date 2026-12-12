
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  FileEdit,
  CalendarDays,
  ShieldCheck,
  BarChart3,
  Gavel,
  FileText,
  Users,
  Bell,
  Settings
} from "lucide-react";

import "../styles/sidebar.css";

const menuItems = [
  {
    name: "Tableau de bord",
    path: "/",
    icon: LayoutDashboard
  },
  {
    name: "Matières et coefficients",
    path: "/matieres",
    icon: BookOpen
  },
  {
    name: "Évaluations",
    path: "/evaluations",
    icon: ClipboardList
  },
  {
    name: "Saisie des notes",
    path: "/notes",
    icon: FileEdit
  },
  {
    name: "Semestres / Trimestres",
    path: "/periodes",
    icon: CalendarDays
  },
  {
    name: "Validation des notes",
    path: "/validations",
    icon: ShieldCheck
  },
  {
    name: "Statistiques",
    path: "/statistiques",
    icon: BarChart3
  },
  {
    name: "Délibérations",
    path: "/deliberations",
    icon: Gavel
  },
  {
    name: "Bulletins",
    path: "/bulletins",
    icon: FileText
  },
  {
    name: "Notifications",
    path: "/notifications",
    icon: Bell,
    notification: true
  },
  {
  name: "Gestion des élèves",
  path: "/eleves",
  icon: Users
  },
  {
    name: "Inscriptions",
    path: "/inscriptions",
    icon: ClipboardList
  },
  {
    name: "Utilisateurs",
    path: "/utilisateurs",
    icon: Users
  },
  {
    name: "Paramètres",
    path: "/parametres",
    icon: Settings
  } 
];

function Sidebar() {
  return (
    <aside className="sidebar">

      {/* Logo de l'application */}
      <div className="sidebar-brand">
        <img
          src="/logo.png"
          alt="Logo EduManager"
          className="sidebar-logo"
        />
      </div>

      {/* Menu de navigation */}
      <nav className="sidebar-menu">

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
              title={item.name}
            >

              <Icon size={19} strokeWidth={1.8} />

              <span>{item.name}</span>

              {item.notification && (
                <span className="notification-dot"></span>
              )}

            </NavLink>
          );
        })}

      </nav>

    </aside>
  );
}

export default Sidebar;
