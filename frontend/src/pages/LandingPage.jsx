import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  HandCoins,
  MapPin,
  Phone,
  Mail,
  Users,
  Send,
  LogIn,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const [coop, setCoop] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    nom_demandeur: '',
    prenom_demandeur: '',
    cin: '',
    email: '',
    telephone: '',
    adresse: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    api
      .get('/cooperative')
      .then(({ data }) => {
        setCoop(data.cooperative);
        setStats(data.stats);
      })
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSubmittedMsg('');
    try {
      const { data } = await api.post('/demandes-adhesion', form);
      setSubmittedMsg(data.message || "Votre demande d'adhésion a été enregistrée avec succès !");
      setForm({
        nom_demandeur: '',
        prenom_demandeur: '',
        cin: '',
        email: '',
        telephone: '',
        adresse: '',
        message: '',
      });
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Impossible d'envoyer votre demande."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f7f9fa' }}>
      {/* Top Navbar */}
      <nav className="public-nav">
        <Link to="/" className="navbar-brand">
          <span>Co-Épargne</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <a href="#adhesion" className="btn-nav-logout">
            Adhérer
          </a>
          {user ? (
            <Link
              to="/dashboard"
              className="btn"
              style={{
                background: '#fff',
                color: '#2c7a36',
                padding: '6px 13px',
                fontSize: '0.82rem',
                borderRadius: 7,
              }}
            >
              Mon espace
              <ArrowRight size={15} />
            </Link>
          ) : (
            <Link to="/login" className="btn-nav-logout">
              <LogIn size={15} />
              Connexion
            </Link>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-inner">
          <div>
            <h1 className="hero-title">Co-Épargne</h1>
            <p className="hero-desc">
              {coop?.description ||
                "Coopérative d'épargne solidaire permettant aux membres de gérer leurs dépôts, retraits et prêts internes en toute transparence et sécurité."}
            </p>
            <div className="hero-actions">
              <a href="#adhesion" className="btn hero-btn-white">
                <Send size={15} />
                Demander mon adhésion
              </a>
              <a
                href={coop?.email ? `mailto:${coop.email}` : '#adhesion'}
                className="btn hero-btn-contact"
              >
                <Send size={15} />
                Contact us
              </a>
            </div>
          </div>

          <div className="hero-info-card">
            <h3 className="hero-info-title">Informations de la Coopérative</h3>
            {loading ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Chargement...</p>
            ) : (
              <div className="hero-info-list">
                <div className="hero-info-row">
                  <MapPin size={16} className="hero-info-icon" />
                  <div>
                    <div className="hero-info-label">Adresse</div>
                    <div className="hero-info-value">{coop?.adresse || 'Agadir, Maroc'}</div>
                  </div>
                </div>
                <div className="hero-info-row">
                  <Phone size={16} className="hero-info-icon" />
                  <div>
                    <div className="hero-info-label">Téléphone</div>
                    <div className="hero-info-value">{coop?.telephone || '+212 5 28 00 00 00'}</div>
                  </div>
                </div>
                {coop?.email && (
                  <div className="hero-info-row">
                    <Mail size={16} className="hero-info-icon" />
                    <div>
                      <div className="hero-info-label">Email</div>
                      <div className="hero-info-value">{coop.email}</div>
                    </div>
                  </div>
                )}
                <div className="hero-info-stats">
                  <div>
                    <div className="hero-stat-value">{stats?.membres_actifs ?? 0}+</div>
                    <div className="hero-stat-label">Membres actifs</div>
                  </div>
                  <div>
                    <div className="hero-stat-value hero-stat-value-lime">
                      +{stats?.comptes_actifs ?? 0}
                    </div>
                    <div className="hero-stat-label">Comptes d&apos;épargne</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Services & Adhesion Section */}
      <section className="public-container">
        <div className="public-services-header">
          <h2>Nos Services aux Membres</h2>
          <p>Une gestion transparente, moderne et sécurisée de votre épargne coopérative.</p>
        </div>

        <div className="public-services-grid">
          <div className="public-service-card">
            <div className="stat-icon-wrap">
              <Wallet size={24} />
            </div>
            <h3>Compte d&apos;Épargne Individuel</h3>
            <p>
              Chaque membre dispose d&apos;un compte d&apos;épargne nominatif avec suivi en direct
              du solde et de chaque opération.
            </p>
          </div>
          <div className="public-service-card">
            <div className="stat-icon-wrap">
              <Users size={24} />
            </div>
            <h3>Dépôts &amp; Retraits Traçables</h3>
            <p>
              Toutes les opérations enregistrées par nos trésoriers sont horodatées, vérifiées et
              consultables dans le journal.
            </p>
          </div>
          <div className="public-service-card">
            <div className="stat-icon-wrap">
              <HandCoins size={24} />
            </div>
            <h3>Prêts Internes Solidaires</h3>
            <p>
              Soumettez vos demandes de prêts internes solidaires sans intérêt et suivez
              l&apos;avancement de vos remboursements.
            </p>
          </div>
        </div>

        {/* Adhesion Request Form (Visiteur Use Case) */}
        <div id="adhesion" className="card public-adhesion-card">
          <div className="card-header">
            <span className="card-header-title">
              <Send size={16} />
              Envoyer une Demande d&apos;Adhésion
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, opacity: 0.92 }}>
              Espace Visiteur
            </span>
          </div>
          <div className="card-body">
            <p style={{ color: '#64748b', marginBottom: 22, fontSize: '0.88rem' }}>
              Remplissez ce formulaire pour rejoindre la coopérative. Un administrateur examinera
              votre demande et activera votre compte d&apos;épargne.
            </p>

            {submittedMsg && (
              <div className="alert alert-success">
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{submittedMsg}</span>
              </div>
            )}
            {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Nom *</label>
                  <input
                    className="form-control"
                    required
                    value={form.nom_demandeur}
                    onChange={(e) => setForm({ ...form, nom_demandeur: e.target.value })}
                    placeholder="Ex: El Amrani"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prénom *</label>
                  <input
                    className="form-control"
                    required
                    value={form.prenom_demandeur}
                    onChange={(e) => setForm({ ...form, prenom_demandeur: e.target.value })}
                    placeholder="Ex: Youssef"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CIN *</label>
                  <input
                    className="form-control"
                    required
                    value={form.cin}
                    onChange={(e) => setForm({ ...form, cin: e.target.value })}
                    placeholder="Ex: JC123456"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Téléphone *</label>
                  <input
                    className="form-control"
                    required
                    value={form.telephone}
                    onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                    placeholder="Ex: +212 6 12 34 56 78"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Ex: youssef@exemple.ma"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Adresse</label>
                  <input
                    className="form-control"
                    value={form.adresse}
                    onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                    placeholder="Quartier, Ville"
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Motif / Message (optionnel)</label>
                  <textarea
                    className="form-control"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Précisez votre motivation ou vos objectifs d'épargne..."
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginTop: 12,
                }}
              >
                <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                  Vous souhaitez créer directement un compte ?{' '}
                  <Link to="/register" style={{ color: '#2c7a36', fontWeight: 700 }}>
                    Inscription rapide
                  </Link>
                </span>
                <button
                  type="submit"
                  className="btn btn-gradient"
                  style={{ padding: '11px 22px', fontSize: '0.9rem', borderRadius: 9 }}
                  disabled={submitting}
                >
                  <Send size={16} />
                  {submitting ? 'Envoi en cours...' : 'Envoyer la demande'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <footer
        style={{
          textAlign: 'center',
          padding: '22px 16px',
          color: '#64748b',
          fontSize: '0.84rem',
          borderTop: '1px solid #e8edf2',
          background: '#fff',
        }}
      >
        © {new Date().getFullYear()} {coop?.nom || 'Co-Épargne'} - Gestion de Coopérative
      </footer>
    </div>
  );
}
