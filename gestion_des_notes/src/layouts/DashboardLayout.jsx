
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

import "../styles/dashboard-layout.css";

function DashboardLayout({ children }) {
  return (
    <div className="dashboard-layout">

      {/* Menu latéral */}
      <Sidebar />

      {/* Zone principale */}
      <div className="main-section">

        {/* Barre supérieure */}
        <Navbar />

        {/* Contenu des pages */}
        <main className="page-content">
          {children}
        </main>

      </div>

    </div>
  );
}

export default DashboardLayout;
