import { useState } from "react";
import { Link } from "react-router-dom";
import { useDataMode } from "../../services/dataMode.js";
import { Eye, EyeOff } from "lucide-react";
import "../../styles/auth.css";

function Login() {
  const dataMode = useDataMode();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  function handleSubmit(event) {
    event.preventDefault();
    setMessage(dataMode === "mock" ? "Mode fictif : formulaire prêt pour la démonstration." : "Route API de connexion à définir ; aucune requête envoyée.");
  }

  return (
    <main className="auth-page auth-login-page">
      <section className="auth-showcase" aria-label="EduManager">
        <img className="auth-logo-light" src="/logo-light.png" alt="EduManager — Gestion intelligente des notes" />
        <img className="auth-illustration" src="/students-illustration.png" alt="Deux élèves avec leurs cahiers" />
        <p>La gestion intelligente de<br /> votre établissement.</p>
      </section>
      <section className="auth-panel">
      <section className="auth-card" aria-labelledby="login-title">
        <header className="auth-header">
          <img className="auth-mobile-logo" src="/logo.png" alt="EduManager — Gestion intelligente des notes" />
          <h1 id="login-title">Bienvenue sur EduManager</h1>
          <p>Connectez-vous pour accéder à votre espace</p>
        </header>

        <form onSubmit={handleSubmit}>
          <label htmlFor="identifier">Adresse e-mail</label>
          <input
            id="identifier"
            name="identifier"
            type="email"
            placeholder="exemple@ecole.com"
            autoComplete="username"
            required
          />

          <label htmlFor="password">Mot de passe</label>
          <div className="auth-password-field"><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required /><button className="auth-icon-button" type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>

          <div className="auth-options">
            <label>
              <input type="checkbox" name="rememberMe" />
              Se souvenir de moi
            </label>

            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
          </div>

          <button className="auth-submit" type="submit">Se connecter</button>
          <p className="auth-footnote">Mode actuel : {dataMode === "mock" ? "démonstration" : "API"}. Le choix se modifie dans Paramètres &gt; Données et intégration.</p>
          {message && <p className="auth-message" role="status">{message}</p>}
        </form>
        <p className="auth-footnote">Gestion intelligente des notes</p>
      </section>
      </section>
    </main>
  );
}

export default Login;
