import { useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useAuth } from '../../context/AuthContext'
import { Navigate } from 'react-router-dom'

export default function DashLayout({ children, title = 'Tableau de bord', requiredRole }) {
  const { user, loading } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', fontFamily:'Syne', color:'var(--slate)', fontSize:'1rem' }}>
      Chargement...
    </div>
  )

  if (!user) return <Navigate to="/login" replace />

  const roleRoutes = {
    super_admin:'/dashboard/super-admin', admin_universite:'/dashboard/uni-admin',
    scolarite:'/dashboard/scolarite', enseignant:'/dashboard/enseignant',
    etudiant:'/dashboard/etudiant', surveillant:'/dashboard/surveillant',
  }
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={roleRoutes[user.role] || '/login'} replace />
  }

  return (
    <div className="dash-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.5)', zIndex:150 }}
          className="sidebar-overlay" />
      )}
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dash-main">
        <Topbar title={title} onMenuToggle={() => setSidebarOpen(p => !p)} />
        <div className="dash-content fade-in" role="main">
          {children}
        </div>
      </div>
    </div>
  )
}
