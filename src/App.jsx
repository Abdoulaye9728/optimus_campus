import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

// Vitrine
import Home from './pages/vitrine/Home'

// Auth
import Login from './pages/auth/Login'
import AdminLogin from './pages/auth/AdminLogin'
import ForgotPassword from './pages/auth/ForgotPassword'

// Dashboards
import SuperAdminDash         from './pages/dashboards/SuperAdmin'
import SuperAdminUsers        from './pages/dashboards/SuperAdmin/Users'
import SuperAdminSettings     from './pages/dashboards/SuperAdmin/Settings'
import SuperAdminAnalytics    from './pages/dashboards/SuperAdmin/Analytics'
import SuperAdminAudit        from './pages/dashboards/SuperAdmin/Audit'
import SuperAdminBilling      from './pages/dashboards/SuperAdmin/Billing'
import SuperAdminUniversities from './pages/dashboards/SuperAdmin/Universities'
import UniAdminDash from './pages/dashboards/UniAdmin'
import ScolariteDash from './pages/dashboards/Scolarite'
import TeacherDash from './pages/dashboards/Teacher'
import StudentDash from './pages/dashboards/Student'
import SurveillantDash from './pages/dashboards/Surveillant'

// Surveillant sub-pages (fully implemented)
import SurveillantScanner from './pages/dashboards/Surveillant/Scanner'
import SurveillantMonitor from './pages/dashboards/Surveillant/Monitor'
import SurveillantPresence from './pages/dashboards/Surveillant/Presence'
import SurveillantIncidents from './pages/dashboards/Surveillant/Incidents'

// Access Control module (fully implemented)
import AccessControlModule  from './pages/dashboards/AccessControl'
import AccessControlDevices from './pages/dashboards/AccessControl/Devices'
import AccessControlBadges  from './pages/dashboards/AccessControl/Badges'
import AccessControlRules   from './pages/dashboards/AccessControl/Rules'
import AccessControlMonitor from './pages/dashboards/AccessControl/Monitor'
import AccessControlPortique from './pages/dashboards/AccessControl/Portique'
import AccessControlListeAcces from './pages/dashboards/AccessControl/ListeAcces'

// UniAdmin sub-pages (fully implemented)
import UniAdminStudents  from './pages/dashboards/UniAdmin/Students'
import UniAdminFinances  from './pages/dashboards/UniAdmin/Finances'
import UniAdminImpayesAcces from './pages/dashboards/UniAdmin/ImpayesAcces'
import UniAdminTeachers  from './pages/dashboards/UniAdmin/Teachers'
import UniAdminExamens   from './pages/dashboards/UniAdmin/Examens'
import UniAdminReports   from './pages/dashboards/UniAdmin/Reports'
import UniAdminSettings  from './pages/dashboards/UniAdmin/Settings'
import UniAdminScolarite from './pages/dashboards/UniAdmin/Scolarite'

// Scolarite sub-pages (fully implemented)
import ScolariteInscriptions from './pages/dashboards/Scolarite/Inscriptions'
import ScolariteNotes        from './pages/dashboards/Scolarite/Notes'
import ScolariteEDT          from './pages/dashboards/Scolarite/EDT'
import ScolariteExamens      from './pages/dashboards/Scolarite/Examens'
import ScolariteDocuments    from './pages/dashboards/Scolarite/Documents'

// Teacher sub-pages (fully implemented)
import TeacherNotes     from './pages/dashboards/Teacher/Notes'
import TeacherEDT       from './pages/dashboards/Teacher/EDT'
import TeacherCours     from './pages/dashboards/Teacher/Cours'
import TeacherEtudiants from './pages/dashboards/Teacher/Etudiants'

// Student sub-pages (fully implemented)
import StudentNotes     from './pages/dashboards/Student/Notes'
import StudentPaiements from './pages/dashboards/Student/Paiements'
import StudentEDT       from './pages/dashboards/Student/EDT'
import StudentDocuments from './pages/dashboards/Student/Documents'
import StudentExamens   from './pages/dashboards/Student/Examens'

// WIP stub for remaining sub-pages
import WIPModule from './components/UI/WIPModule'

