# Optimus Campus — ERP SaaS de gestion universitaire

## 🚀 Démarrage en 2 commandes

```bash
npm install
npm run dev
```

Ouvre automatiquement → **http://localhost:3000**

---

## 🔑 Comptes de test (voir CREDENTIALS.md)

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Super Admin | superadmin@optimuscampus.com | Admin@2026! |
| Admin Université | admin@univ-dakar.edu | UniDakar@2026 |
| Scolarité | scolarite@univ-dakar.edu | Scol@2026 |
| Enseignant | prof.traore@univ-dakar.edu | Prof@2026 |
| Étudiant(e) | fatou.dieng@etu.univ-dakar.edu | Etud@2026 |
| Surveillant | surveillant@univ-dakar.edu | Surv@2026 |

> 💡 Sur la page `/login`, un bouton **"Comptes de test ▼"** permet de remplir le formulaire en 1 clic.

---

## 📁 Structure du projet

```
optimus-campus/
├── index.html
├── vite.config.js
├── package.json
├── README.md
├── CREDENTIALS.md
└── src/
    ├── App.jsx                          ← Router + ProtectedRoute + 404
    ├── main.jsx                         ← Entry point React + BrowserRouter
    ├── data/
    │   └── seed.json                    ← 8 users, 3 tenants, loginRoutes, credentials
    ├── styles/
    │   └── global.css                   ← Design system complet (tokens, composants)
    ├── context/
    │   └── AuthContext.jsx              ← Auth state, login(), logout(), localStorage
    ├── components/
    │   └── Layout/
    │       ├── Sidebar.jsx              ← Navigation par rôle (6 menus distincts)
    │       ├── Topbar.jsx               ← Barre supérieure + déconnexion
    │       └── DashLayout.jsx           ← HOC protégé (requiredRole guard)
    └── pages/
        ├── vitrine/
        │   └── Home.jsx                 ← Landing page complète (10 sections)
        ├── auth/
        │   ├── Login.jsx                ← Login standard + panel comptes test
        │   ├── AdminLogin.jsx           ← Login Super Admin + 2FA
        │   └── ForgotPassword.jsx       ← Mot de passe oublié
        └── dashboards/
            ├── SuperAdmin/index.jsx     ← KPIs plateforme, MRR, tenants, logs
            ├── UniAdmin/index.jsx       ← KPIs université, alertes, inscriptions
            ├── Scolarite/index.jsx      ← Dossiers, examens, résultats à publier
            ├── Teacher/index.jsx        ← EDT, notes urgentes, progression horaire
            ├── Student/index.jsx        ← Notes, EDT, convocation QR, paiements
            └── Surveillant/index.jsx    ← Scan QR simulé, présence temps réel
```

---

## 🔐 Sécurité & Routing

- Chaque dashboard est protégé par `<ProtectedRoute requiredRole="...">` dans `App.jsx`
- Un utilisateur connecté avec le mauvais rôle est **redirigé automatiquement** vers son propre dashboard
- Un utilisateur non connecté est **redirigé vers `/login`**
- L'auth est persistée en `localStorage` (session survit au refresh)
- `DashLayout` vérifie aussi le rôle côté composant (double sécurité)

---

## 🎨 Design System

- Typos : **Syne** (titres) + **DM Sans** (corps) — Google Fonts
- Couleur principale : `#0a0f1e` (marine profond)
- Accent : `#e8a020` (or)
- Variables CSS dans `src/styles/global.css`

---

## 🏗️ Architecture multi-tenant

| URL | Usage |
|-----|-------|
| `optimuscampus.com/` | Site vitrine |
| `optimuscampus.com/login` | Connexion générale (tous rôles) |
| `optimuscampus.com/login/admin` | Connexion Super Admin + 2FA |
| `{etablissement}.optimuscampus.com` | Portail établissement |
| `{etablissement}.optimuscampus.com/admin` | Admin établissement |

---

## 📦 Stack

- **React 18** + **Vite 5**
- **React Router v6** (BrowserRouter, Routes, Navigate)
- **Recharts** (graphiques KPI)
- **CSS pur** avec variables (pas de Tailwind)
- **localStorage** pour persistance de session (démo)
