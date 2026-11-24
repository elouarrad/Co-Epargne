import { useEffect, useState } from 'react';
import { UserCheck, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { formatDate, getStatusMeta } from '../utils/formatters';

export default function AdhesionsPage() {
  const toast = useToast();
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statut, setStatut] = useState('');
  const [createdInfo, setCreatedInfo] = useState(null);

  const fetchDemandes = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/demandes-adhesion', {
        params: { statut: statut || undefined },
      });
      setDemandes(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Erreur lors du chargement des demandes d'adhésion."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDemandes();
  }, [statut]);

  const handleAccept = async (d) => {
    if (
      !window.confirm(
        `Accepter la demande de ${d.prenom_demandeur} ${d.nom_demandeur} ? Un compte membre et un compte d'épargne seront créés automatiquement.`
      )
    ) {
      return;
    }
    try {
      const { data } = await api.post(`/demandes-adhesion/${d.id}/accepter`);
      toast.success("Demande acceptée et membre créé avec succès.");
      setCreatedInfo(data.credentials);
      fetchDemandes();
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'accepter cette demande."));
    }
  };

  const handleRefuse = async (d) => {
    if (!window.confirm(`Refuser la demande d'adhésion de ${d.prenom_demandeur} ${d.nom_demandeur} ?`)) {
      return;
    }
    try {
      await api.post(`/demandes-adhesion/${d.id}/refuser`);
      toast.success('Demande refusée.');
      fetchDemandes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors du refus.'));
    }
  };

  const handleDelete = async (d) => {
    if (!window.confirm('Supprimer cette demande ?')) return;
    try {
      await api.delete(`/demandes-adhesion/${d.id}`);
      toast.success('Demande supprimée.');
      fetchDemandes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors de la suppression.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <UserCheck size={26} color="#2c7a36" />
            Demandes d&apos;Adhésion
          </h1>
          <p className="page-subtitle">
            Traitez les demandes envoyées par les visiteurs : accepter crée automatiquement le membre et son compte d&apos;épargne.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <UserCheck size={18} />
            Liste des Demandes ({demandes.length})
          </span>
        </div>
        <div className="card-body">
          <div className="toolbar">
            <select
              className="form-select"
              style={{ width: 200 }}
              value={statut}
              onChange={(e) => setStatut(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="acceptee">Acceptée</option>
              <option value="refusee">Refusée</option>
            </select>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
            </div>
          ) : demandes.length === 0 ? (
            <div className="empty-state">Aucune demande d&apos;adhésion.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Demandeur</th>
                    <th>CIN</th>
                    <th>Téléphone / Email</th>
                    <th>Date</th>
                    <th>Message</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {demandes.map((d) => {
                    const meta = getStatusMeta(d.statut);
                    return (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 700 }}>
                          {d.prenom_demandeur} {d.nom_demandeur}
                        </td>
                        <td>{d.cin || '-'}</td>
                        <td>
                          <div>{d.telephone}</div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            {d.email || '-'}
                          </div>
                        </td>
                        <td>{formatDate(d.date_demande)}</td>
                        <td style={{ maxWidth: 220 }}>{d.message || '-'}</td>
                        <td>
                          <span className={`badge ${meta.className}`}>{meta.label}</span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            {d.statut === 'en_attente' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() => handleAccept(d)}
                                >
                                  <CheckCircle2 size={14} />
                                  Accepter
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleRefuse(d)}
                                >
                                  <XCircle size={14} />
                                  Refuser
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              title="Supprimer"
                              onClick={() => handleDelete(d)}
                            >
                              <Trash2 size={14} />
                            </button>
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

      {/* Created Member Credentials Modal */}
      <Modal
        isOpen={Boolean(createdInfo)}
        onClose={() => setCreatedInfo(null)}
        title="Nouveau Membre Activé"
        icon={<CheckCircle2 size={18} />}
        footer={
          <button type="button" className="btn btn-success" onClick={() => setCreatedInfo(null)}>
            Compris
          </button>
        }
      >
        {createdInfo && (
          <div>
            <div className="alert alert-success">
              Le membre et son compte d&apos;épargne ont été créés. Transmettez ces identifiants au nouveau membre :
            </div>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e5e7eb',
                borderRadius: 10,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div>
                <strong>Email :</strong> {createdInfo.email}
              </div>
              <div>
                <strong>Mot de passe temporaire :</strong> <code>{createdInfo.mot_de_passe_temporaire}</code>
              </div>
              <div>
                <strong>N° Compte d&apos;épargne :</strong> <strong>{createdInfo.numero_compte}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
