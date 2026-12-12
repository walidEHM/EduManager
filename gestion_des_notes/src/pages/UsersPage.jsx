import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, UserRoundCheck, UserRoundX, X } from "lucide-react";
import { useStoredCollection } from "../utils/useStoredCollection.js";
import { useDataMode } from "../services/dataMode.js";
import api from "../services/api.js";
import "../styles/users.css";

const initialUsers = [
  { id: "USR-001", firstName: "Robert", lastName: "Dupont", email: "robert.dupont@edumanager.fr", role: "Administrateur", active: true, students: "" },
  { id: "USR-002", firstName: "Marie", lastName: "Martin", email: "marie.martin@ecole.fr", role: "Enseignant", active: true, students: "" },
  { id: "USR-003", firstName: "Aïcha", lastName: "Mensah", email: "aicha.mensah@eleve.fr", role: "Élève", active: true, students: "" },
  { id: "USR-004", firstName: "Paul", lastName: "Mensah", email: "paul.mensah@parent.fr", role: "Parent", active: true, students: "Aïcha Mensah" },
];
const blankUser = { firstName: "", lastName: "", email: "", phone: "", role: "Enseignant", active: true, students: "", enfants: [], id_role: "3", id_eleve: "", id_professeur: "" };

function UsersPage() {
  const mode = useDataMode();
  const [users, setUsers] = useStoredCollection("edumanager.users.v1", initialUsers);
  const [roles, setRoles] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(blankUser);
  const [error, setError] = useState("");

  async function loadUsers() {
    try {
      const [userResponse, roleResponse, studentResponse, teacherResponse] = await Promise.all([api.get("/utilisateurs"), api.get("/roles"), api.get("/eleves"), api.get("/professeurs")]);
      const expectArray = (response) => response.data?.success === true && Array.isArray(response.data.data);
      if (![userResponse, roleResponse, studentResponse, teacherResponse].every(expectArray)) throw new Error("Réponse invalide du serveur.");
      const nextRoles = roleResponse.data.data;
      const nextStudents = studentResponse.data.data;
      const nextTeachers = teacherResponse.data.data;
      setRoles(nextRoles); setStudents(nextStudents); setTeachers(nextTeachers);
      setUsers(userResponse.data.data.map((user) => {
        const role = nextRoles.find((item) => Number(item.id) === Number(user.id_role));
        const student = nextStudents.find((item) => Number(item.id) === Number(user.id_eleve));
        const teacher = nextTeachers.find((item) => Number(item.id) === Number(user.id_professeur));
        const profile = student || teacher;
        return { id: Number(user.id), email: user.email, id_role: Number(user.id_role), role: role?.libelle || user.role || "Rôle " + user.id_role, firstName: user.prenom || profile?.prenom || "", lastName: user.nom || profile?.nom || "", phone: user.telephone || "", id_eleve: user.id_eleve, id_professeur: user.id_professeur, id_parent: user.id_parent, enfants: (user.enfants_ids || "").split(",").filter(Boolean), students: user.enfants || (student ? `${student.prenom} ${student.nom}` : ""), active: user.statut === "actif", statut: user.statut };
      }));
      setApiError("");
    } catch (err) { setApiError(err.message || "Impossible de charger les utilisateurs."); }
  }
  useEffect(() => { if (mode === "api") loadUsers(); }, [mode]);

  const filtered = useMemo(() => users.filter((user) => {
    const haystack = `${user.firstName} ${user.lastName} ${user.email} ${user.id}`.toLocaleLowerCase("fr");
    return haystack.includes(search.toLocaleLowerCase("fr")) && (!roleFilter || (mode === "api" ? String(user.id_role) === roleFilter : user.role === roleFilter)) && (!statusFilter || String(user.active) === statusFilter);
  }), [users, search, roleFilter, statusFilter, mode]);

  function openForm(user = null) {
    setEditing(user); setFormOpen(true); setError("");
    setForm(user ? { ...user, enfants: user.enfants || [], id_role: String(user.id_role || ""), id_eleve: String(user.id_eleve || ""), id_professeur: String(user.id_professeur || "") } : { ...blankUser });
  }

  async function saveUser(event) {
    event.preventDefault(); setError("");
    if (mode === "api") {
      try {
        const selectedRole = roles.find((item) => Number(item.id) === Number(form.id_role));
        if (!selectedRole) throw new Error("Choisissez un rôle valide.");
        const payload = { nom: form.lastName.trim(), prenom: form.firstName.trim(), email: (form.email || "").trim(), telephone: form.phone?.trim() || "", role: selectedRole.libelle, enfants: Number(form.id_role) === 5 ? form.enfants.map(Number) : [] };
        if (!payload.nom || !payload.prenom) {
        throw new Error("Le nom et le prénom sont obligatoires.");
        }

        if (
          Number(form.id_role) !== 4 && !payload.email
        ) {
          throw new Error("L'adresse e-mail est obligatoire pour ce rôle.");
        }

        if (
          payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)
        ) {
          throw new Error("Adresse e-mail invalide.");
    }
        if (Number(form.id_role) === 5 && payload.enfants.length === 0) throw new Error("Associez au moins un élève existant à ce parent.");
        if (editing) Object.assign(payload, { id_role: Number(form.id_role), id_eleve: form.id_eleve || null, id_professeur: form.id_professeur || null, id_parent: form.id_parent || null });
        const response = editing ? await api.put(`/utilisateurs/${editing.id}`, payload) : await api.post("/utilisateurs", payload);
        if (response.data?.success !== true) throw new Error(response.data?.message || "Enregistrement impossible.");
        await loadUsers(); setFormOpen(false); setEditing(null); return;
      } catch (err) { setError(err.message || "Impossible d’enregistrer le compte."); return; }
    }
    const email = (form.email || "").trim().toLocaleLowerCase("fr"); const duplicate = email !== "" && users.some((user) =>(user.email || "").toLocaleLowerCase("fr") === email && user.id !== editing?.id);
    if (duplicate) { setError("Un compte utilise déjà cette adresse e-mail."); return; }
    const normalized = { ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), students: form.role === "Parent" ? form.students.trim() : "" };
    setUsers((list) => editing ? list.map((user) => user.id === editing.id ? { ...normalized, id: editing.id } : user) : [{ ...normalized, id: `USR-${Date.now()}` }, ...list]);
    setFormOpen(false); setEditing(null);
  }

  async function createStudentProfile(user) {
    setApiError("");
    if (!user.firstName?.trim() || !user.lastName?.trim()) {
      setApiError("Renseignez le nom et le prénom de cet élève avant de créer son profil.");
      return;
    }
    try {
      const response = await api.put(`/utilisateurs/${user.id}`, {
        nom: user.lastName.trim(), prenom: user.firstName.trim(), email: user.email || "",
        telephone: user.phone || "", id_role: 4, id_eleve: null,
        id_professeur: null, id_parent: null, enfants: [],
      });
      if (response.data?.success !== true) throw new Error(response.data?.message || "Création du profil élève impossible.");
      await loadUsers();
    } catch (err) { setApiError(err.message || "Création du profil élève impossible."); }
  }

  async function toggleStatus(user) {
    if (mode === "api") {
      const invitationPending = user.statut === "en_attente";
      const action = invitationPending ? "annuler l’invitation de" : user.active ? "désactiver" : "réactiver";
      if (!window.confirm(`Voulez-vous ${action} le compte ${user.email} ?`)) return;
      try {
        const response = invitationPending
          ? await api.delete(`/utilisateurs/${user.id}`)
          : await api.patch(`/utilisateurs/${user.id}`, { statut: user.active ? "desactive" : "actif" });
        if (response.data?.success !== true) throw new Error(response.data?.message || "Modification du compte impossible.");
        await loadUsers();
      } catch (err) { setApiError(err.message || "Impossible de modifier le compte."); }
      return;
    }
    const action = user.active ? "désactiver" : "réactiver";
    if (!window.confirm(`Voulez-vous ${action} le compte de ${user.firstName} ${user.lastName} ?`)) return;
    setUsers((list) => list.map((item) => item.id === user.id ? { ...item, active: !item.active } : item));
  }

  const roleOptions = mode === "api" ? roles.filter((role) => Number(role.id) !== 1) : ["Administrateur", "Enseignant", "Élève", "Parent"].map((libelle) => ({ libelle, id: libelle }));
  return (
    <div className="academic-page users-page">
      <header className="academic-page-header"><div><h1>Gestion des utilisateurs</h1><p>{mode === "api" ? "Comptes chargés depuis la base de données." : "Gérez les comptes de démonstration et leurs profils."}</p></div><button className="academic-primary" type="button" onClick={() => openForm()}><Plus size={16} /> Ajouter un utilisateur</button></header>
      {mode === "mock" ? <div className="users-demo-note" role="note">Ces comptes sont enregistrés uniquement dans ce navigateur.</div> : <div className="users-demo-note" role="note">La création d’un compte envoie une invitation par e-mail. Un compte en attente ne peut pas se connecter avant activation.</div>}
      {apiError && <p className="users-form-error" role="alert">{apiError} <button type="button" onClick={loadUsers}>Réessayer</button></p>}
      <section className="academic-card users-toolbar"><label className="users-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un nom, e-mail ou identifiant" aria-label="Rechercher un utilisateur" /></label><label>Rôle<select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">Tous les rôles</option>{roleOptions.map((role) => <option key={role.id} value={mode === "api" ? role.id : role.libelle}>{role.libelle}</option>)}</select></label><label>Statut<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Tous les statuts</option><option value="true">Actif</option><option value="false">En attente</option></select></label></section>
      <section className="academic-card users-table-card"><div className="users-table-heading"><h2>Comptes de l’établissement</h2><span>{filtered.length} compte(s)</span></div><div className="academic-table-wrap"><table className="academic-table"><thead><tr><th>Identifiant</th><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Profil associé</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{filtered.length ? filtered.map((user) => <tr key={user.id}><td>{user.id}</td><td><strong>{user.firstName} {user.lastName}</strong></td><td>{user.email}</td><td><span className="user-role-pill">{user.role}</span></td><td>{user.students || (Number(user.id_role) === 4 && !user.id_eleve ? "Profil élève manquant" : user.id_professeur ? `Professeur #${user.id_professeur}` : "—")}</td><td><span className={`status-pill ${user.active ? "complete" : "pending"}`}>{user.active ? "Actif" : user.statut === "en_attente" ? "Invitation en attente" : "Désactivé"}</span></td><td><div className="users-actions">{mode === "api" && Number(user.id_role) === 4 && !user.id_eleve && <button type="button" className="academic-link-button" aria-label={`Créer le profil élève de ${user.email}`} title="Créer le profil élève" onClick={() => createStudentProfile(user)}><UserRoundCheck size={16} /></button>}<button type="button" className="academic-link-button" aria-label={`Modifier ${user.email}`} onClick={() => openForm(user)}><Pencil size={16} /></button><button type="button" className="academic-link-button" aria-label={mode === "api" ? user.statut === "en_attente" ? `Annuler l’invitation de ${user.email}` : user.active ? `Désactiver ${user.email}` : `Réactiver ${user.email}` : user.active ? `Désactiver ${user.email}` : `Activer ${user.email}`} title={mode === "api" ? user.statut === "en_attente" ? "Annuler l’invitation" : user.active ? "Désactiver le compte" : "Réactiver le compte" : user.active ? "Désactiver le compte" : "Activer le compte"} onClick={() => toggleStatus(user)}>{user.active ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />}</button></div></td></tr>) : <tr><td colSpan="7" className="academic-empty">Aucun utilisateur ne correspond à ces filtres.</td></tr>}</tbody></table></div></section>
      {formOpen && <div className="user-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}><section className="user-modal academic-card" role="dialog" aria-modal="true" aria-labelledby="user-modal-title"><header><div><h2 id="user-modal-title">{editing ? "Modifier un utilisateur" : "Ajouter un utilisateur"}</h2><p>Complétez les informations du compte.</p></div><button type="button" className="user-modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><X size={19} /></button></header><form onSubmit={saveUser}><div className="users-form-grid"><label>Prénom<input value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} required /></label><label>Nom<input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} required /></label><label> Adresse e-mail <input type="email"value={form.email || ""}onChange={(event) =>setForm({ ...form, email: event.target.value })}required={ mode === "api" ? Number(form.id_role) !== 4  : form.role !== "Élève"}placeholder={(mode === "api" ? Number(form.id_role) === 4 : form.role === "Élève")? "Facultatif"  : "Obligatoire"}/></label><label>Rôle<select value={mode === "api" ? form.id_role : form.role} onChange={(event) => { const role = roleOptions.find((item) => String(mode === "api" ? item.id : item.libelle) === event.target.value); setForm({ ...form, ...(mode === "api" ? { id_role: String(role?.id || ""), id_eleve: "", id_professeur: "" } : { role: event.target.value }) }); }}><option value="">Choisir un rôle</option>{roleOptions.map((role) => <option key={role.id} value={mode === "api" ? role.id : role.libelle}>{role.libelle}</option>)}</select></label>{mode === "api" && Number(form.id_role) === 5 && <label className="users-student-association">Enfant(s) lié(s)<select multiple value={(form.enfants || []).map(String)} onChange={(event) => setForm({ ...form, enfants: [...event.target.selectedOptions].map((option) => option.value) })}>{students.map((person) => <option key={person.id} value={person.id}>{person.prenom} {person.nom} — {person.matricule}</option>)}</select><small>Sélection multiple : Ctrl+clic. Créez un élève avant de lier un parent.</small></label>}</div>{error && <p className="users-form-error" role="alert">{error}</p>}<p className="users-modal-note">{mode === "api" ? Number(form.id_role) === 4 && !form.email.trim() ? "Le profil scolaire sera créé sans compte de connexion." : "Une invitation sera envoyée par e-mail." : "Aucun mot de passe n’est créé dans cette démonstration."}</p><footer><button type="button" className="academic-secondary" onClick={() => setFormOpen(false)}>Annuler</button><button className="academic-primary" type="submit">{editing ? "Enregistrer" : "Créer le compte"}</button></footer></form></section></div>}
    </div>
  );
}

export default UsersPage;
