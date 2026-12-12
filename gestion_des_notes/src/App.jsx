import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Subjects from "./pages/subjects.jsx";
import Login from "./pages/auth/login.jsx";
import ForgotPassword from "./pages/auth/forgotpassword.jsx";
import ResetPassword from "./pages/auth/resetpassword.jsx";
import ActivateAccount from "./pages/auth/ActivateAccount.jsx";
import { AuthProvider } from "./services/auth.jsx";
import { useAuth } from "./services/authContext.js";
import { useDataMode } from "./services/dataMode.js";
import UsersPage from "./pages/UsersPage.jsx";
import Eleves from "./pages/Eleves.jsx";
import Inscriptions from "./pages/Inscriptions.jsx";
import {
  EvaluationsPage,
  GradesPage,
  PeriodsPage,
  ValidationPage,
  StatisticsPage,
  DeliberationsPage,
  BulletinsPage,
  NotificationsPage,
  SettingsPage,
} from "./pages/AcademicPages.jsx";

function PlaceholderPage() {
  return (
    <div>
      <h1>Fonctionnalité en préparation</h1>
      <p>Cette page sera développée prochainement.</p>
    </div>
  );
}

function DashboardPage({ children }) {
  const { user } = useAuth();
  const dataMode = useDataMode();
  if (dataMode === "api" && !user) return <Navigate to="/login" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reinitialiser-mot-de-passe" element={<ResetPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/activation-compte" element={<ActivateAccount />} />

        <Route path="/" element={<DashboardPage><Dashboard /></DashboardPage>} />
        <Route path="/dashboard" element={<DashboardPage><Dashboard /></DashboardPage>} />
        <Route path="/matieres" element={<DashboardPage><Subjects /></DashboardPage>} />
        <Route path="/evaluations" element={<DashboardPage><EvaluationsPage /></DashboardPage>} />
        <Route path="/notes" element={<DashboardPage><GradesPage /></DashboardPage>} />
        <Route path="/periodes" element={<DashboardPage><PeriodsPage /></DashboardPage>} />
        <Route path="/validations" element={<DashboardPage><ValidationPage /></DashboardPage>} />
        <Route path="/statistiques" element={<DashboardPage><StatisticsPage /></DashboardPage>} />
        <Route path="/deliberations" element={<DashboardPage><DeliberationsPage /></DashboardPage>} />
        <Route path="/bulletins" element={<DashboardPage><BulletinsPage /></DashboardPage>} />
        <Route path="/notifications" element={<DashboardPage><NotificationsPage /></DashboardPage>} />
        <Route path="/parametres" element={<DashboardPage><SettingsPage /></DashboardPage>} />
        <Route path="/utilisateurs" element={<DashboardPage><UsersPage /></DashboardPage>} />
        <Route path="/eleves"element={<DashboardPage><Eleves /></DashboardPage>} />
        <Route path="/inscriptions"element={<DashboardPage><Inscriptions /></DashboardPage>} />
        <Route path="*" element={<DashboardPage><PlaceholderPage /></DashboardPage>} />
      </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
