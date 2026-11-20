import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  ArrowLeftRight,
  ScrollText,
  HandCoins,
  UserCheck,
  ShieldCheck,
  Building2,
  LogOut,
  Menu,
  X,
  UserCircle2,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/formatters';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = {
    administrateur: [
      { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { to: '/membres', label: 'Membres', icon: Users },
      { to: '/comptes', label: "Comptes d'épargne", icon: Wallet },
      { to: '/guichet', label: 'Dépôts & Retraits', icon: ArrowLeftRight },
      { to: '/operations', label: 'Journal des opérations', icon: ScrollText },
      { to: '/prets', label: 'Prêts internes', icon: HandCoins },
      { to: '/adhesions', label: "Demandes d'adhésion", icon: UserCheck },
      { to: '/utilisateurs', label: 'Utilisateurs (Staff)', icon: ShieldCheck },
      { to: '/cooperative', label: 'Infos Coopérative', icon: Building2 },
    ],
    tresorier: [
      { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { to: '/guichet', label: 'Dépôts & Retraits', icon: ArrowLeftRight },
      { to: '/operations', label: 'Journal global', icon: ScrollText },
      { to: '/comptes', label: "Comptes d'épargne", icon: Wallet },
      { to: '/membres', label: 'Liste des membres', icon: Users },
      { to: '/prets', label: 'Prêts internes', icon: HandCoins },
    ],
    membre: [
      { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { to: '/mon-compte', label: 'Mon compte & Solde', icon: Wallet },
      { to: '/operations', label: 'Mes opérations', icon: ScrollText },
      { to: '/prets', label: 'Mes prêts internes', icon: HandCoins },
    ],
  };

  const links = navItems[user?.role] || [];

  return (
    <div>
      <header className="app-navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Menu"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <NavLink to="/dashboard" className="navbar-brand">
            <span>Co-Épargne</span>
          </NavLink>
          <span className="navbar-brand-badge">{ROLE_LABELS[user?.role] || user?.role}</span>
        </div>

        <div className="navbar-right">
          <div className="navbar-user">
            <UserCircle2 size={18} />
            <span>
              {user?.prenom} {user?.nom}
            </span>
          </div>
          <NavLink to="/" className="btn-nav-logout" title="Page publique de la coopérative">
            <Globe size={16} />
            <span>Accueil</span>
          </NavLink>
          <button type="button" className="btn-nav-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      <div className="app-shell">
        <div
          className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
          onClick={() => setSidebarOpen(false)}
        />
        <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-section-title">Navigation</div>
          <nav>
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
