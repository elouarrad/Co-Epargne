import { useEffect, useState } from 'react';
import {
  HandCoins,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Banknote,
  Pencil,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { formatMoney, formatDate, getStatusMeta } from '../utils/formatters';

const emptyLoan = {
  membre_id: '',
  montant: '',
  duree_mois: '12',
  motif: '',
};

export default function PretsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = user?.role === 'administrateur' || user?.role === 'tresorier';
  const isAdmin = user?.role === 'administrateur';

  const [prets, setPrets] = useState([]);
  const [membres, setMembres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statut, setStatut] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyLoan);
  const [saving, setSaving] = useState(false);

  const [repayModal, setRepayModal] = useState(null);
  const [repayAmount, setRepayAmount] = useState('');

  const fetchPrets = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/prets', {
        params: { search: search || undefined, statut: statut || undefined },
      });
      setPrets(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors du chargement des prêts.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchPrets, 200);
    return () => clearTimeout(t);
  }, [search, statut]);

  useEffect(() => {
    if (isStaff) {
      api
        .get('/membres', { params: { statut: 'actif' } })
        .then(({ data }) => setMembres(data.data || []))
        .catch(() => {});
    }
  }, [isStaff]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyLoan);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      membre_id: String(p.membre_id),
      montant: String(p.montant),
      duree_mois: String(p.duree_mois),
      motif: p.motif || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        montant: Number(form.montant),
        duree_mois: Number(form.duree_mois),
        motif: form.motif,
      };
      if (isStaff) {
        payload.membre_id = Number(form.membre_id);
      }

      if (editing) {
        await api.put(`/prets/${editing.id}`, payload);
        toast.success('Prêt mis à jour.');
      } else {
        await api.post('/prets', payload);
        toast.success('Demande de prêt enregistrée.');
      }
      setModalOpen(false);
      fetchPrets();
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'enregistrer le prêt."));
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (p) => {
    if (
      !window.confirm(
        `Approuver le prêt ${p.reference} (${formatMoney(p.montant)}) ? Le montant sera crédité sur le compte d'épargne du membre.`
      )
    ) {
      return;
    }
    try {
      await api.post(`/prets/${p.id}/approuver`);
      toast.success('Prêt approuvé et décaissé sur le compte du membre.');
      fetchPrets();
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'approuver ce prêt."));
    }
  };

  const handleReject = async (p) => {
    const commentaire = window.prompt('Motif du refus (optionnel) :');
    if (commentaire === null) return;
    try {
      await api.post(`/prets/${p.id}/refuser`, { commentaire });
      toast.success('Demande de prêt refusée.');
      fetchPrets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de refuser ce prêt.'));
    }
  };

  const handleRepay = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/prets/${repayModal.id}/rembourser`, {
        montant: Number(repayAmount),
      });
      toast.success('Remboursement enregistré avec succès.');
      setRepayModal(null);
      setRepayAmount('');
      fetchPrets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors du remboursement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Supprimer le prêt ${p.reference} ?`)) return;
    try {
      await api.delete(`/prets/${p.id}`);
      toast.success('Prêt supprimé.');
      fetchPrets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de supprimer ce prêt.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <HandCoins size={26} color="#2c7a36" />
            {isStaff ? 'Gestion des Prêts Internes' : 'Mes Prêts Internes'}
          </h1>
          <p className="page-subtitle">
            {isStaff
              ? 'Étudier, approuver, suivre et encaisser les remboursements des prêts internes solidaires.'
              : 'Soumettez une demande de prêt interne sans intérêt et suivez vos remboursements.'}
          </p>
        </div>
        <button type="button" className="btn btn-success" onClick={openCreate}>
          <Plus size={18} />
          {isStaff ? 'Nouveau Prêt' : 'Demander un Prêt'}
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <HandCoins size={18} />
            Liste des Prêts ({prets.length})
          </span>
        </div>
        <div className="card-body">
          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                className="form-control"
                placeholder="Rechercher par référence, motif ou membre..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 175 }}
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="approuve">Approuvé (en cours)</option>
              <option value="rembourse">Remboursé</option>
              <option value="refuse">Refusé</option>
            </select>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : prets.length === 0 ? (
            <div className="empty-state">Aucun prêt interne trouvé.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Référence</th>
                    {isStaff && <th>Membre</th>}
                    <th>Montant</th>
                    <th>Remboursement</th>
                    <th>Durée / Échéance</th>
                    <th>Motif</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {prets.map((p) => {
                    const meta = getStatusMeta(p.statut);
                    const montant = Number(p.montant || 0);
                    const remb = Number(p.montant_rembourse || 0);
                    const pct = montant > 0 ? Math.min(100, Math.round((remb / montant) * 100)) : 0;
                    const reste = Math.max(0, montant - remb);

                    return (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 700 }}>{p.reference}</td>
                        {isStaff && (
                          <td>
                            <div style={{ fontWeight: 600 }}>
                              {p.membre?.user?.prenom} {p.membre?.user?.nom}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                              {p.compte_epargne?.numero_compte}
                            </div>
                          </td>
                        )}
                        <td className="tabular-nums" style={{ fontWeight: 700 }}>
                          {formatMoney(montant)}
                        </td>
                        <td style={{ minWidth: 165 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                            <span className="tabular-nums">{formatMoney(remb)}</span>
                            <strong>{pct}%</strong>
                          </div>
                          <div className="progress-bar-track">
                            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </td>
                        <td>
                          <div>{p.duree_mois} mois</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {p.date_echeance
                              ? `Éch. ${formatDate(p.date_echeance)}`
                              : `Dem. ${formatDate(p.date_demande)}`}
                          </div>
                        </td>
                        <td style={{ maxWidth: 180 }}>{p.motif}</td>
                        <td>
                          <span className={`badge ${meta.className}`}>{meta.label}</span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            {isStaff && p.statut === 'en_attente' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  title="Approuver et décaisser"
                                  onClick={() => handleApprove(p)}
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  title="Refuser"
                                  onClick={() => handleReject(p)}
                                >
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            {isStaff && p.statut === 'approuve' && (
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                title="Enregistrer un remboursement"
                                onClick={() => {
                                  setRepayModal(p);
                                  setRepayAmount(String(reste.toFixed(2)));
                                }}
                              >
                                <Banknote size={14} />
                                Rembourser
                              </button>
                            )}
                            {p.statut === 'en_attente' && (
                              <button
                                type="button"
                                className="btn btn-outline-success btn-sm"
                                title="Modifier"
                                onClick={() => openEdit(p)}
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                            {(isAdmin || p.statut === 'en_attente') && (
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                title="Supprimer"
                                onClick={() => handleDelete(p)}
                              >
                                <Trash2 size={14} />
                              </button>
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

      {/* Create / Edit Loan Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier le Prêt ${editing.reference}` : 'Nouvelle Demande de Prêt Interne'}
        icon={<HandCoins size={18} />}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="loanForm" className="btn btn-success" disabled={saving}>
              {saving ? 'Enregistrement...' : editing ? 'Mettre à jour' : 'Soumettre la demande'}
            </button>
          </>
        }
      >
        <form id="loanForm" onSubmit={handleSave}>
          <div className="form-grid">
            {isStaff && (
              <div className="form-group form-grid-full">
                <label className="form-label">Membre bénéficiaire *</label>
                <select
                  className="form-select"
                  required
                  value={form.membre_id}
                  onChange={(e) => setForm({ ...form, membre_id: e.target.value })}
                >
                  <option value="">-- Sélectionner un membre --</option>
                  {membres.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.user?.prenom} {m.user?.nom} ({m.cin} / {m.compte_epargne?.numero_compte})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Montant souhaité (DH) *</label>
              <input
                type="number"
                min="100"
                step="0.01"
                required
                className="form-control"
                value={form.montant}
                onChange={(e) => setForm({ ...form, montant: e.target.value })}
                placeholder="Ex: 10000"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Durée (en mois) *</label>
              <input
                type="number"
                min="1"
                max="60"
                required
                className="form-control"
                value={form.duree_mois}
                onChange={(e) => setForm({ ...form, duree_mois: e.target.value })}
              />
            </div>

            <div className="form-group form-grid-full">
              <label className="form-label">Motif du prêt *</label>
              <textarea
                className="form-control"
                required
                value={form.motif}
                onChange={(e) => setForm({ ...form, motif: e.target.value })}
                placeholder="Ex: Financement équipement, projet personnel, urgence..."
              />
            </div>
          </div>

          {Number(form.montant) > 0 && Number(form.duree_mois) > 0 && (
            <div className="alert alert-info" style={{ flexDirection: 'column', gap: 4 }}>
              <div>
                Montant total à rembourser (prêt solidaire sans intérêt) :{' '}
                <strong className="tabular-nums">{formatMoney(Number(form.montant))}</strong>
              </div>
              <div style={{ fontSize: '0.84rem' }}>
                Mensualité indicative :{' '}
                <strong className="tabular-nums">
                  {formatMoney(Number(form.montant) / Number(form.duree_mois))} / mois
                </strong>
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Repayment Modal */}
      <Modal
        isOpen={Boolean(repayModal)}
        onClose={() => setRepayModal(null)}
        title={`Enregistrer un Remboursement : ${repayModal?.reference || ''}`}
        icon={<Banknote size={18} />}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setRepayModal(null)}>
              Annuler
            </button>
            <button type="submit" form="repayForm" className="btn btn-success" disabled={saving}>
              {saving ? 'Validation...' : 'Confirmer le paiement'}
            </button>
          </>
        }
      >
        {repayModal && (
          <form id="repayForm" onSubmit={handleRepay}>
            <div className="alert alert-info">
              Reste à rembourser :{' '}
              <strong className="tabular-nums">
                {formatMoney(
                  Math.max(0, Number(repayModal.montant) - Number(repayModal.montant_rembourse))
                )}
              </strong>
            </div>
            <div className="form-group">
              <label className="form-label">Montant encaissé (DH) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                max={Math.max(
                  0.01,
                  Number(repayModal.montant) - Number(repayModal.montant_rembourse)
                )}
                required
                className="form-control"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
              />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
