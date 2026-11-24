import { useEffect, useState } from 'react';
import { ShieldCheck, Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { ROLE_LABELS } from '../utils/formatters';

const emptyUser = {
  nom: '',
  prenom: '',
  email: '',
  telephone: '',
  role: 'tresorier',
  password: '',
  actif: true,
};

export default function UtilisateursPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyUser);
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/utilisateurs');
      setUsers(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur de chargement des utilisateurs.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyUser);
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      nom: u.nom,
      prenom: u.prenom,
      email: u.email,
      telephone: u.telephone || '',
      role: u.role,
      password: '',
      actif: Boolean(u.actif),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (editing && !payload.password) delete payload.password;

      if (editing) {
        await api.put(`/utilisateurs/${editing.id}`, payload);
        toast.success('Utilisateur mis à jour.');
      } else {
        await api.post('/utilisateurs', payload);
        toast.success('Utilisateur créé avec succès.');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, "Erreur lors de l'enregistrement."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Supprimer l'utilisateur ${u.prenom} ${u.nom} ?`)) return;
    try {
      await api.delete(`/utilisateurs/${u.id}`);
      toast.success('Utilisateur supprimé.');
      fetchUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de supprimer cet utilisateur.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldCheck size={26} color="#2c7a36" />
            Gestion des Utilisateurs (Trésoriers / Admins)
          </h1>
          <p className="page-subtitle">
            Gérez les comptes d&apos;accès des administrateurs et trésoriers (caissiers) de la coopérative.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} />
          Nouvel Utilisateur
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <ShieldCheck size={18} />
            Équipe de Gestion ({users.length})
          </span>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nom complet</th>
                    <th>Email</th>
                    <th>Téléphone</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 700 }}>
                        {u.prenom} {u.nom}
                      </td>
                      <td>{u.email}</td>
                      <td>{u.telephone || '-'}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.role === 'administrateur' ? 'badge-danger' : 'badge-info'
                          }`}
                        >
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${u.actif ? 'badge-success' : 'badge-secondary'}`}>
                          {u.actif ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => openEdit(u)}
                          >
                            <Pencil size={14} />
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDelete(u)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier l'Utilisateur" : 'Créer un Utilisateur Staff'}
        icon={<ShieldCheck size={18} />}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="userForm" className="btn btn-success" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </>
        }
      >
        <form id="userForm" onSubmit={handleSave}>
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
              <label className="form-label">Téléphone</label>
              <input
                className="form-control"
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Rôle *</label>
              <select
                className="form-select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="tresorier">Trésorier (Caissier)</option>
                <option value="administrateur">Administrateur</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">
                Mot de passe {editing ? '(optionnel)' : '*'}
              </label>
              <input
                type="password"
                className="form-control"
                required={!editing}
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            {editing && (
              <div className="form-group form-grid-full">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.actif}
                    onChange={(e) => setForm({ ...form, actif: e.target.checked })}
                  />
                  <span>Compte actif (autorisé à se connecter)</span>
                </label>
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