export const ROLE_ROUTES = {
  super_admin:      '/dashboard/super-admin',
  admin_universite: '/dashboard/uni-admin',
  scolarite:        '/dashboard/scolarite',
  enseignant:       '/dashboard/enseignant',
  etudiant:         '/dashboard/etudiant',
  surveillant:      '/dashboard/surveillant',
}

function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', fontFamily:'Syne,sans-serif', color:'#8898aa', fontSize:'1rem' }}>
      Chargement...
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (requiredRole && user.role !== requiredRole) return <Navigate to={ROLE_ROUTES[user.role] || '/login'} replace />
  return children
}

function NotFound() {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100vh', background:'#f5f7fb', fontFamily:'Syne,sans-serif', gap:20, textAlign:'center', padding:24 }}>
      <div style={{ fontSize:'4rem' }}>🔍</div>
      <h1 style={{ fontWeight:800, fontSize:'2rem', color:'#0a0f1e' }}>Page introuvable</h1>
      <p style={{ color:'#8898aa', maxWidth:360 }}>Cette page n'existe pas ou vous n'avez pas les droits nécessaires.</p>
      <a href="/" style={{ display:'inline-flex', alignItems:'center', gap:8, background:'#e8a020', color:'#0a0f1e', padding:'12px 28px', borderRadius:8, fontFamily:'Syne', fontWeight:700, fontSize:'.95rem', textDecoration:'none' }}>← Retour à l'accueil</a>
    </div>
  )
}

function Guard({ role, children }) {
  // role can be a string or array of allowed roles
  return <ProtectedRoute requiredRole={role}>{children}</ProtectedRoute>
}

