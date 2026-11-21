import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    cin: '',
    telephone: '',
    adresse: '',
    email: '',
    password: '',
    password_confirmation: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password_confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, "Erreur lors de l'inscription."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card auth-card-wide">
        <div className="auth-logo">
          <h1>Co-Épargne</h1>
          <p>Inscription Membre &amp; Ouverture de Compte d&apos;Épargne</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nom *</label>
              <input
                className="form-control"
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="Ex: Benali"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Prénom *</label>
              <input
                className="form-control"
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                placeholder="Ex: Salma"
              />
            </div>
            <div className="form-group">
              <label className="form-label">CIN *</label>
              <input
                className="form-control"
                required
                value={form.cin}
                onChange={(e) => setForm({ ...form, cin: e.target.value })}
                placeholder="Ex: JB987654"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Téléphone *</label>
              <input
                className="form-control"
                required
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                placeholder="Ex: +212 6 00 00 00 00"
              />
            </div>
            <div className="form-group form-grid-full">
              <label className="form-label">Adresse *</label>
              <input
                className="form-control"
                required
                value={form.adresse}
                onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                placeholder="Ex: Avenue Hassan II, Agadir"
              />
            </div>
            <div className="form-group form-grid-full">
              <label className="form-label">Adresse e-mail *</label>
              <input
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="salma.benali@exemple.ma"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mot de passe *</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 caractères"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirmer le mot de passe *</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={6}
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                placeholder="Retapez le mot de passe"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-gradient btn-lg"
            style={{ width: '100%', marginTop: 8 }}
            disabled={loading}
          >
            <UserPlus size={18} />
            {loading ? 'Création du compte...' : "S'inscrire"}
          </button>
        </form>

        <div
          style={{
            marginTop: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.88rem',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#6b7280' }}>
            <ArrowLeft size={15} />
            Retour à l&apos;accueil
          </Link>
          <span>
            Déjà membre ?{' '}
            <Link to="/login" style={{ color: '#2c7a36', fontWeight: 600 }}>
              Se connecter
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
