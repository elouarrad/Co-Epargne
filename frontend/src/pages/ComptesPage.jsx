import { useEffect, useState } from 'react';
import { Wallet, Search, Eye, ScrollText } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { formatMoney, formatDate, formatDateTime, getStatusMeta } from '../utils/formatters';

export default function ComptesPage({ memberOwn = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'administrateur';

  const [comptes, setComptes] = useState([]);
  const [myAccount, setMyAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statut, setStatut] = useState('');

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (memberOwn || user?.role === 'membre') {
        const { data } = await api.get('/mon-compte');
        setMyAccount(data);
      } else {
        const { data } = await api.get('/comptes', {
          params: { search: search || undefined, statut: statut || undefined },
        });
        setComptes(data.data || []);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors du chargement des comptes.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [search, statut, memberOwn]);

  const openDetails = async (compteId) => {
    setDetailLoading(true);
    setSelected({ id: compteId });
    try {
      const { data } = await api.get(`/comptes/${compteId}`);
      setSelected(data.compte);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de charger les détails du compte.'));
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (compte, newStatut) => {
    try {
      await api.put(`/comptes/${compte.id}`, { statut: newStatut });
      toast.success(`Statut du compte ${compte.numero_compte} mis à jour.`);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modifier le statut.'));
    }
  };

  // ==================== MEMBER OWN ACCOUNT VIEW ====================
  if (memberOwn || user?.role === 'membre') {
    if (loading) {
      return (
        <div className="loading-state">
          <div className="spinner" />
        </div>
      );
    }

    const compte = myAccount?.compte;
    const ops = myAccount?.operations || [];
    const statusMeta = getStatusMeta(compte?.statut);

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">
              <Wallet size={26} color="#2c7a36" />
              Mon Compte d&apos;Épargne
            </h1>
            <p className="page-subtitle">Consultation du solde et relevé de vos opérations.</p>
          </div>
        </div>

        <div className="balance-banner">
          <div>
            <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
              N° DE COMPTE : <strong>{compte?.numero_compte || '-'}</strong>
            </div>
            <div className="balance-banner-amount">{formatMoney(compte?.solde)}</div>
            <div style={{ fontSize: '0.88rem', marginTop: 4 }}>
              Ouvert le {formatDate(compte?.date_ouverture)} • Statut :{' '}
              <span className={`badge ${statusMeta.className}`}>{statusMeta.label}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.9rem' }}>
            <div>
              <strong>Titulaire :</strong> {user?.prenom} {user?.nom}
            </div>
            <div>
              <strong>CIN :</strong> {myAccount?.membre?.cin || '-'}
            </div>
            <div>
              <strong>Adhésion :</strong> {formatDate(myAccount?.membre?.date_adhesion)}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-header-title">
              <ScrollText size={18} />
              Historique de mes opérations ({ops.length})
            </span>
          </div>
          <div className="card-body">
            {ops.length === 0 ? (
              <div className="empty-state">Aucune opération enregistrée sur votre compte.</div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Référence</th>
                      <th>Type</th>
                      <th>Montant</th>
                      <th>Solde après</th>
                      <th>Date</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ops.map((op) => {
                      const meta = getStatusMeta(op.type);
                      return (
                        <tr key={op.id}>
                          <td style={{ fontWeight: 600 }}>{op.reference}</td>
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
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== ADMIN & TRESORIER ACCOUNTS LIST ====================
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Wallet size={26} color="#2c7a36" />
            Comptes d&apos;Épargne
          </h1>
          <p className="page-subtitle">
            Suivi de tous les comptes d&apos;épargne des membres et de leurs soldes.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <Wallet size={18} />
            Liste des Comptes ({comptes.length})
          </span>
        </div>
        <div className="card-body">
          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                className="form-control"
                placeholder="Rechercher par N° compte, nom du membre ou CIN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 180 }}
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="actif">Actif</option>
              <option value="suspendu">Suspendu</option>
              <option value="ferme">Fermé</option>
            </select>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : comptes.length === 0 ? (
            <div className="empty-state">Aucun compte trouvé.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>N° Compte</th>
                    <th>Titulaire</th>
                    <th>CIN</th>
                    <th>Solde actuel</th>
                    <th>Date d&apos;ouverture</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {comptes.map((c) => {
                    const meta = getStatusMeta(c.statut);
                    return (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 700 }}>{c.numero_compte}</td>
                        <td>
                          {c.membre?.user?.prenom} {c.membre?.user?.nom}
                        </td>
                        <td>{c.membre?.cin}</td>
                        <td className="tabular-nums" style={{ fontWeight: 800, color: '#2c7a36' }}>
                          {formatMoney(c.solde)}
                        </td>
                        <td>{formatDate(c.date_ouverture)}</td>
                        <td>
                          {isAdmin ? (
                            <select
                              className="form-select"
                              style={{ width: 135, padding: '5px 8px', fontSize: '0.84rem' }}
                              value={c.statut}
                              onChange={(e) => handleStatusChange(c, e.target.value)}
                            >
                              <option value="actif">Actif</option>
                              <option value="suspendu">Suspendu</option>
                              <option value="ferme">Fermé</option>
                            </select>
                          ) : (
                            <span className={`badge ${meta.className}`}>{meta.label}</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openDetails(c.id)}
                          >
                            <Eye size={15} />
                            Relevé
                          </button>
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

      {/* Account Detail Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.numero_compte ? `Relevé : ${selected.numero_compte}` : 'Détails du compte'}
        icon={<Wallet size={18} />}
        large
        footer={
          <button type="button" className="btn btn-outline" onClick={() => setSelected(null)}>
            Fermer
          </button>
        }
      >
        {detailLoading ? (
          <div className="loading-state">
            <div className="spinner" />
          </div>
        ) : (
          selected && (
            <div>
              <div className="balance-banner" style={{ padding: '18px 20px', marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: '0.82rem', opacity: 0.9 }}>
                    {selected.membre?.user?.prenom} {selected.membre?.user?.nom} ({selected.membre?.cin})
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>
                    {formatMoney(selected.solde)}
                  </div>
                </div>
                <span className={`badge ${getStatusMeta(selected.statut).className}`}>
                  {getStatusMeta(selected.statut).label}
                </span>
              </div>

              <h4 style={{ marginBottom: 10, fontSize: '0.95rem' }}>
                Dernières opérations ({selected.operations?.length || 0})
              </h4>
              {!selected.operations?.length ? (
                <div className="empty-state">Aucune opération enregistrée.</div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Réf</th>
                        <th>Type</th>
                        <th>Montant</th>
                        <th>Solde après</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.operations.map((op) => {
                        const meta = getStatusMeta(op.type);
                        return (
                          <tr key={op.id}>
                            <td style={{ fontWeight: 600 }}>{op.reference}</td>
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
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
