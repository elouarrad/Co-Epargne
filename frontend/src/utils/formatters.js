export function formatMoney(value) {
  const num = Number(value || 0);
  return `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)} DH`;
}

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export const ROLE_LABELS = {
  administrateur: 'Administrateur',
  tresorier: 'Trésorier',
  membre: 'Membre',
};

const STATUT_LABELS = {
  actif: { label: 'Actif', className: 'badge-success' },
  suspendu: { label: 'Suspendu', className: 'badge-warning' },
  ferme: { label: 'Fermé', className: 'badge-danger' },
  inactif: { label: 'Inactif', className: 'badge-secondary' },
  en_attente: { label: 'En attente', className: 'badge-warning' },
  acceptee: { label: 'Acceptée', className: 'badge-success' },
  refusee: { label: 'Refusée', className: 'badge-danger' },
  approuve: { label: 'Approuvé', className: 'badge-info' },
  refuse: { label: 'Refusé', className: 'badge-danger' },
  rembourse: { label: 'Remboursé', className: 'badge-success' },
  depot: { label: 'Dépôt', className: 'badge-success' },
  retrait: { label: 'Retrait', className: 'badge-danger' },
};

export function getStatusMeta(statut) {
  return STATUT_LABELS[statut] || { label: statut || '-', className: 'badge-secondary' };
}
