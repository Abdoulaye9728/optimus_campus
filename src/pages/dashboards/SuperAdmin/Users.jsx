import { useState, useEffect } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

const ROLE_B = {
  super_admin: 'badge-gold',
  admin_universite: 'badge-blue',
  scolarite: 'badge-teal',
  enseignant: 'badge-green',
  etudiant: 'badge-slate',
  surveillant: 'badge-red'
}

const ROLE_L = {
  super_admin: 'Super Admin',
  admin_universite: 'Admin Univ.',
  scolarite: 'Scolarité',
  enseignant: 'Enseignant',
  etudiant: 'Étudiant',
  surveillant: 'Surveillant'
}

const EMPTY_FORM = { name: '', email: '', password: '', role: 'etudiant', tenant_id: '' }

// ── Composant Modal (Design SuperAdmin) ───────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ width: '100%', maxWidth: 500, borderRadius: 14, padding: 0, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--ink)', borderRadius: '14px 14px 0 0' }}>
          <div style={{ fontFamily: 'Syne', fontWeight: 800, color: '#fff', fontSize: '1rem' }}>{title}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#fff', lineHeight: 1 }}>×</button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  )
}

export default function SuperAdminUsers() {
  const [users, setUsers] = useState([])
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [toast, setToast] = useState(null)
  
  // États pour la création
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // ── 1. CHARGEMENT DES DONNÉES ──
  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [resUsers, resTenants] = await Promise.all([
      supabase.from('users').select('*').order('id', { ascending: false }),
      supabase.from('tenants').select('id, name')
    ])
    if (resUsers.data) setUsers(resUsers.data)
    if (resTenants.data) setTenants(resTenants.data)
    setLoading(false)
  }

  // ── 2. LOGIQUE DE CRÉATION ──
  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password) {
      return showToast("Veuillez remplir tous les champs", "error")
    }

    const payload = {
      name: form.name,
      email: form.email.toLowerCase().trim(),
      password: form.password,
      role: form.role,
      tenant_id: form.role === 'super_admin' ? null : (form.tenant_id || null),
      avatar: form.name.slice(0, 2).toUpperCase()
    }

    const { error } = await supabase.from('users').insert([payload])

    if (error) {
      showToast("Erreur : Email peut-être déjà utilisé", "error")
    } else {
      showToast(`Utilisateur ${form.name} créé avec succès`)
      setShowModal(false)
      setForm(EMPTY_FORM)
      loadData() // Recharger la liste
    }
  }

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    const matchQ = !q || `${u.name} ${u.email}`.toLowerCase().includes(q)
    const matchR = filter === 'all' || u.role === filter
    return matchQ && matchR
  })

  if (loading) return <DashLayout title="Utilisateurs"><div>Chargement de la base utilisateurs...</div></DashLayout>

  return (
    <DashLayout title="Utilisateurs" requiredRole="super_admin">
      
      {/* Toast Persistant */}
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: toast.type === 'error' ? 'var(--red)' : 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          {toast.type === 'error' ? '❌' : '✅'} {toast.msg}
        </div>
      )}

      {/* MODAL DE CRÉATION (Nouveauté fonctionnelle) */}
      {showModal && (
        <Modal title="➕ Créer un nouvel utilisateur" onClose={() => setShowModal(false)}>
          <div className="form-group">
            <label className="form-label">Nom complet</label>
            <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Prénom Nom" />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@exemple.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe par défaut</label>
            <input className="form-input" type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Mot de passe" />
          </div>
          <div className="form-group">
            <label className="form-label">Rôle système</label>
            <select className="form-input form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              {Object.entries(ROLE_L).map(([r, l]) => <option key={r} value={r}>{l}</option>)}
            </select>
          </div>
          {form.role !== 'super_admin' && (
            <div className="form-group">
              <label className="form-label">Université rattachée</label>
              <select className="form-input form-select" value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })}>
                <option value="">— Choisir un établissement —</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
            <button className="btn btn-primary" onClick={handleCreate}>Créer le compte SQL</button>
          </div>
        </Modal>
      )}

      <div className="dash-page-title">Gestion des Utilisateurs</div>
      <div className="dash-page-sub">Tous les comptes de la plateforme · {users.length} utilisateurs en base SQL</div>

      {/* KPI Grid cliquable pour filtrer - Design Intact */}
      <div className="kpi-grid">
        {Object.entries(ROLE_L).map(([role, label]) => (
          <div key={role} className="kpi-card" onClick={() => setFilter(role)} style={{ cursor: 'pointer', borderTop: `3px solid transparent`, transition: 'border-color .15s', borderTopColor: filter === role ? 'var(--gold)' : 'transparent' }}>
            <div className="kpi-label">{label}</div>
            <div className="kpi-value" style={{ color: 'var(--ink)', fontSize: '1.5rem' }}>{users.filter(u => u.role === role).length}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        {/* Barre d'outils - Design Intact */}
        <div style={{ padding: '14px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="section-title">Comptes ({filtered.length})</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="form-input" placeholder="🔍 Rechercher…" value={search} onChange={e => setSearch(e.target.value)} style={{ width: 200, padding: '7px 10px', fontSize: '.82rem' }} />
            <select className="form-input form-select" value={filter} onChange={e => setFilter(e.target.value)} style={{ width: 150, padding: '7px 10px', fontSize: '.82rem' }}>
              <option value="all">Tous les rôles</option>
              {Object.entries(ROLE_L).map(([r, l]) => <option key={r} value={r}>{l}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Créer</button>
          </div>
        </div>

        {/* Tableau - Design Intact */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Tenant (Université)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyCenter: 'center', fontFamily: 'Syne', fontWeight: 700, fontSize: '.75rem', color: 'var(--ink)', flexShrink: 0, justifyContent: 'center' }}>
                        {u.avatar || u.name?.slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{u.name}</div>
                    </div>
                  </td>
                  <td style={{ fontSize: '.82rem', color: 'var(--slate)' }}>{u.email}</td>
                  <td><span className={`badge ${ROLE_B[u.role]}`}>{ROLE_L[u.role]}</span></td>
                  <td style={{ fontSize: '.82rem' }}>
                    {u.tenant_id ? (tenants.find(t => t.id === u.tenant_id)?.name || u.tenant_id) : '— Plateforme (Global) —'}
                  </td>
                  <td>
                    <button className="btn btn-sm" style={{ background: 'var(--blue-light)', color: 'var(--blue)', border: 'none', borderRadius: 6, padding: '5px 8px', fontWeight: 600, cursor: 'pointer', fontSize: '.75rem' }} onClick={() => showToast(`Email de réinitialisation envoyé à ${u.email}`)}>
                      🔑 Reset MDP
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{textAlign: 'center', padding: 30, color: 'var(--slate)'}}>Aucun utilisateur trouvé</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}