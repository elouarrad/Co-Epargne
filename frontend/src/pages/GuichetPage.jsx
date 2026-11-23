import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowDownCircle,
  ArrowUpCircle,
  Search,
  Wallet,
  CheckCircle2,
  Printer,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../components/Toast';
import { formatMoney, formatDateTime, getStatusMeta } from '../utils/formatters';

export default function GuichetPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [mode, setMode] = useState(searchParams.get('mode') === 'retrait' ? 'retrait' : 'depot');
  const [comptes, setComptes] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCompte, setSelectedCompte] = useState(null);

  const [montant, setMontant] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const fetchComptes = async () => {
    try {
      const { data } = await api.get('/comptes', {
        params: { search: search || undefined, statut: 'actif' },
      });
      const list = data.data || [];
      setComptes(list);
      if (selectedCompte) {
        const refreshed = list.find((c) => c.id === selectedCompte.id);
        if (refreshed) setSelectedCompte(refreshed);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchComptes, 200);
    return () => clearTimeout(t);
  }, [search]);

  const numericAmount = Number(montant || 0);
  const currentBalance = Number(selectedCompte?.solde || 0);
  const projectedBalance =
    mode === 'depot' ? currentBalance + numericAmount : currentBalance - numericAmount;
  const insufficientFunds = mode === 'retrait' && numericAmount > currentBalance;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCompte) {
      toast.error("Veuillez sélectionner un compte d'épargne.");
      return;
    }
    if (numericAmount <= 0) {
      toast.error('Veuillez saisir un montant strictement positif.');
      return;
    }
    if (insufficientFunds) {
      toast.error('Solde insuffisant pour effectuer ce retrait.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'depot' ? '/operations/depot' : '/operations/retrait';
      const { data } = await api.post(endpoint, {
        compte_epargne_id: selectedCompte.id,
        montant: numericAmount,
        description: description || (mode === 'depot' ? 'Dépôt en espèces au guichet' : 'Retrait en espèces au guichet'),
      });
      toast.success(data.message || 'Opération enregistrée avec succès.');
      setReceipt({
        operation: data.operation,
        compte: data.compte,
        membre: selectedCompte.membre,
      });
      setSelectedCompte((prev) => (prev ? { ...prev, solde: data.compte.solde } : null));
      setMontant('');
      setDescription('');
      fetchComptes();
    } catch (err) {
      toast.error(getErrorMessage(err, "Erreur lors de l'enregistrement de l'opération."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">
            <ArrowLeftRight size={26} color="#2c7a36" />
            Guichet : Dépôts &amp; Retraits
          </h1>
          <p className="page-subtitle">
            Recherchez un membre, vérifiez son solde en direct et enregistrez l&apos;opération.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className={`btn ${mode === 'depot' ? 'btn-success' : 'btn-outline'}`}
            onClick={() => {
              setMode('depot');
              setReceipt(null);
            }}
          >
            <ArrowDownCircle size={18} />
            Dépôt
          </button>
          <button
            type="button"
            className={`btn ${mode === 'retrait' ? 'btn-danger' : 'btn-outline'}`}
            onClick={() => {
              setMode('retrait');
              setReceipt(null);
            }}
          >
            <ArrowUpCircle size={18} />
            Retrait
          </button>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Step 1: Member / Account Selector */}
        <div className="card no-print">
          <div className="card-header">
            <span className="card-header-title">
              <Search size={18} />
              1. Sélectionner un compte d&apos;épargne actif
            </span>
          </div>
          <div className="card-body">
            <div className="search-box" style={{ marginBottom: 14 }}>
              <Search size={17} />
              <input
                className="form-control"
                placeholder="Rechercher par nom, prénom, CIN ou N° compte..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ maxHeight: 410, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {comptes.length === 0 ? (
                <div className="empty-state">Aucun compte actif trouvé.</div>
              ) : (
                comptes.map((c) => {
                  const isSelected = selectedCompte?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCompte(c);
                        setReceipt(null);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '13px 15px',
                        borderRadius: 10,
                        border: isSelected ? '2px solid #2c7a36' : '1.5px solid #e5e7eb',
                        background: isSelected ? '#ecfdf5' : '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        transition: 'all 0.18s',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#111827' }}>
                          {c.membre?.user?.prenom} {c.membre?.user?.nom}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                          {c.numero_compte} • CIN : {c.membre?.cin}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          className="tabular-nums"
                          style={{ fontWeight: 800, color: '#2c7a36', fontSize: '0.98rem' }}
                        >
                          {formatMoney(c.solde)}
                        </div>
                        <span className={`badge ${getStatusMeta(c.statut).className}`}>
                          {getStatusMeta(c.statut).label}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Operation Form & Receipt */}
        <div>
          <div className="card no-print">
            <div className="card-header">
              <span className="card-header-title">
                {mode === 'depot' ? <ArrowDownCircle size={18} /> : <ArrowUpCircle size={18} />}
                2. Enregistrer un {mode === 'depot' ? 'Dépôt' : 'Retrait'}
              </span>
            </div>
            <div className="card-body">
              {!selectedCompte ? (
                <div className="empty-state">
                  <Wallet size={38} style={{ opacity: 0.4, marginBottom: 8 }} />
                  <p>Sélectionnez un compte à gauche pour démarrer une opération.</p>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      background: 'linear-gradient(95deg, #8ec63f 0%, #58a636 48%, #257a33 100%)',
                      color: '#fff',
                      padding: 18,
                      borderRadius: 12,
                      marginBottom: 18,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', opacity: 0.92 }}>
                      <User size={15} />
                      <span>
                        {selectedCompte.membre?.user?.prenom} {selectedCompte.membre?.user?.nom} -{' '}
                        {selectedCompte.numero_compte}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4 }} className="tabular-nums">
                      {formatMoney(selectedCompte.solde)}
                    </div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.88 }}>Solde actuel disponible</div>
                  </div>

                  <form onSubmit={handleSubmit}>
                    <div className="form-group">
                      <label className="form-label">Montant ({mode === 'depot' ? 'à créditer' : 'à débiter'}) en DH *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        className="form-control"
                        style={{ fontSize: '1.2rem', fontWeight: 700 }}
                        value={montant}
                        onChange={(e) => setMontant(e.target.value)}
                        placeholder="Ex: 1500.00"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Description / Motif</label>
                      <input
                        className="form-control"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={
                          mode === 'depot'
                            ? 'Ex: Versement mensuel épargne'
                            : 'Ex: Retrait espèces guichet'
                        }
                      />
                    </div>

                    {numericAmount > 0 && (
                      <div
                        className={`alert ${insufficientFunds ? 'alert-danger' : 'alert-info'}`}
                        style={{ justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <span>
                          {insufficientFunds
                            ? 'Solde insuffisant pour ce retrait !'
                            : 'Nouveau solde après opération :'}
                        </span>
                        <strong className="tabular-nums">{formatMoney(projectedBalance)}</strong>
                      </div>
                    )}

                    <button
                      type="submit"
                      className={`btn btn-lg ${mode === 'depot' ? 'btn-success' : 'btn-danger'}`}
                      style={{ width: '100%' }}
                      disabled={submitting || insufficientFunds || numericAmount <= 0}
                    >
                      {mode === 'depot' ? <ArrowDownCircle size={18} /> : <ArrowUpCircle size={18} />}
                      {submitting
                        ? 'Validation en cours...'
                        : mode === 'depot'
                        ? 'Valider le Dépôt'
                        : 'Valider le Retrait'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* Operation Receipt */}
          {receipt && (
            <div className="card">
              <div className="card-header">
                <span className="card-header-title">
                  <CheckCircle2 size={18} />
                  Reçu d&apos;Opération : {receipt.operation.reference}
                </span>
                <button
                  type="button"
                  className="btn btn-sm no-print"
                  style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  Imprimer
                </button>
              </div>
              <div className="card-body" style={{ fontSize: '0.92rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <strong>Type :</strong>{' '}
                    <span className={`badge ${getStatusMeta(receipt.operation.type).className}`}>
                      {getStatusMeta(receipt.operation.type).label}
                    </span>
                  </div>
                  <div>
                    <strong>Date :</strong> {formatDateTime(receipt.operation.date_operation)}
                  </div>
                  <div>
                    <strong>Titulaire :</strong> {receipt.membre?.user?.prenom}{' '}
                    {receipt.membre?.user?.nom}
                  </div>
                  <div>
                    <strong>Compte :</strong> {receipt.compte?.numero_compte}
                  </div>
                  <div>
                    <strong>Montant :</strong>{' '}
                    <span className="tabular-nums" style={{ fontWeight: 800 }}>
                      {formatMoney(receipt.operation.montant)}
                    </span>
                  </div>
                  <div>
                    <strong>Nouveau solde :</strong>{' '}
                    <span className="tabular-nums" style={{ fontWeight: 800, color: '#2c7a36' }}>
                      {formatMoney(receipt.operation.solde_apres)}
                    </span>
                  </div>
                </div>
                {receipt.operation.description && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #e5e7eb' }}>
                    <strong>Description :</strong> {receipt.operation.description}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
