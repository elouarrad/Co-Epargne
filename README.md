# Co-Épargne

**Co-Épargne** est une application web de gestion d'une coopérative d'épargne.

L'application repose sur une architecture séparant le frontend **React** et le backend **Laravel** (API REST), avec une base de données **MySQL**.

---

## Fonctionnalités principales

- **Espace Visiteur** : consultation des informations publiques de la coopérative et envoi d'une demande d'adhésion en ligne.
- **Espace Membre** : consultation du tableau de bord personnel, du solde du compte d'épargne, de l'historique des opérations et suivi des demandes de prêts internes.
- **Espace Trésorier** : poste de trésorerie, enregistrement des dépôts et retraits au guichet avec impression de reçu, consultation des comptes, journal global des opérations et gestion des prêts internes.
- **Espace Administrateur** : gestion complète des membres, des comptes d'épargne, des demandes d'adhésion, des utilisateurs du personnel (Admin / Trésorier), annulation d'opérations et paramétrage de la coopérative.

---

## Technologies utilisées

- **Frontend** : React 18, React Router DOM 6, Axios, Recharts, Lucide React, CSS3
- **Backend** : PHP 8.2, Laravel 12, Laravel Sanctum (authentification par tokens)
- **Base de données** : MySQL 8.0
- **Déploiement** : Docker & Docker Compose (Nginx, PHP, MySQL, phpMyAdmin)

---

## Structure du projet

```text
Co-Epargne/
├── backend/        # API REST Laravel 12
├── frontend/       # Interface utilisateur React 18
├── docker/         # Fichiers Docker et docker-compose.yml
└── README.md
```

---

## Aperçu de l'application

### Page d'accueil publique
<img width="2732" height="1700" alt="accueil" src="https://github.com/user-attachments/assets/8262d3c1-504a-48dd-9fda-6519d87add71" />



### Page de connexion
<img width="2732" height="1700" alt="login" src="https://github.com/user-attachments/assets/5fd0c2a6-8110-497d-90cb-c117804e00d3" />



### Tableau de bord Administrateur
<img width="2732" height="1700" alt="dashboard" src="https://github.com/user-attachments/assets/b1d973b1-d84e-4989-a281-1c3c822f97be" />



### Guichet (Dépôts et Retraits)
<img width="2732" height="1700" alt="guichet" src="https://github.com/user-attachments/assets/ee9f283f-0f42-4865-b319-0ea882fdff6c" />



### Gestion des prêts internes
<img width="2732" height="1700" alt="prets" src="https://github.com/user-attachments/assets/7decc792-ca75-4ad3-b431-48df2ef302de" />



### Gestion des demandes d'adhésion
<img width="2732" height="1700" alt="adhesions" src="https://github.com/user-attachments/assets/0a5385df-cc78-489d-baad-e6ba3f8b883e" />


---

## Installation et exécution

### Option 1 : Avec Docker (recommandé)

```bash
cd docker
docker compose up -d --build
```

Accès aux services :
- **Frontend React** : http://localhost:3000
- **API Laravel** : http://localhost:8000/api
- **phpMyAdmin** : http://localhost:8080

---

### Option 2 : En local (XAMPP + Node.js)

#### 1. Base de données
Créer une base de données MySQL nommée `cooperative_epargne_pwd`.

#### 2. Backend (Laravel)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

#### 3. Frontend (React)
Dans un second terminal :
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

L'application sera accessible sur `http://localhost:3000`.

---

## Comptes de démonstration (Seeder)

| Rôle | Email | Mot de passe |
| :--- | :--- | :--- |
| **Administrateur** | `admin@coopepargne.ma` | `password123` |
| **Trésorier** | `tresorier@coopepargne.ma` | `password123` |

