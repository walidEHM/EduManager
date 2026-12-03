import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Mail } from "lucide-react";
import "../../styles/auth.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [resendNotice, setResendNotice] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    // Interface de démonstration : l’envoi réel attend la connexion au backend.
    setSent(true);
  }

  return (
    <main className="auth-page auth-recovery-page">
      <section className="auth-card auth-recovery-card" aria-live="polite">
        <Link className="auth-brand" to="/login" aria-label="EduManager, retour à la connexion"><img src="/logo.png" alt="EduManager" /></Link>
        {sent ? (
          <>
            <div className="auth-success-icon"><Check size={36} /></div>
            <h1>Vérifiez votre boîte mail</h1>
            <p>Si cette adresse correspond à un compte EduManager, vous recevrez les instructions de réinitialisation.</p>
            <p className="auth-prototype-note">Aucun e-mail ne sera envoyé tant que le service d’authentification ne sera pas connecté.</p>
            <Link className="auth-submit auth-submit-link" to="/login">Retour à la connexion</Link>
            <p className="auth-resend">Vous n’avez rien reçu ? <button type="button" onClick={() => setResendNotice(true)}>Renvoyer le mail</button></p>
            {resendNotice && <p className="auth-message" role="status">Le renvoi sera activé lorsque le service d’e-mail sera connecté.</p>}
          </>
        ) : (
          <>
            <h1>Mot de passe oublié ?</h1>
            <p>Pas d’inquiétude. Nous allons vous aider à récupérer votre compte.</p>
            <form onSubmit={handleSubmit}>
              <label htmlFor="email">Adresse e-mail</label>
              <div className="auth-input-icon"><input id="email" name="email" type="email" autoComplete="email" placeholder="Entrez votre adresse e-mail" value={email} onChange={(event) => setEmail(event.target.value)} required /><Mail size={18} aria-hidden="true" /></div>
              <button className="auth-submit" type="submit">Envoyer le lien de réinitialisation</button>
            </form>
            <Link className="auth-back-link" to="/login"><ArrowLeft size={16} /> Retour à la connexion</Link>
          </>
        )}
      </section>
    </main>
  );
}

export default ForgotPassword;
