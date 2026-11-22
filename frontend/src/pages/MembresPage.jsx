import { useEffect, useState } from 'react';
import { Users, Plus, Search, Pencil, Trash2, Eye, Wallet } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { formatMoney, formatDate, getStatusMeta } from '../utils/formatters';

const emptyForm = {
  nom: '',
  prenom: '',
  email: '',
  password: '',
  cin: '',
  telephone: '',
  adresse: '',
  date_adhesion: new Date().toISOString().slice(0, 10),
  solde_initial: '0',
  statut: 'actif',
};

export default function MembresPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'administrateur';

  const [membres, setMembres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [detailMembre, setDetailMembre] = useState(null);

  const fetchMembres = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/membres', {
        params: { search: search || undefined, statut: statutFilter || undefined },
      });
      setMembres(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur de chargement des membres.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchMembres, 220);
    return () => clearTimeout(t);
  }, [search, statutFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      nom: m.user?.nom || '',
      prenom: m.user?.prenom || '',
      email: m.user?.email || '',
      password: '',
      cin: m.cin || '',
      telephone: m.telephone || '',
      adresse: m.adresse || '',
      date_adhesion: m.date_adhesion ? m.date_adhesion.slice(0, 10) : '',
      solde_initial: '0',
      statut: m.statut || 'actif',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        delete payload.solde_initial;
        await api.put(`/membres/${editing.id}`, payload);
        toast.success('Membre mis à jour avec succès.');
      } else {
        await api.post('/membres', {
          ...form,
          solde_initial: Number(form.solde_initial || 0),
        });
        toast.success("Membre et compte d'épargne créés avec succès.");
      }
      setModalOpen(false);
      fetchMembres();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de sauvegarder le membre.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m) => {
    if (!window.confirm(`Supprimer définitivement le membre ${m.user?.prenom} ${m.user?.nom} et son compte ?`)) {
      return;
    }
    try {
      await api.delete(`/membres/${m.id}`);
      toast.success('Membre supprimé avec succès.');
      fetchMembres();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors de la suppression.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Users size={26} color="#2c7a36" />
            Gestion des Membres
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Créer, consulter, modifier et supprimer les membres de la coopérative."
              : "Consulter les membres et les soldes de leurs comptes d'épargne."}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={18} />
            Nouveau Membre
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <Users size={18} />
            Liste des Membres ({membres.length})
          </span>
        </div>
        <div className="card-body">
          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                className="form-control"
                placeholder="Rechercher par nom, prénom, CIN, email ou N° compte..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 180 }}
              value={statutFilter}
              onChange={(e) => setStatutFilter(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="actif">Actif</option>
              <option value="suspendu">Suspendu</option>
              <option value="inactif">Inactif</option>
            </select>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : membres.length === 0 ? (
            <div className="empty-state">Aucun membre trouvé.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Membre</th>
                    <th>CIN</th>
                    <th>Contact</th>
                    <th>N° Compte</th>
                    <th>Solde</th>
                    <th>Adhésion</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {membres.map((m) => {
                    const meta = getStatusMeta(m.statut);
                    return (
                      <tr key={m.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>
                            {m.user?.prenom} {m.user?.nom}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            {m.user?.email}
                          </div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{m.cin}</td>
                        <td>{m.telephone}</td>
                        <td>
                          <span className="badge badge-info">
                            {m.compte_epargne?.numero_compte || '-'}
                          </span>
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 700, color: '#2c7a36' }}>
                          {formatMoney(m.compte_epargne?.solde)}
                        </td>
                        <td>{formatDate(m.date_adhesion)}</td>
                        <td>
                          <span className={`badge ${meta.className}`}>{meta.label}</span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              title="Voir détails"
                              onClick={() => setDetailMembre(m)}
                            >
                              <Eye size={15} />
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-outline-success btn-sm"
                                  title="Modifier"
                                  onClick={() => openEdit(m)}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm"
                                  title="Supprimer"
                                  onClick={() => handleDelete(m)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le Membre' : 'Ajouter un Nouveau Membre'}
        icon={<Users size={18} />}
        large
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="membreForm" className="btn btn-success" disabled={saving}>
              {saving ? 'Enregistrement...' : editing ? 'Enregistrer' : 'Créer le Membre'}
            </button>
          </>
        }
      >
        <form id="membreForm" onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nom *</label>
              <input
                className="form-control"
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Prénom *</label>
              <input
                className="form-control"
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">CIN *</label>
              <input
                className="form-control"
                required
                value={form.cin}
                onChange={(e) => setForm({ ...form, cin: e.target.value })}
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
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                Mot de passe {editing ? '(laisser vide pour conserver)' : '*'}
              </label>
              <input
                type="password"
                className="form-control"
                required={!editing}
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editing ? 'Optionnel' : 'Minimum 6 caractères'}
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
            <div className="form-group">
              <label className="form-label">Date d&apos;adhésion</label>
              <input
                type="date"
                className="form-control"
                value={form.date_adhesion}
                onChange={(e) => setForm({ ...form, date_adhesion: e.target.value })}
              />
            </div>
            {editing ? (
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select
                  className="form-select"
                  value={form.statut}
                  onChange={(e) => setForm({ ...form, statut: e.target.value })}
                >
                  <option value="actif">Actif</option>
                  <option value="suspendu">Suspendu</option>
                  <option value="inactif">Inactif</option>
                </select>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Dépôt initial (DH)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control"
                  value={form.solde_initial}
                  onChange={(e) => setForm({ ...form, solde_initial: e.target.value })}
                />
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Member Details Modal */}
      <Modal
        isOpen={Boolean(detailMembre)}
        onClose={() => setDetailMembre(null)}
        title="Fiche Membre"
        icon={<Wallet size={18} />}
        footer={
          <button type="button" className="btn btn-outline" onClick={() => setDetailMembre(null)}>
            Fermer
          </button>
        }
      >
        {detailMembre && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="balance-banner" style={{ marginBottom: 4, padding: '18px 20px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                  {detailMembre.compte_epargne?.numero_compte}
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>
                  {formatMoney(detailMembre.compte_epargne?.solde)}
                </div>
              </div>
              <span className={`badge ${getStatusMeta(detailMembre.compte_epargne?.statut).className}`}>
                {getStatusMeta(detailMembre.compte_epargne?.statut).label}
              </span>
            </div>
            <div className="form-grid" style={{ fontSize: '0.92rem' }}>
              <div>
                <strong>Nom complet :</strong>
                <div>
                  {detailMembre.user?.prenom} {detailMembre.user?.nom}
                </div>
              </div>
              <div>
                <strong>CIN :</strong>
                <div>{detailMembre.cin}</div>
              </div>
              <div>
                <strong>Email :</strong>
                <div>{detailMembre.user?.email}</div>
              </div>
              <div>
                <strong>Téléphone :</strong>
                <div>{detailMembre.telephone}</div>
              </div>
              <div className="form-grid-full">
                <strong>Adresse :</strong>
                <div>{detailMembre.adresse}</div>
              </div>
              <div>
                <strong>Date d&apos;adhésion :</strong>
                <div>{formatDate(detailMembre.date_adhesion)}</div>
              </div>
              <div>
                <strong>Date d&apos;ouverture compte :</strong>
                <div>{formatDate(detailMembre.compte_epargne?.date_ouverture)}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
