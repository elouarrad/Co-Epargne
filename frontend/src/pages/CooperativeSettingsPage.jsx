import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../components/Toast';

export default function CooperativeSettingsPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    nom: '',
    adresse: '',
    telephone: '',
    email: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/cooperative')
      .then(({ data }) => {
        if (data.cooperative) {
          setForm({
            nom: data.cooperative.nom || '',
            adresse: data.cooperative.adresse || '',
            telephone: data.cooperative.telephone || '',
            email: data.cooperative.email || '',
            description: data.cooperative.description || '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/cooperative', form);
      toast.success('Informations de la coopérative mises à jour.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors de la mise à jour.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Building2 size={26} color="#2c7a36" />
            Informations de la Coopérative
          </h1>
          <p className="page-subtitle">
            Ces informations sont affichées publiquement aux visiteurs sur la page d&apos;accueil.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 760 }}>
        <div className="card-header">
          <span className="card-header-title">
            <Building2 size={18} />
            Fiche de la Coopérative
          </span>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group form-grid-full">
                <label className="form-label">Nom de la Coopérative *</label>
                <input
                  className="form-control"
                  required
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Téléphone *</label>
                <input
                  className="form-control"
                  required
                  value={form.telephone}
                  onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email de contact</label>
                <input
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full">
                <label className="form-label">Adresse *</label>
                <input
                  className="form-control"
                  required
                  value={form.adresse}
                  onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-control"
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="submit" className="btn btn-success" disabled={saving}>
                <Save size={17} />
                {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
