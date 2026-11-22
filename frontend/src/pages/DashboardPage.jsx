import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  ArrowLeftRight,
  HandCoins,
  UserCheck,
  TrendingUp,
  TrendingDown,
  Bell,
  CheckCircle2,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  ScrollText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney, formatDateTime, getStatusMeta } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <p>Chargement du tableau de bord...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOps = data?.recent_operations || [];
  const chartData = data?.chart_7_days || [];

  // ==================== MEMBER DASHBOARD ====================
  if (user?.role === 'membre') {
    const compte = data?.compte;
    const compteStatus = getStatusMeta(compte?.statut);

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">
              <LayoutDashboard size={26} color="#2c7a36" />
              Tableau de bord Membre
            </h1>
            <p className="page-subtitle">
              Bienvenue, {user.prenom} {user.nom}. Consultez votre épargne et vos opérations.
            </p>
          </div>
          <Link to="/prets" className="btn btn-success">
            <HandCoins size={17} />
            Demander un prêt interne
          </Link>
        </div>

        {/* Balance Hero Banner */}
        <div className="balance-banner">
          <div>
            <div style={{ fontSize: '0.82rem', opacity: 0.92, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
              Solde disponible | Compte {compte?.numero_compte || '-'}
            </div>
            <div className="balance-banner-amount">{formatMoney(compte?.solde)}</div>
            <div style={{ marginTop: 6, fontSize: '0.88rem', opacity: 0.94, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span>Ouvert le {compte?.date_ouverture || '-'} • Statut :</span>
              <span className={`badge ${compteStatus.className}`}>{compteStatus.label}</span>
            </div>
          </div>
          <div className="balance-banner-actions">
            <Link to="/operations" className="btn btn-banner-glass">
              <ScrollText size={17} />
              Historique complet
            </Link>
            <Link to="/mon-compte" className="btn btn-banner-white">
              <Wallet size={17} />
              Détails du compte
            </Link>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-green">
              <TrendingUp size={26} />
            </div>
            <div className="stat-number">{formatMoney(stats.total_depots)}</div>
            <div className="stat-label">Total des dépôts</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-red">
              <TrendingDown size={26} />
            </div>
            <div className="stat-number">{formatMoney(stats.total_retraits)}</div>
            <div className="stat-label">Total des retraits</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-blue">
              <ArrowLeftRight size={26} />
            </div>
            <div className="stat-number">{stats.nombre_operations ?? 0}</div>
            <div className="stat-label">Opérations effectuées</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-amber">
              <HandCoins size={26} />
            </div>
            <div className="stat-number">{stats.prets_actifs ?? 0}</div>
            <div className="stat-label">Prêts en cours</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-header-title">
              <ScrollText size={18} />
              Dernières opérations sur mon compte
            </span>
            <Link to="/operations" style={{ fontSize: '0.84rem', textDecoration: 'underline' }}>
              Tout voir
            </Link>
          </div>
          <div className="card-body">
            {recentOps.length === 0 ? (
              <div className="empty-state">Aucune opération enregistrée pour le moment.</div>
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
                    {recentOps.map((op) => {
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

  // ==================== ADMIN & TRESORIER DASHBOARD ====================
  const isAdmin = user?.role === 'administrateur';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <LayoutDashboard size={26} color="#2c7a36" />
            {isAdmin ? 'Tableau de bord Administrateur' : 'Poste de Trésorerie'}
          </h1>
          <p className="page-subtitle">
            Vue globale de la coopérative d&apos;épargne en temps réel.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/guichet" className="btn btn-success">
            <ArrowLeftRight size={17} />
            Enregistrer Dépôt / Retrait
          </Link>
          {isAdmin && (
            <Link to="/membres" className="btn btn-primary">
              <Users size={17} />
              Gérer les membres
            </Link>
          )}
        </div>
      </div>

      {/* Quick Actions for Tresorier */}
      {!isAdmin && (
        <div className="quick-actions-grid">
          <div className="quick-action-card" onClick={() => navigate('/guichet?mode=depot')}>
            <div className="stat-icon-wrap stat-icon-green" style={{ marginBottom: 10 }}>
              <ArrowDownCircle size={28} />
            </div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Effectuer un Dépôt</div>
            <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
              Créditer le compte d&apos;épargne d&apos;un membre
            </div>
          </div>
          <div className="quick-action-card" onClick={() => navigate('/guichet?mode=retrait')}>
            <div className="stat-icon-wrap stat-icon-red" style={{ marginBottom: 10 }}>
              <ArrowUpCircle size={28} />
            </div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Effectuer un Retrait</div>
            <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
              Débiter avec vérification immédiate du solde
            </div>
          </div>
          <div className="quick-action-card" onClick={() => navigate('/operations')}>
            <div className="stat-icon-wrap stat-icon-blue" style={{ marginBottom: 10 }}>
              <ScrollText size={28} />
            </div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Journal Global</div>
            <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
              Consulter et filtrer toutes les opérations
            </div>
          </div>
          <div className="quick-action-card" onClick={() => navigate('/prets')}>
            <div className="stat-icon-wrap stat-icon-amber" style={{ marginBottom: 10 }}>
              <HandCoins size={28} />
            </div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Prêts Internes</div>
            <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
              Approuver et encaisser les remboursements
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-green">
            <Wallet size={26} />
          </div>
          <div className="stat-number">{formatMoney(stats.total_epargne)}</div>
          <div className="stat-label">Total Épargne (Liquidités)</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-blue">
            <Users size={26} />
          </div>
          <div className="stat-number">{stats.membres_actifs ?? 0}</div>
          <div className="stat-label">Membres Actifs</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-green">
            <TrendingUp size={26} />
          </div>
          <div className="stat-number">{formatMoney(stats.depots_jour)}</div>
          <div className="stat-label">Dépôts Aujourd&apos;hui</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-red">
            <TrendingDown size={26} />
          </div>
          <div className="stat-number">{formatMoney(stats.retraits_jour)}</div>
          <div className="stat-label">Retraits Aujourd&apos;hui</div>
        </div>
      </div>

      {isAdmin && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-purple">
              <Wallet size={24} />
            </div>
            <div className="stat-number">{stats.comptes_actifs ?? 0}</div>
            <div className="stat-label">Comptes d&apos;Épargne Actifs</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-amber">
              <HandCoins size={24} />
            </div>
            <div className="stat-number">{stats.prets_en_attente ?? 0}</div>
            <div className="stat-label">Prêts en Attente</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-red">
              <UserCheck size={24} />
            </div>
            <div className="stat-number">{stats.demandes_adhesion_attente ?? 0}</div>
            <div className="stat-label">Demandes d&apos;Adhésion</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrap stat-icon-blue">
              <ArrowLeftRight size={24} />
            </div>
            <div className="stat-number">{stats.operations_jour ?? 0}</div>
            <div className="stat-label">Opérations du Jour</div>
          </div>
        </div>
      )}

      {/* 7-day Chart + Alerts */}
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <span className="card-header-title">
              <TrendingUp size={18} />
              Dépôts &amp; Retraits des 7 derniers jours (DH)
            </span>
          </div>
          <div className="card-body">
            <div style={{ width: '100%', height: 290 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eceff1" />
                  <XAxis dataKey="label" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(val) => formatMoney(val)} />
                  <Legend />
                  <Bar dataKey="depots" name="Dépôts" fill="#2e7d32" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="retraits" name="Retraits" fill="#d32f2f" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-header-title">
              <Bell size={18} />
              Alertes &amp; Suivi
            </span>
          </div>
          <div className="card-body">
            {isAdmin && (stats.demandes_adhesion_attente || 0) > 0 && (
              <div className="alert alert-warning">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{stats.demandes_adhesion_attente} demande(s) d&apos;adhésion</strong> en
                  attente de validation.{' '}
                  <Link to="/adhesions" style={{ textDecoration: 'underline', fontWeight: 700 }}>
                    Traiter
                  </Link>
                </div>
              </div>
            )}

            {(stats.prets_en_attente || 0) > 0 && (
              <div className="alert alert-warning">
                <HandCoins size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{stats.prets_en_attente} demande(s) de prêt interne</strong> en attente
                  d&apos;approbation.{' '}
                  <Link to="/prets" style={{ textDecoration: 'underline', fontWeight: 700 }}>
                    Examiner
                  </Link>
                </div>
              </div>
            )}

            <div className="alert alert-info">
              <HandCoins size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                Encours des prêts actifs : <strong>{formatMoney(stats.encours_prets)}</strong>
              </div>
            </div>

            <div className="alert alert-success">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>Système opérationnel : API Laravel &amp; MySQL synchronisés.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Operations Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-header-title">
            <ScrollText size={18} />
            Opérations Récentes
          </span>
          <Link to="/operations" style={{ fontSize: '0.84rem', textDecoration: 'underline' }}>
            Voir tout le journal
          </Link>
        </div>
        <div className="card-body">
          {recentOps.length === 0 ? (
            <div className="empty-state">Aucune opération récente.</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Membre</th>
                    <th>N° Compte</th>
                    <th>Type</th>
                    <th>Montant</th>
                    <th>Trésorier</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOps.map((op) => {
                    const meta = getStatusMeta(op.type);
                    const mUser = op.compte_epargne?.membre?.user;
                    return (
                      <tr key={op.id}>
                        <td style={{ fontWeight: 600 }}>{op.reference}</td>
                        <td>{mUser ? `${mUser.prenom} ${mUser.nom}` : '-'}</td>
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
                        <td>
                          {op.tresorier ? `${op.tresorier.prenom} ${op.tresorier.nom}` : 'Système'}
                        </td>
                        <td>{formatDateTime(op.date_operation)}</td>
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
