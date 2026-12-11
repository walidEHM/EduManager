import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/acceuil.css";

// Si votre route de connexion n'est pas "/connexion", changez-la ici
const LIEN_CONNEXION = "/login";

const SERVICES = [
  {
    picto: "✎",
    titre: "Saisie des notes",
    texte: "Les enseignants enregistrent les notes par type d'évaluation : devoir, interrogation, composition.",
  },
  {
    picto: "⚖",
    titre: "Matières et coefficients",
    texte: "Chaque classe et chaque série a ses propres matières et coefficients, par semestre ou par trimestre.",
  },
  {
    picto: "✔",
    titre: "Validation et délibération",
    texte: "Les notes passent par des instances de validation avant la délibération, avec le calcul automatique des moyennes.",
  },
  {
    picto: "▤",
    titre: "Bulletins et statistiques",
    texte: "Éditez les bulletins semestriels, trimestriels ou annuels, et consultez les statistiques de chaque classe.",
  },
  {
    picto: "✉",
    titre: "Notifications",
    texte: "Les parents et les élèves sont prévenus par mail dès que de nouveaux résultats sont publiés.",
  },
];

const PROFILS = [
  { titre: "Enseignants", texte: "Saisissez vos notes et suivez les moyennes de vos classes." },
  { titre: "Administration", texte: "Paramétrez les classes, validez les notes et organisez les délibérations." },
  { titre: "Élèves et parents", texte: "Consultez les résultats et téléchargez les bulletins." },
];

export default function Accueil() {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const fermerMenu = () => setMenuOuvert(false);

  return (
    <div className="accueil">
      <header className="navbar">
        <a href="#accueil" className="logo">
          <span className="logo-marque" aria-hidden="true">E</span>
          EduManager
        </a>
        <button
          className="burger"
          aria-expanded={menuOuvert}
          aria-controls="menu"
          onClick={() => setMenuOuvert(!menuOuvert)}
        >
          Menu
        </button>
        <nav aria-label="Navigation principale">
          <ul className={`menu ${menuOuvert ? "ouvert" : ""}`} id="menu">
            <li><a href="#accueil" onClick={fermerMenu}>Accueil</a></li>
            <li><a href="#services" onClick={fermerMenu}>Services</a></li>
            <li><a href="#profils" onClick={fermerMenu}>Qui l'utilise</a></li>
            <li><a href="#contact" onClick={fermerMenu}>Contact</a></li>
            <li><Link to={LIEN_CONNEXION} className="btn-connexion">Se connecter</Link></li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="hero" id="accueil">
          <div className="hero-contenu">
            <h1>Bienvenue sur la plateforme de gestion des notes</h1>
            <p>
              Saisissez, validez et consultez les notes de votre établissement au même
              endroit, du premier devoir jusqu'au bulletin final.
            </p>
            <div className="hero-actions">
              <Link to={LIEN_CONNEXION} className="btn btn-plein">Se connecter</Link>
              <a href="#services" className="btn btn-contour">Découvrir les services</a>
            </div>
          </div>
        </section>

        <section id="services">
          <div className="conteneur services-grille">
            <div className="services-titre">
              <h2>Tout le suivi des notes, sans papier</h2>
              <p className="intro">Le module de gestion des notes couvre chaque étape de l'année scolaire.</p>
            </div>
            <ul className="services-liste">
              {SERVICES.map((s) => (
                <li key={s.titre}>
                  <span className="picto" aria-hidden="true">{s.picto}</span>
                  <div>
                    <h3>{s.titre}</h3>
                    <p>{s.texte}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="profils" id="profils">
          <div className="conteneur">
            <h2>Un espace pour chaque rôle</h2>
            <div className="profils-ligne">
              {PROFILS.map((p) => (
                <div className="profil" key={p.titre}>
                  <h3>{p.titre}</h3>
                  <p>{p.texte}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="appel">
          <div className="conteneur">
            <h2>Prêt à consulter vos notes ?</h2>
            <p className="intro">Connectez-vous avec les identifiants fournis par votre établissement.</p>
            <Link to={LIEN_CONNEXION} className="btn btn-plein">Se connecter</Link>
          </div>
        </section>
      </main>

      <footer id="contact">
        <div className="pied">
          <div>
            <p><strong>EduManager</strong></p>
            <p>Plateforme de gestion des établissements scolaires</p>
          </div>
          <div>
            <p>Une question ? Contactez l'administration de votre établissement.</p>
            <p><a href="mailto:contact@exemple.com">contact@exemple.com</a></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
