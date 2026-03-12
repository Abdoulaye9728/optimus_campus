import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const menuByRole = {
  super_admin: [
    { section:'Plateforme' },
    { icon:'📊', label:'Vue globale',    to:'/dashboard/super-admin', end:true },
    { icon:'🏛️', label:'Universités',    to:'/dashboard/super-admin/universities' },
    { icon:'💰', label:'Facturation',    to:'/dashboard/super-admin/billing' },
    { icon:'📈', label:'Analytics',      to:'/dashboard/super-admin/analytics' },
    { section:'Administration' },
    { icon:'👥', label:'Utilisateurs',   to:'/dashboard/super-admin/users' },
    { icon:'⚙️', label:'Paramètres',     to:'/dashboard/super-admin/settings' },
    { icon:'📋', label:'Audit log',      to:'/dashboard/super-admin/audit' },
  ],
  admin_universite: [
    { section:'Tableau de bord' },
    { icon:'📊', label:"Vue d'ensemble", to:'/dashboard/uni-admin', end:true },
    { section:'Gestion académique' },
    { icon:'🎓', label:'Étudiants',      to:'/dashboard/uni-admin/students' },
    { icon:'👨‍🏫', label:'Enseignants',    to:'/dashboard/uni-admin/teachers' },
    { icon:'📅', label:'Scolarité',       to:'/dashboard/uni-admin/scolarite' },
    { icon:'💳', label:'Finances',        to:'/dashboard/uni-admin/finances' },
    { icon:'🚫', label:'Impayés & Accès', to:'/dashboard/uni-admin/impayes-acces', badge:'NEW' },
    { icon:'🔒', label:'Examens',         to:'/dashboard/uni-admin/examens' },
    { icon:'📊', label:'Rapports',        to:'/dashboard/uni-admin/reports' },
    { section:'Sécurité & Accès' },
    { icon:'🔒', label:'Contrôle accès',    to:'/dashboard/uni-admin/access-control', end:true, badge:'NOUVEAU' },
    { icon:'🖥️', label:'Contrôleurs',       to:'/dashboard/uni-admin/access-control/devices' },
    { icon:'🪪', label:'Badges & Cartes',   to:'/dashboard/uni-admin/access-control/badges' },
    { icon:'📐', label:"Règles d'accès",    to:'/dashboard/uni-admin/access-control/rules' },
    { icon:'📡', label:'Monitoring live',   to:'/dashboard/uni-admin/access-control/monitor' },
    { icon:'🚧', label:'Portique DS-S-V1',  to:'/dashboard/uni-admin/access-control/portique' },
    { icon:'🎫', label:'Liste d\'accès',     to:'/dashboard/uni-admin/access-control/liste-acces' },
    { section:'Configuration' },
    { icon:'⚙️', label:'Paramètres',     to:'/dashboard/uni-admin/settings' },
  ],
  scolarite: [
    { section:'Tableau de bord' },
    { icon:'📊', label:'Tableau de bord',    to:'/dashboard/scolarite', end:true },
    { section:'Gestion' },
    { icon:'📝', label:'Inscriptions',        to:'/dashboard/scolarite/inscriptions' },
    { icon:'📅', label:'Emplois du temps',    to:'/dashboard/scolarite/edt' },
    { icon:'📋', label:'Examens',             to:'/dashboard/scolarite/examens' },
    { icon:'🏆', label:'Notes & Résultats',   to:'/dashboard/scolarite/notes' },
    { icon:'📄', label:'Documents',           to:'/dashboard/scolarite/documents' },
  ],
  enseignant: [
    { section:'Tableau de bord' },
    { icon:'📊', label:'Tableau de bord',     to:'/dashboard/enseignant', end:true },
    { section:'Mon activité' },
    { icon:'📚', label:'Mes cours',           to:'/dashboard/enseignant/cours' },
    { icon:'📅', label:'Mon emploi du temps', to:'/dashboard/enseignant/edt' },
    { icon:'📝', label:'Saisie de notes',     to:'/dashboard/enseignant/notes' },
    { icon:'👥', label:'Mes étudiants',       to:'/dashboard/enseignant/etudiants' },
  ],
  etudiant: [
    { section:'Mon espace' },
    { icon:'🏠', label:'Tableau de bord',     to:'/dashboard/etudiant', end:true },
    { section:'Scolarité' },
    { icon:'📅', label:'Emploi du temps',     to:'/dashboard/etudiant/edt' },
    { icon:'📝', label:'Mes notes',           to:'/dashboard/etudiant/notes' },
    { icon:'💳', label:'Mes paiements',       to:'/dashboard/etudiant/paiements' },
    { icon:'📄', label:'Mes documents',       to:'/dashboard/etudiant/documents' },
    { icon:'🔒', label:'Mes examens',         to:'/dashboard/etudiant/examens' },
  ],
  surveillant: [
    { section:'Tableau de bord' },
    { icon:'📊', label:'Tableau de bord',     to:'/dashboard/surveillant', end:true },
    { section:'Contrôle d\'accès' },
    { icon:'📷', label:'Mode scanner',        to:'/dashboard/surveillant/scanner' },
    { icon:'📡', label:'Flux en direct',      to:'/dashboard/surveillant/monitor' },
    { section:'Présence' },
    { icon:'📋', label:'Liste présence',      to:'/dashboard/surveillant/presence' },
    { icon:'⚠️', label:'Incidents',           to:'/dashboard/surveillant/incidents' },
  ],
}

