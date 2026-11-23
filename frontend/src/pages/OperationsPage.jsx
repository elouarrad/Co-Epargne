import { useEffect, useState } from 'react';
import { ScrollText, Search, Pencil, Trash2, Printer } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { formatMoney, formatDateTime, getStatusMeta } from '../utils/formatters';

export default function OperationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'administrateur';
  const isStaff = isAdmin || user?.role === 'tresorier';

  const [operations, setOperations] = useState([]);
  const [summary, setSummary] = useState({ total_depots: 0, total_retraits: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');

  const [editingOp, setEditingOp] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchOperations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/operations', {
        params: {
          search: search || undefined,
          type: type || undefined,
          date_debut: dateDebut || undefined,
          date_fin: dateFin || undefined,
        },
      });
      setOperations(data.data || []);
      setSummary(data.summary || { total_depots: 0, total_retraits: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur de chargement du journal.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchOperations, 220);
    return () => clearTimeout(t);
  }, [search, type, dateDebut, dateFin]);

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/operations/${editingOp.id}`, { description: editDescription });
      toast.success('Description mise à jour.');
      setEditingOp(null);
      fetchOperations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors de la modification.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (op) => {
    if (
      !window.confirm(
        `Annuler et supprimer l'opération ${op.reference} (${formatMoney(op.montant)}) ? Le solde du compte sera ajusté automatiquement.`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/operations/${op.id}`);
      toast.success('Opération annulée et supprimée.');
      fetchOperations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de supprimer cette opération.'));
    }
  };

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">
            <ScrollText size={26} color="#2c7a36" />
            {isStaff ? 'Journal Global des Opérations' : 'Mes Opérations'}
          </h1>
          <p className="page-subtitle">
            Historique complet des dépôts et retraits avec filtrage multicritères.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => window.print()}>
          <Printer size={17} />
          Imprimer le relevé
        </button>
      </div>

      {/* Summary Cards */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-number" style={{ color: '#2c7a36' }}>
            + {formatMoney(summary.total_depots)}
          </div>
          <div className="stat-label">Total Dépôts (filtré)</div>
        </div>
        <div className="stat-card">
          <div className="stat-number" style={{ color: '#dc2626' }}>
            - {formatMoney(summary.total_retraits)}
          </div>
          <div className="stat-label">Total Retraits (filtré)</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{operations.length}</div>
          <div className="stat-label">Nombre d&apos;opérations</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <ScrollText size={18} />
            Transactions Enregistrées
          </span>
        </div>
        <div className="card-body">
          <div className="toolbar no-print">
            <div className="search-box">
              <Search size={17} />
              <input
                className="form-control"
                placeholder="Rechercher par référence, compte, membre ou description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 155 }}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">Tous types</option>
              <option value="depot">Dépôts</option>
              <option value="retrait">Retraits</option>
            </select>
            <input
              type="date"
              className="form-control"
              style={{ width: 160 }}
              value={dateDebut}
              onChange={(e) => setDateDebut(e.target.value)}
              title="Date de début"
            />
            <input
              type="date"
              className="form-control"
              style={{ width: 160 }}
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
              title="Date de fin"
            />
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : operations.length === 0 ? (
            <div className="empty-state">Aucune opération ne correspond à vos filtres.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Référence</th>
                    {isStaff && <th>Membre</th>}
                    <th>N° Compte</th>
                    <th>Type</th>
                    <th>Montant</th>
                    <th>Solde après</th>
                    <th>Date</th>
                    <th>Description</th>
                    {isStaff && <th className="no-print">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {operations.map((op) => {
                    const meta = getStatusMeta(op.type);
                    const mUser = op.compte_epargne?.membre?.user;
                    return (
                      <tr key={op.id}>
                        <td style={{ fontWeight: 600 }}>{op.reference}</td>
                        {isStaff && (
                          <td>{mUser ? `${mUser.prenom} ${mUser.nom}` : '-'}</td>
                        )}
                        <td>{op.compte_epargne?.numero_compte || '-'}</td>
                        <td>
                          <span className={`badge ${meta.className}`}>{meta.label}</span>
                        </td>
                        <td
                          className="tabular-nums"
                          style={{
                            fontWeight: 700,
                            color: op.type === 'depot' ? '#2c7a36' : '#dc2626',
                          }}
                        >
                          {op.type === 'depot' ? '+' : '-'} {formatMoney(op.montant)}
                        </td>
                        <td className="tabular-nums">{formatMoney(op.solde_apres)}</td>
                        <td>{formatDateTime(op.date_operation)}</td>
                        <td>{op.description || '-'}</td>
                        {isStaff && (
                          <td className="no-print">
                            <div className="actions-cell">
                              <button
                                type="button"
                                className="btn btn-outline-success btn-sm"
                                title="Modifier la description"
                                onClick={() => {
                                  setEditingOp(op);
                                  setEditDescription(op.description || '');
                                }}
                              >
                                <Pencil size={14} />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm"
                                  title="Annuler & Supprimer"
                                  onClick={() => handleDelete(op)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Description Modal */}
      <Modal
        isOpen={Boolean(editingOp)}
        onClose={() => setEditingOp(null)}
        title={`Modifier l'opération ${editingOp?.reference || ''}`}
        icon={<Pencil size={18} />}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditingOp(null)}>
              Annuler
            </button>
            <button type="submit" form="editOpForm" className="btn btn-success" disabled={saving}>
              {saving ? 'Mise à jour...' : 'Enregistrer'}
            </button>
          </>
        }
      >
        <form id="editOpForm" onSubmit={handleEditSave}>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              required
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
