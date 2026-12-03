import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, EyeOff, KeyRound } from "lucide-react";
import "../../styles/auth.css";

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const passwordsMatch = password === confirmation;

  function handleSubmit(event) {
    event.preventDefault();
    if (password.length < 8) {
      setMessage("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (!passwordsMatch) {
      setMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setMessage("La réinitialisation sera activée après le raccordement du service d’authentification.");
    setDone(true);
  }

  return (
    <main className="auth-page auth-recovery-page">
      <section className="auth-card auth-recovery-card" aria-labelledby="reset-title">
        <Link className="auth-brand" to="/login" aria-label="EduManager, retour à la connexion"><img src="/logo.png" alt="EduManager" /></Link>
        {done ? <>
          <div className="auth-success-icon"><Check size={36} /></div>
          <h1 id="reset-title">Demande prête</h1>
          <p className="auth-message" role="status">{message}</p>
          <Link className="auth-submit auth-submit-link" to="/login">Retour à la connexion</Link>
        </> : <>
          <div className="auth-reset-icon"><KeyRound size={27} /></div>
          <h1 id="reset-title">Réinitialiser le mot de passe</h1>
          <p>Choisissez un mot de passe d’au moins 8 caractères.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="new-password">Nouveau mot de passe</label>
            <div className="auth-password-field"><input id="new-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); setMessage(""); }} autoComplete="new-password" minLength={8} required /><button className="auth-icon-button" type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            <label htmlFor="confirm-password">Confirmer le mot de passe</label>
            <input id="confirm-password" type="password" value={confirmation} onChange={(event) => { setConfirmation(event.target.value); setMessage(""); }} autoComplete="new-password" required aria-invalid={confirmation.length > 0 && !passwordsMatch} />
            {message && <p className="auth-message" role="alert">{message}</p>}
            <button className="auth-submit" type="submit">Valider le nouveau mot de passe</button>
          </form>
          <Link className="auth-back-link" to="/login">Retour à la connexion</Link>
        </>}
      </section>
    </main>
  );
}

export default ResetPassword;
