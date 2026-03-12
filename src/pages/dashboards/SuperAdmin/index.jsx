import { useState, useEffect } from 'react' // Ajout de useEffect
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import useEscapeKey from '../../../hooks/useEscapeKey'
import { supabase } from '../../../lib/supabase' // Import client Supabase
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const mrrData = [
  { m:'Oct',v:820 },{ m:'Nov',v:950 },{ m:'Déc',v:1050 },
  { m:'Jan',v:1150 },{ m:'Fév',v:1200 },{ m:'Mar',v:1350 }
]
const growthData = [
  { m:'Oct',u:2 },{ m:'Nov',u:3 },{ m:'Déc',u:1 },
  { m:'Jan',u:4 },{ m:'Fév',u:2 },{ m:'Mar',u:3 }
]

const PLANS   = ['STARTER','STANDARD','PREMIUM','ENTERPRISE']
const STATUSES = ['ACTIVE','SETUP','SUSPENDED']
const planBadge   = { PREMIUM:'badge-gold', STANDARD:'badge-blue', STARTER:'badge-slate', ENTERPRISE:'badge-teal' }
const statusBadge = { ACTIVE:'badge-green', SETUP:'badge-gold', SUSPENDED:'badge-red' }
const EMPTY_FORM  = { name:'', country:'', plan:'STANDARD', campus:1, students:0, teachers:0, mrr:0, status:'SETUP' }

// ── Modal ──────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
      <div className="card" style={{ width:'100%',maxWidth:560,maxHeight:'90vh',overflowY:'auto',borderRadius:14,padding:0 }}>
        <div style={{ padding:'20px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
          <div style={{ fontFamily:'Syne',fontWeight:800,fontSize:'1.05rem',color:'var(--ink)' }}>{title}</div>
          <button onClick={onClose} style={{ background:'none',border:'none',fontSize:'1.4rem',cursor:'pointer',color:'var(--slate)',lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:'24px' }}>{children}</div>
      </div>
    </div>
  )
}

// ── Confirm Dialog ──
function ConfirmDialog({ message, onConfirm, onCancel, danger }) {
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:1100,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
      <div className="card" style={{ width:'100%',maxWidth:400,padding:28,borderRadius:14,textAlign:'center' }}>
        <div style={{ fontSize:'2.5rem',marginBottom:14 }}>{danger?'🗑️':'⚠️'}</div>
        <div style={{ fontFamily:'Syne',fontWeight:700,fontSize:'1rem',color:'var(--ink)',marginBottom:8 }}>{message}</div>
        <div style={{ display:'flex',gap:12,justifyContent:'center',marginTop:20 }}>
          <button onClick={onCancel} className="btn btn-secondary">Annuler</button>
          <button onClick={onConfirm} className={`btn ${danger?'btn-danger':'btn-primary'}`}>{danger?'Supprimer':'Confirmer'}</button>
        </div>
      </div>
    </div>
  )
}