const roleLabels = {
  super_admin:'Super Administrateur', admin_universite:'Admin Université',
  scolarite:'Service Scolarité', enseignant:'Enseignant',
  etudiant:'Étudiant', surveillant:'Surveillant',
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const menu = menuByRole[user?.role] || []

  const handleLogout = () => { logout(); navigate('/login') }
  const handleNavClick = () => { if (onClose) onClose() }

  const initials = user?.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase() || 'U'

  return (
    <aside className={`dash-sidebar${mobileOpen ? ' mobile-open' : ''}`} role="navigation" aria-label="Menu principal">
      {/* Logo */}
      <div className="sidebar-logo" onClick={() => navigate('/')} style={{ cursor:'pointer' }}>
        <span style={{ background:'var(--gold)', color:'var(--ink)', fontFamily:'Syne', fontWeight:900, fontSize:'.85rem', padding:'3px 7px', borderRadius:5 }}>OC</span>
        <span style={{ fontFamily:'Syne', fontWeight:800, fontSize:'1rem', color:'#fff' }}>Optimus Campus</span>
      </div>

      {/* Nav */}
      <nav style={{ flex:1, overflowY:'auto', padding:'8px 0' }}>
        {menu.map((item, i) => {
          if (item.section) return (
            <div key={i} className="sidebar-section">{item.section}</div>
          )
          return (
            <NavLink
              key={i}
              to={item.to}
              end={item.end}
              onClick={handleNavClick}
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <span style={{ fontSize:'1rem', width:22, textAlign:'center', flexShrink:0 }}>{item.icon}</span>
              <span style={{ flex:1 }}>{item.label}</span>
              {item.badge && (
                <span style={{ background:'var(--gold)', color:'var(--ink)', fontSize:'.58rem', fontWeight:800, padding:'1px 6px', borderRadius:8 }}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div style={{ width:36, height:36, borderRadius:'50%', background:'rgba(232,160,32,.18)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Syne', fontWeight:800, fontSize:'.82rem', color:'var(--gold)', flexShrink:0 }}>
            {initials}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:'.82rem', color:'#e8edf4', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
              {user?.name || 'Utilisateur'}
            </div>
            <div style={{ fontSize:'.68rem', color:'rgba(255,255,255,.45)', marginTop:1 }}>
              {roleLabels[user?.role] || user?.role}
            </div>
          </div>
          <button onClick={handleLogout} title="Déconnexion" style={{
            background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,.4)',
            fontSize:'1.1rem', padding:'4px', borderRadius:4, flexShrink:0,
            transition:'color .15s'
          }}
            onMouseEnter={e=>e.currentTarget.style.color='var(--gold)'}
            onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.4)'}
          >⇥</button>
        </div>
      </div>
    </aside>
  )
}
