import { useMemo, useState } from "react";
import { Plus, Search, Pencil, UserRoundCheck, UserRoundX, X } from "lucide-react";
import { useStoredCollection } from "../utils/useStoredCollection.js";
import "../styles/users.css";

const initialUsers = [
  { id: "USR-001", firstName: "Robert", lastName: "Dupont", email: "robert.dupont@edumanager.fr", role: "Administrateur", active: true, students: "" },
  { id: "USR-002", firstName: "Marie", lastName: "Martin", email: "marie.martin@ecole.fr", role: "Enseignant", active: true, students: "" },
  { id: "USR-003", firstName: "Aïcha", lastName: "Mensah", email: "aicha.mensah@eleve.fr", role: "Élève", active: true, students: "" },
  { id: "USR-004", firstName: "Paul", lastName: "Mensah", email: "paul.mensah@parent.fr", role: "Parent", active: true, students: "Aïcha Mensah" },
];

const blankUser = { firstName: "", lastName: "", email: "", role: "Enseignant", active: true, students: "" };

function UsersPage() {
  const [users, setUsers] = useStoredCollection("edumanager.users.v1", initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(blankUser);
  const [error, setError] = useState("");
  const filtered = useMemo(() => users.filter((user) => {
    const haystack = `${user.firstName} ${user.lastName} ${user.email} ${user.id}`.toLocaleLowerCase("fr");
    return haystack.includes(search.toLocaleLowerCase("fr")) && (!roleFilter || user.role === roleFilter) && (!statusFilter || String(user.active) === statusFilter);
  }), [users, search, roleFilter, statusFilter]);

  function openForm(user = null) {
    setEditing(user);
    setFormOpen(true);
    setForm(user ? { ...user } : { ...blankUser });
    setError("");
  }

  function saveUser(event) {
    event.preventDefault();
    const duplicate = users.some((user) => user.email.toLocaleLowerCase("fr") === form.email.trim().toLocaleLowerCase("fr") && user.id !== editing?.id);
    if (duplicate) {
      setError("Un compte utilise déjà cette adresse e-mail.");
      return;
    }
    const normalized = { ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), students: form.role === "Parent" ? form.students.trim() : "" };
    setUsers((list) => editing ? list.map((user) => user.id === editing.id ? { ...normalized, id: editing.id } : user) : [{ ...normalized, id: `USR-${Date.now()}` }, ...list]);
    setFormOpen(false);
    setEditing(null);
  }

  function toggleStatus(user) {
    const nextAction = user.active ? "désactiver" : "réactiver";
    if (!window.confirm(`Voulez-vous ${nextAction} le compte de ${user.firstName} ${user.lastName} ?`)) return;
    setUsers((list) => list.map((item) => item.id === user.id ? { ...item, active: !item.active } : item));
  }

  return (
    <div className="academic-page users-page">
      <header className="academic-page-header"><div><h1>Gestion des utilisateurs</h1><p>Gérez les comptes de démonstration et leurs profils.</p></div><button className="academic-primary" type="button" onClick={() => openForm()}><Plus size={16} /> Ajouter un utilisateur</button></header>
      <div className="users-demo-note" role="note">Ces comptes sont enregistrés uniquement dans ce navigateur. Les mots de passe et les permissions réelles seront gérés par le backend.</div>
      <section className="academic-card users-toolbar"><label className="users-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un nom, e-mail ou identifiant" aria-label="Rechercher un utilisateur" /></label><label>Rôle<select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">Tous les rôles</option>{["Administrateur", "Enseignant", "Élève", "Parent"].map((role) => <option key={role}>{role}</option>)}</select></label><label>Statut<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Tous les statuts</option><option value="true">Actif</option><option value="false">Désactivé</option></select></label></section>
      <section className="academic-card users-table-card"><div className="users-table-heading"><h2>Comptes de l’établissement</h2><span>{filtered.length} compte(s)</span></div><div className="academic-table-wrap"><table className="academic-table"><thead><tr><th>Identifiant</th><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Élève(s) associé(s)</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{filtered.length ? filtered.map((user) => <tr key={user.id}><td>{user.id}</td><td><strong>{user.firstName} {user.lastName}</strong></td><td>{user.email}</td><td><span className="user-role-pill">{user.role}</span></td><td>{user.role === "Parent" ? user.students || "À associer" : "—"}</td><td><span className={`status-pill ${user.active ? "complete" : "pending"}`}>{user.active ? "Actif" : "Désactivé"}</span></td><td><div className="users-actions"><button type="button" className="academic-link-button" aria-label={`Modifier ${user.firstName} ${user.lastName}`} onClick={() => openForm(user)}><Pencil size={16} /></button><button type="button" className="academic-link-button" aria-label={`${user.active ? "Désactiver" : "Activer"} ${user.firstName} ${user.lastName}`} onClick={() => toggleStatus(user)}>{user.active ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />}</button></div></td></tr>) : <tr><td colSpan="7" className="academic-empty">Aucun utilisateur ne correspond à ces filtres.</td></tr>}</tbody></table></div></section>
      {formOpen && <div className="user-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}><section className="user-modal academic-card" role="dialog" aria-modal="true" aria-labelledby="user-modal-title"><header><div><h2 id="user-modal-title">{editing ? "Modifier un utilisateur" : "Ajouter un utilisateur"}</h2><p>Complétez les informations du compte.</p></div><button type="button" className="user-modal-close" aria-label="Fermer" onClick={() => setFormOpen(false)}><X size={19} /></button></header><form onSubmit={saveUser}><div className="users-form-grid"><label>Prénom<input value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} required /></label><label>Nom<input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} required /></label><label>Adresse e-mail<input type="email" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setError(""); }} required /></label><label>Rôle<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option>Administrateur</option><option>Enseignant</option><option>Élève</option><option>Parent</option></select></label>{form.role === "Parent" && <label className="users-student-association">Élève(s) associé(s)<input value={form.students} onChange={(event) => setForm({ ...form, students: event.target.value })} placeholder="Ex. Aïcha Mensah" required /><small>En mode démo, indiquez les noms séparés par des virgules.</small></label>}</div>{error && <p className="users-form-error" role="alert">{error}</p>}<p className="users-modal-note">Aucun mot de passe n’est créé dans cette démonstration.</p><footer><button type="button" className="academic-secondary" onClick={() => setFormOpen(false)}>Annuler</button><button className="academic-primary" type="submit">{editing ? "Enregistrer" : "Créer le compte"}</button></footer></form></section></div>}
    </div>
  );
}

export default UsersPage;