function GuardMulti({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  const allowed = Array.isArray(roles) ? roles : [roles]
  if (!allowed.includes(user.role)) {
    const roleRoutes = { super_admin:'/dashboard/super-admin', admin_universite:'/dashboard/uni-admin', scolarite:'/dashboard/scolarite', enseignant:'/dashboard/enseignant', etudiant:'/dashboard/etudiant', surveillant:'/dashboard/surveillant' }
    return <Navigate to={roleRoutes[user.role] || '/login'} replace />
  }
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  const loginRedirect = user ? ROLE_ROUTES[user.role] : null

  return (
    <Routes>
      {/* ── Vitrine ── */}
      <Route path="/" element={<Home />} />

      {/* ── Auth ── */}
      <Route path="/login" element={loginRedirect ? <Navigate to={loginRedirect} replace /> : <Login />} />
      <Route path="/login/admin" element={<AdminLogin />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* ── SUPER ADMIN ── */}
      <Route path="/dashboard/super-admin" element={<Guard role="super_admin"><SuperAdminDash /></Guard>} />
      <Route path="/dashboard/super-admin/universities"      element={<Guard role="super_admin"><SuperAdminUniversities /></Guard>} />
      <Route path="/dashboard/super-admin/billing"      element={<Guard role="super_admin"><SuperAdminBilling /></Guard>} />
      <Route path="/dashboard/super-admin/analytics"      element={<Guard role="super_admin"><SuperAdminAnalytics /></Guard>} />
      <Route path="/dashboard/super-admin/users"      element={<Guard role="super_admin"><SuperAdminUsers /></Guard>} />
      <Route path="/dashboard/super-admin/settings"      element={<Guard role="super_admin"><SuperAdminSettings /></Guard>} />
      <Route path="/dashboard/super-admin/audit"      element={<Guard role="super_admin"><SuperAdminAudit /></Guard>} />

      {/* ── UNI ADMIN ── */}
      <Route path="/dashboard/uni-admin" element={<Guard role="admin_universite"><UniAdminDash /></Guard>} />
      <Route path="/dashboard/uni-admin/students"       element={<Guard role="admin_universite"><UniAdminStudents /></Guard>} />
      <Route path="/dashboard/uni-admin/teachers"       element={<Guard role="admin_universite"><UniAdminTeachers /></Guard>} />
      <Route path="/dashboard/uni-admin/scolarite"       element={<Guard role="admin_universite"><UniAdminScolarite /></Guard>} />
      <Route path="/dashboard/uni-admin/finances"       element={<Guard role="admin_universite"><UniAdminFinances /></Guard>} />
      <Route path="/dashboard/uni-admin/impayes-acces"  element={<Guard role="admin_universite"><UniAdminImpayesAcces /></Guard>} />
      <Route path="/dashboard/uni-admin/examens"       element={<Guard role="admin_universite"><UniAdminExamens /></Guard>} />
      <Route path="/dashboard/uni-admin/reports"       element={<Guard role="admin_universite"><UniAdminReports /></Guard>} />
      <Route path="/dashboard/uni-admin/settings"       element={<Guard role="admin_universite"><UniAdminSettings /></Guard>} />
      {/* ✅ Contrôle d'accès physique — module complet */}
      <Route path="/dashboard/uni-admin/access-control"         element={<Guard role="admin_universite"><AccessControlModule /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/devices" element={<Guard role="admin_universite"><AccessControlDevices /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/badges"  element={<Guard role="admin_universite"><AccessControlBadges /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/rules"   element={<Guard role="admin_universite"><AccessControlRules /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/monitor" element={<Guard role="admin_universite"><AccessControlMonitor /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/portique" element={<Guard role="admin_universite"><AccessControlPortique /></Guard>} />
      <Route path="/dashboard/uni-admin/access-control/liste-acces" element={<Guard role="admin_universite"><AccessControlListeAcces /></Guard>} />

      {/* ── SCOLARITE ── */}
      <Route path="/dashboard/scolarite" element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteDash /></GuardMulti>} />
      <Route path="/dashboard/scolarite/inscriptions"       element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteInscriptions /></GuardMulti>} />
      <Route path="/dashboard/scolarite/edt"       element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteEDT /></GuardMulti>} />
      <Route path="/dashboard/scolarite/examens"       element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteExamens /></GuardMulti>} />
      <Route path="/dashboard/scolarite/notes"       element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteNotes /></GuardMulti>} />
      <Route path="/dashboard/scolarite/documents"       element={<GuardMulti roles={["scolarite","admin_universite"]}><ScolariteDocuments /></GuardMulti>} />

      {/* ── ENSEIGNANT ── */}
      <Route path="/dashboard/enseignant" element={<Guard role="enseignant"><TeacherDash /></Guard>} />
      <Route path="/dashboard/enseignant/cours"       element={<Guard role="enseignant"><TeacherCours /></Guard>} />
      <Route path="/dashboard/enseignant/edt"       element={<Guard role="enseignant"><TeacherEDT /></Guard>} />
      <Route path="/dashboard/enseignant/notes"       element={<Guard role="enseignant"><TeacherNotes /></Guard>} />
      <Route path="/dashboard/enseignant/etudiants"       element={<Guard role="enseignant"><TeacherEtudiants /></Guard>} />

      {/* ── ETUDIANT ── */}
      <Route path="/dashboard/etudiant" element={<Guard role="etudiant"><StudentDash /></Guard>} />
      <Route path="/dashboard/etudiant/edt"       element={<Guard role="etudiant"><StudentEDT /></Guard>} />
      <Route path="/dashboard/etudiant/notes"       element={<Guard role="etudiant"><StudentNotes /></Guard>} />
      <Route path="/dashboard/etudiant/paiements"       element={<Guard role="etudiant"><StudentPaiements /></Guard>} />
      <Route path="/dashboard/etudiant/documents"       element={<Guard role="etudiant"><StudentDocuments /></Guard>} />
      <Route path="/dashboard/etudiant/examens"       element={<Guard role="etudiant"><StudentExamens /></Guard>} />

      {/* ── SURVEILLANT — toutes les sous-pages IMPLÉMENTÉES ── */}
      <Route path="/dashboard/surveillant" element={<Guard role="surveillant"><SurveillantDash /></Guard>} />
      <Route path="/dashboard/surveillant/scanner"  element={<Guard role="surveillant"><SurveillantScanner /></Guard>} />
      <Route path="/dashboard/surveillant/monitor"  element={<Guard role="surveillant"><SurveillantMonitor /></Guard>} />
      <Route path="/dashboard/surveillant/presence" element={<Guard role="surveillant"><SurveillantPresence /></Guard>} />
      <Route path="/dashboard/surveillant/incidents" element={<Guard role="surveillant"><SurveillantIncidents /></Guard>} />

      {/* ── 404 ── */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