export default function SuperAdminDash() {
  const navigate       = useNavigate()
  const [tenants, setTenants] = useState([]) // Initialement vide pour charger la BD
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)  
  useEscapeKey(() => { setModal(null); setConfirm(null) })
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm]  = useState(EMPTY_FORM)
  const [confirm, setConfirm] = useState(null) 
  const [search, setSearch] = useState('')
  const [toast, setToast]   = useState(null)

  // ── 1. Chargement et Mapping SQL ──
  useEffect(() => {
    fetchTenants()
  }, [])

  const fetchTenants = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tenants')
      .select('*')
      .order('id', { ascending: true })
    
    if (data) {
      // Mapping SQL -> Vos variables locales
      const mapped = data.map(t => ({
        id: t.id,
        name: t.name,
        country: t.country,
        plan: t.plan,
        status: t.status,
        students: t.students_count || 0,
        teachers: t.teachers_count || 0,
        campus: t.campus_count || 1,
        mrr: t.mrr || 0
      }))
      setTenants(mapped)
    }
    setLoading(false)
  }

  const showToast = (msg, type='success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const filtered = tenants.filter(t =>
    t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.country?.toLowerCase().includes(search.toLowerCase())
  )

  const openAdd = () => { setForm(EMPTY_FORM); setModal('add') }
  const openEdit = t => { setEditTarget(t); setForm({ ...t }); setModal('edit') }
  const openView = t => { setEditTarget(t); setModal('view') }

  // ── 2. Sauvegarde Persistante ──
  const handleSave = async () => {
    if (!form.name.trim() || !form.country.trim()) return

    // Préparation de l'objet pour Supabase (Noms de colonnes SQL réels)
    const sqlData = {
      name: form.name,
      country: form.country,
      plan: form.plan,
      status: form.status,
      students_count: Number(form.students),
      teachers_count: Number(form.teachers),
      campus_count: Number(form.campus),
      mrr: Number(form.mrr)
    }

    if (modal === 'add') {
      const newId = 'univ-' + Date.now().toString().slice(-6)
      const { error } = await supabase.from('tenants').insert([{ id: newId, ...sqlData }])
      if (error) return showToast("Erreur SQL lors de la création", "error")
      showToast(`Université "${form.name}" créée avec succès`)
    } else {
      const { error } = await supabase
        .from('tenants')
        .update(sqlData)
        .eq('id', editTarget.id)
      if (error) return showToast("Erreur SQL lors de la modification", "error")
      showToast(`Université "${form.name}" modifiée`)
    }
    setModal(null)
    fetchTenants()
  }

  const handleToggle = async (id) => {
    const t = tenants.find(x => x.id === id)
    const nextStatus = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    
    const { error } = await supabase
      .from('tenants')
      .update({ status: nextStatus })
      .eq('id', id)

    if (!error) {
      showToast(`${t.name} mise à jour`)
      fetchTenants()
    }
    setConfirm(null)
  }

  const handleDelete = async (id) => {
    const { error } = await supabase.from('tenants').delete().eq('id', id)
    if (error) {
      showToast("Erreur : Données liées détectées", "error")
    } else {
      showToast(`Université supprimée`, 'error')
      fetchTenants()
    }
    setConfirm(null)
  }

  const totalStudents = tenants.reduce((s,t)=>s+(t.students || 0),0)
  const totalMRR      = tenants.reduce((s,t)=>s+(t.mrr || 0),0)

  const Field = ({ label, name, type='text', options }) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {options
        ? <select className="form-input form-select" value={form[name] || ''} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))}>
            {options.map(o=><option key={o} value={o}>{o}</option>)}
          </select>
        : <input className="form-input" type={type} value={form[name] || ''} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))} />
      }
    </div>
  )

  if (loading) return <DashLayout title="Chargement..."><div>Synchronisation des tenants SQL...</div></DashLayout>

  return (
    <DashLayout title="Vue globale — Plateforme" requiredRole="super_admin">

      {/* Toast */}
      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:toast.type==='error'?'var(--red)':'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)' }}>
          {toast.type==='error'?'🗑️':'✅'} {toast.msg}
        </div>
      )}

      {/* Confirm Dialogs */}
      {confirm?.type === 'delete' && (
        <ConfirmDialog danger message={`Supprimer "${tenants.find(t=>t.id===confirm.id)?.name}" ? Cette action est irréversible.`}
          onConfirm={()=>handleDelete(confirm.id)} onCancel={()=>setConfirm(null)} />
      )}
      {confirm?.type === 'toggle' && (
        <ConfirmDialog message={`${tenants.find(t=>t.id===confirm.id)?.status==='ACTIVE'?'Suspendre':'Réactiver'} cette université ?`}
          onConfirm={()=>handleToggle(confirm.id)} onCancel={()=>setConfirm(null)} />
      )}

      {/* Add / Edit Modal */}
      {(modal === 'add' || modal === 'edit') && (
        <Modal title={modal==='add'?'➕ Ajouter une université':'✏️ Modifier l\'université'} onClose={()=>setModal(null)}>
          <div className="grid-2">
            <Field label="Nom de l'établissement *" name="name" />
            <Field label="Pays *" name="country" />
          </div>
          <div className="grid-2">
            <Field label="Plan" name="plan" options={PLANS} />
            <Field label="Statut" name="status" options={STATUSES} />
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12 }}>
            <Field label="Étudiants" name="students" type="number" />
            <Field label="Enseignants" name="teachers" type="number" />
            <Field label="Campus" name="campus" type="number" />
          </div>
          <Field label="MRR mensuel (XOF)" name="mrr" type="number" />
          <div style={{ display:'flex',gap:12,marginTop:8,justifyContent:'flex-end' }}>
            <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={!form.name||!form.country}>
              {modal==='add'?'Créer l\'université':'Enregistrer'}
            </button>
          </div>
        </Modal>
      )}

      {/* View Modal */}
      {modal === 'view' && editTarget && (
        <Modal title={`🏛️ ${editTarget.name}`} onClose={()=>setModal(null)}>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:20 }}>
            {[
              ['Pays',       editTarget.country],
              ['Plan',       editTarget.plan],
              ['Statut',     editTarget.status],
              ['Étudiants',  (editTarget.students || 0).toLocaleString('fr')],
              ['Enseignants',editTarget.teachers],
              ['Campus',     editTarget.campus],
              ['MRR',        (editTarget.mrr || 0).toLocaleString('fr') + ' XOF'],
            ].map(([k,v])=>(
              <div key={k} style={{ background:'var(--mist)',borderRadius:8,padding:'10px 14px' }}>
                <div style={{ fontSize:'.68rem',fontFamily:'Syne',fontWeight:700,color:'var(--slate)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:3 }}>{k}</div>
                <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.9rem' }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex',gap:10,justifyContent:'flex-end',flexWrap:'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={()=>openEdit(editTarget)}>✏️ Modifier</button>
            <button className="btn btn-sm" style={{ background:editTarget.status==='ACTIVE'?'var(--red-light)':'var(--green-light)',color:editTarget.status==='ACTIVE'?'var(--red)':'var(--green)' }}
              onClick={()=>{ setModal(null); setConfirm({ type:'toggle', id:editTarget.id }) }}>
              {editTarget.status==='ACTIVE'?'🔴 Suspendre':'🟢 Réactiver'}
            </button>
            <button className="btn btn-sm btn-danger" onClick={()=>{ setModal(null); setConfirm({ type:'delete', id:editTarget.id }) }}>🗑️ Supprimer</button>
          </div>
        </Modal>
      )}

      <div className="dash-page-title">Vue globale — Plateforme</div>
      <div className="dash-page-sub">Super Admin · {tenants.length} universités en base SQL</div>

      {/* KPIs */}
      <div className="kpi-grid">
        {[
          { label:'Universités actives', value:`${tenants.filter(t=>t.status==='ACTIVE').length}/${tenants.length}`, sub:'En ligne', icon:'🏛️', color:'var(--blue)' },
          { label:'Étudiants total',     value:totalStudents.toLocaleString('fr'), sub:'Global SQL', icon:'🎓', color:'var(--teal)' },
          { label:'MRR (KXOF)',          value:Math.round(totalMRR/1000).toLocaleString('fr'), sub:`ARR: ${Math.round(totalMRR*12/1000).toLocaleString('fr')}K`, icon:'💰', color:'var(--gold)' },
          { label:'Taux de rétention',   value:'100%', sub:'Churn nul', icon:'🔄', color:'var(--green)' },
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span style={{ fontSize:'1.3rem' }}>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts - Inchangés */}
      <div className="grid-2" style={{ marginBottom:24 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:4 }}>MRR — Revenus SQL (KXOF)</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={mrrData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/><XAxis dataKey="m" fontSize={12}/><YAxis fontSize={12}/>
              <Tooltip/><Bar dataKey="v" fill="var(--gold)" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:4 }}>Croissance réseau</div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={growthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/><XAxis dataKey="m" fontSize={12}/><YAxis fontSize={12}/>
              <Tooltip/><Line type="monotone" dataKey="u" stroke="var(--blue)" strokeWidth={2}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Universities table */}
      <div className="card" style={{ marginBottom:24 }}>
        <div style={{ padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
          <div className="section-title">🏛️ Universités clientes ({filtered.length})</div>
          <div style={{ display:'flex',gap:10 }}>
            <input className="form-input" placeholder="🔍 Rechercher…" value={search} onChange={e=>setSearch(e.target.value)} style={{ width:200 }}/>
            <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Ajouter</button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nom</th><th>Pays</th><th>Plan</th><th>Étudiants</th><th>MRR</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map((t,i)=>(
                <tr key={t.id} style={{ opacity: t.status==='SUSPENDED'?0.6:1 }}>
                  <td><strong>{t.name}</strong><div style={{fontSize:'.7rem'}}>{t.campus} campus</div></td>
                  <td>{t.country}</td>
                  <td><span className={`badge ${planBadge[t.plan]}`}>{t.plan}</span></td>
                  <td>{t.students.toLocaleString('fr')}</td>
                  <td>{t.mrr.toLocaleString('fr')}</td>
                  <td><span className={`badge ${statusBadge[t.status]}`}>{t.status}</span></td>
                  <td>
                    <div style={{ display:'flex',gap:6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={()=>openView(t)}>👁</button>
                      <button className="btn btn-secondary btn-sm" onClick={()=>openEdit(t)}>✏️</button>
                      <button className="btn btn-sm btn-danger" onClick={()=>setConfirm({ type:'delete',id:t.id })}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}