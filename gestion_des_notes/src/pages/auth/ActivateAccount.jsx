import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../services/api.js";
import "../../styles/auth.css";

function ActivateAccount() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [message, setMessage] = useState("");
  const [activated, setActivated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirmation = String(form.get("confirmation") || "");
    if (!token) { setMessage("Le lien d’activation est incomplet. Ouvre le lien reçu par e-mail."); return; }
    if (password !== confirmation) { setMessage("Les deux mots de passe ne correspondent pas."); return; }
    if (password.length < 8 || password.length > 128) { setMessage("Le mot de passe doit contenir entre 8 et 128 caractères."); return; }

    setSubmitting(true);
    try {
      const response = await api.post("/activation-compte", { token, mot_de_passe: password });
      if (response.data?.success !== true) throw new Error(response.data?.message || "L’activation du compte a échoué.");
      setActivated(true);
      setMessage("Compte activé. Tu peux maintenant te connecter avec l’adresse de cette invitation et le mot de passe choisi.");
    } catch (error) {
      setMessage(error.message || "Impossible d’activer le compte. Le lien a peut-être expiré ou a déjà été utilisé.");
    } finally { setSubmitting(false); }
  };

  return (
    <main className="auth-page auth-recovery-page">
      <section className="auth-card auth-recovery-card" aria-labelledby="activation-title">
        <Link className="auth-brand" to="/login"><img src="/logo.png" alt="EduManager" /></Link>
        <h1 id="activation-title">Activer mon compte</h1>
        {activated ? <><p className="auth-message" role="status">{message}</p><Link className="auth-submit auth-submit-link" to="/login">Aller à la connexion</Link></> : <>
          <p>Choisis le mot de passe qui servira à te connecter à EduManager.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="activation-password">Nouveau mot de passe</label>
            <input id="activation-password" name="password" type="password" minLength="8" maxLength="128" autoComplete="new-password" required />
            <label htmlFor="activation-confirmation">Confirmer le mot de passe</label>
            <input id="activation-confirmation" name="confirmation" type="password" minLength="8" maxLength="128" autoComplete="new-password" required />
            <button className="auth-submit" type="submit" disabled={submitting || !token}>{submitting ? "Activation…" : "Activer mon compte"}</button>
            {message && <p className="auth-message" role="alert">{message}</p>}
          </form>
          {!token && <p className="auth-footnote">Le lien doit contenir un jeton d’activation valide.</p>}
        </>}
      </section>
    </main>
  );
}

export default ActivateAccount;
