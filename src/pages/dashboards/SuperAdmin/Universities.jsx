import { useState, useMemo, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' // Import client Supabase

const STATUS_B  = { 'ACTIF':'badge-green','SUSPENDU':'badge-red','ESSAI':'badge-gold' }
const PLAN_COL  = { 'Starter':'var(--slate)','Pro':'var(--blue)','Enterprise':'var(--gold)' }

// On garde INIT_UNIVS comme secours (fallback)
const INIT_UNIVS = [
  { id:'UNV-001', nom:'Université Abdou Moumouni', ville:'Niamey', pays:'Niger', plan:'Enterprise', statut:'ACTIF',
    etudiants:4200, enseignants:312, admin:'Dr. Moussa Issoufou', email:'admin@uam.ne',
    tel:'+227 20 31 56 78', modules:['scolarité','finances','accès','examens','surveillant'],
    createdAt:'2024-09-01', lastLogin:'2026-03-05T08:12:00', mrr:850000 },
]

const MODULES_LABELS = {
  scolarité:'📝 Scolarité', finances:'💰 Finances', accès:'🔒 Contrôle accès',
  examens:'📋 Examens', surveillant:'👁 Surveillance',
}

export default function SuperAdminUniversities() {
  const { seedData } = useAuth()
  const [univs,    setUnivs]   = useState([]) // On initialise à vide pour charger la BD
  const [loading,  setLoading] = useState(true)
  const [search,   setSearch]  = useState('')
  const [filterPl, setFilterPl]= useState('ALL')
  const [filterSt, setFilterSt]= useState('ALL')
  const [modal,    setModal]   = useState(null)
  const [toast,    setToast]   = useState(null)
  const [form,     setForm]    = useState({})

  // ── CHARGEMENT DE LA BASE DE DONNÉES ──
  useEffect(() => {
    fetchUniversities()
  }, [])

  const fetchUniversities = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tenants')
      .select('*')
      .order('created_at', { ascending: false })

    if (data && data.length > 0) {
      // On mappe les noms des colonnes SQL vers VOS noms de variables exacts
      const mapped = data.map(u => ({
        id: u.id,
        nom: u.name,
        pays: u.country,
        ville: u.country === 'Niger' ? 'Niamey' : '—', // Simulation ville Niger
        plan: u.plan || 'Starter',
        statut: u.status || 'ACTIF',
        etudiants: u.students_count || 0,
        enseignants: u.teachers_count || 0,
        mrr: u.mrr || 0,
        admin: 'Admin',
        email: 'admin@univ.edu',
        tel: '—',
        modules: ['scolarité','finances','accès'],
        createdAt: u.created_at?.slice(0,10),
        lastLogin: 'Récent'
      }))
      setUnivs(mapped)
    } else {
      setUnivs(INIT_UNIVS) // Fallback si base vide
    }
    setLoading(false)
  }

  const showToast = (msg, type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3000) }

  const filtered = useMemo(() => univs.filter(u => {
    const q = search.toLowerCase()
    const mQ = !q || `${u.nom} ${u.ville} ${u.admin}`.toLowerCase().includes(q)
    const mP = filterPl==='ALL' || u.plan===filterPl
    const mS = filterSt==='ALL' || u.statut===filterSt
    return mQ && mP && mS
  }), [univs, search, filterPl, filterSt])

  const totalEtu = univs.reduce((s,u)=>s+u.etudiants,0)
  const totalMrr = univs.reduce((s,u)=>s+u.mrr,0)
  const nbActifs = univs.filter(u=>u.statut==='ACTIF').length

  const openAdd = () => {
    setForm({ nom:'',ville:'',pays:'Niger',plan:'Starter',statut:'ESSAI',admin:'',email:'',tel:'',etudiants:0,enseignants:0,modules:['scolarité'],mrr:0 })
    setModal({ mode:'add' })
  }

  const openEdit = (u) => { setForm({...u}); setModal({mode:'edit',univ:u}) }

  // ── SAUVEGARDE RÉELLE SUPABASE ──
  const handleSave = async () => {
    const sqlPayload = {
      name: form.nom,
      country: form.pays,
      plan: form.plan,
      status: form.statut,
      students_count: Number(form.etudiants),
      teachers_count: Number(form.enseignants),
      mrr: Number(form.mrr)
    }

    if (modal.mode === 'add') {
      const id = 'unv-' + Date.now().toString().slice(-4)
      const { error } = await supabase.from('tenants').insert([{ id, ...sqlPayload }])
      if (!error) showToast(`${form.nom} ajoutée avec succès`)
    } else {
      const { error } = await supabase.from('tenants').update(sqlPayload).eq('id', form.id)
      if (!error) showToast(`${form.nom} mise à jour`)
    }
    setModal(null)
    fetchUniversities() // Rafraîchir la liste
  }

  // ── TOGGLE STATUT RÉEL SUPABASE ──
  const toggleStatut = async (id) => {
    const u = univs.find(x => x.id === id)
    const next = u.statut === 'ACTIF' ? 'SUSPENDU' : 'ACTIF'
    
    const { error } = await supabase
      .from('tenants')
      .update({ status: next })
      .eq('id', id)

    if (!error) {
      showToast(`${u.nom} — statut → ${next}`)
      fetchUniversities()
    }
  }

  if (loading) return <DashLayout title="Universités"><div>Chargement de la base SQL...</div></DashLayout>

  return (
    <DashLayout title="Universités" requiredRole="super_admin">
      {/* TOUT VOTRE JSX RESTE CI-DESSOUS STRICTEMENT IDENTIQUE */}
      {toast && (
        <div style={{ position:'fixed',top:24,right:24,zIndex:9999,padding:'12px 20px',borderRadius:10,
          background:toast.type==='error'?'var(--red)':'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)' }}>
          ✅ {toast.msg}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
          <div className="card" style={{ maxWidth:600,width:'100%',maxHeight:'90vh',overflow:'auto',padding:0 }}>
            <div style={{ padding:'16px 20px',borderBottom:'1px solid #e8edf4',background:'var(--ink)',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <div style={{ fontFamily:'Syne',fontWeight:800,color:'#fff' }}>
                {modal.mode==='view' ? modal.univ.nom : modal.mode==='add' ? '➕ Nouvelle université' : `✏️ Modifier — ${modal.univ?.nom}`}
              </div>
              <button onClick={()=>setModal(null)} style={{ background:'none',border:'none',fontSize:'1.4rem',cursor:'pointer',color:'#fff' }}>×</button>
            </div>
            <div style={{ padding:24 }}>
              {modal.mode === 'view' ? (
                // View mode
                <div>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:20 }}>
                    {[
                      ['Ville / Pays', `${modal.univ.ville}, ${modal.univ.pays}`],
                      ['Plan', modal.univ.plan],
                      ['Statut', modal.univ.statut],
                      ['Étudiants', modal.univ.etudiants.toLocaleString('fr')],
                      ['Enseignants', modal.univ.enseignants],
                      ['Admin', modal.univ.admin],
                      ['Email', modal.univ.email],
                      ['Téléphone', modal.univ.tel],
                      ['Créé le', modal.univ.createdAt],
                      ['MRR', `${(modal.univ.mrr/1000).toFixed(0)}K XOF`],
                    ].map(([k,v],i) => (
                      <div key={i} style={{ padding:'10px 14px',background:'var(--mist)',borderRadius:8 }}>
                        <div style={{ fontSize:'.72rem',color:'var(--slate)',marginBottom:3 }}>{k}</div>
                        <div style={{ fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',color:'var(--ink)' }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <div style={{ fontFamily:'Syne',fontWeight:700,fontSize:'.82rem',color:'var(--slate)',marginBottom:8 }}>MODULES ACTIVÉS</div>
                    <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
                      {modal.univ.modules.map(m => (
                        <span key={m} style={{ background:'var(--blue-light)',color:'var(--blue)',padding:'4px 10px',borderRadius:6,fontSize:'.78rem',fontFamily:'Syne',fontWeight:700 }}>
                          {MODULES_LABELS[m]||m}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div style={{ display:'flex',gap:8 }}>
                    <button className="btn btn-primary btn-sm" onClick={()=>openEdit(modal.univ)}>✏️ Modifier</button>
                    <button className="btn btn-secondary btn-sm" onClick={()=>setModal(null)}>Fermer</button>
                  </div>
                </div>
              ) : (
                // Edit / Add mode
                <div>
                  <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                    {[
                      ['nom','Nom de l\'université','text'],
                      ['ville','Ville','text'],
                      ['pays','Pays','text'],
                      ['admin','Nom administrateur','text'],
                      ['email','Email admin','email'],
                      ['tel','Téléphone','text'],
                      ['etudiants','Nb étudiants','number'],
                      ['enseignants','Nb enseignants','number'],
                      ['mrr','MRR (XOF)','number'],
                    ].map(([key,label,type]) => (
                      <div className="form-group" key={key}>
                        <label className="form-label">{label}</label>
                        <input className="form-input" type={type} value={form[key]||''}
                          onChange={e=>setForm(p=>({...p,[key]:type==='number'?Number(e.target.value):e.target.value}))}/>
                      </div>
                    ))}
                    <div className="form-group">
                      <label className="form-label">Plan</label>
                      <select className="form-input form-select" value={form.plan||'Starter'} onChange={e=>setForm(p=>({...p,plan:e.target.value}))}>
                        {['Starter','Pro','Enterprise'].map(p=><option key={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Statut</label>
                      <select className="form-input form-select" value={form.statut||'ESSAI'} onChange={e=>setForm(p=>({...p,statut:e.target.value}))}>
                        {['ACTIF','ESSAI','SUSPENDU'].map(s=><option key={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginTop:8 }}>
                    <label className="form-label">Modules activés</label>
                    <div style={{ display:'flex',gap:8,flexWrap:'wrap',marginTop:6 }}>
                      {Object.entries(MODULES_LABELS).map(([k,v]) => (
                        <label key={k} style={{ display:'flex',alignItems:'center',gap:6,cursor:'pointer',fontSize:'.82rem',padding:'5px 10px',borderRadius:6,border:`1px solid ${(form.modules||[]).includes(k)?'var(--blue)':'#e8edf4'}`,background:(form.modules||[]).includes(k)?'var(--blue-light)':'#fff' }}>
                          <input type="checkbox" checked={(form.modules||[]).includes(k)}
                            onChange={e=>setForm(p=>({...p,modules:e.target.checked?[...(p.modules||[]),k]:(p.modules||[]).filter(m=>m!==k)}))}
                            style={{ display:'none' }}/>
                          {v}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div style={{ display:'flex',gap:8,marginTop:20 }}>
                    <button className="btn btn-primary" onClick={handleSave}>💾 Enregistrer</button>
                    <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12,marginBottom:8 }}>
        <div>
          <div className="dash-page-title">🏛️ Universités partenaires</div>
          <div className="dash-page-sub">{univs.length} établissements · {totalEtu.toLocaleString('fr')} étudiants</div>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Ajouter une université</button>
      </div>

      {/* KPIs */}
      <div className="kpi-grid" style={{ marginBottom:20 }}>
        {[
          { label:'Établissements',    value:univs.length,      icon:'🏛️', color:'var(--blue)'  },
          { label:'Actifs',            value:nbActifs,          icon:'✅', color:'var(--green)' },
          { label:'Total étudiants',   value:totalEtu.toLocaleString('fr'), icon:'🎓', color:'var(--teal)' },
          { label:'MRR total',         value:`${(totalMrr/1000).toFixed(0)}K XOF`, icon:'💰', color:'var(--gold)' },
        ].map((k,i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span style={{ fontSize:'1.3rem' }}>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card">
        <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',display:'flex',gap:10,flexWrap:'wrap',alignItems:'center' }}>
          <input className="form-input" placeholder="🔍 Nom, ville, admin…" value={search} onChange={e=>setSearch(e.target.value)} style={{ width:220,padding:'7px 12px',fontSize:'.82rem' }}/>
          <select className="form-input form-select" value={filterPl} onChange={e=>setFilterPl(e.target.value)} style={{ width:150,padding:'7px 10px',fontSize:'.82rem' }}>
            <option value="ALL">Tous les plans</option>
            {['Starter','Pro','Enterprise'].map(p=><option key={p}>{p}</option>)}
          </select>
          <select className="form-input form-select" value={filterSt} onChange={e=>setFilterSt(e.target.value)} style={{ width:140,padding:'7px 10px',fontSize:'.82rem' }}>
            <option value="ALL">Tous statuts</option>
            {['ACTIF','ESSAI','SUSPENDU'].map(s=><option key={s}>{s}</option>)}
          </select>
          <span style={{ marginLeft:'auto',fontSize:'.82rem',color:'var(--slate)' }}>{filtered.length} résultat(s)</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Établissement</th><th>Plan</th><th>Étudiants</th><th>Admin</th><th>MRR</th><th>Dernière connexion</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((u,i) => (
                <tr key={i}>
                  <td>
                    <div style={{ fontFamily:'Syne',fontWeight:800,color:'var(--ink)',fontSize:'.88rem' }}>{u.nom}</div>
                    <div style={{ fontSize:'.72rem',color:'var(--slate)' }}>📍 {u.ville}, {u.pays}</div>
                    <div style={{ display:'flex',gap:4,flexWrap:'wrap',marginTop:4 }}>
                      {u.modules.slice(0,3).map(m=>(
                        <span key={m} style={{ fontSize:'.6rem',background:'var(--mist)',color:'var(--slate)',padding:'1px 5px',borderRadius:3 }}>{m}</span>
                      ))}
                      {u.modules.length>3 && <span style={{ fontSize:'.6rem',color:'var(--slate)' }}>+{u.modules.length-3}</span>}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily:'Syne',fontWeight:800,fontSize:'.8rem',color:PLAN_COL[u.plan]||'var(--slate)' }}>{u.plan}</span>
                  </td>
                  <td style={{ fontFamily:'Syne',fontWeight:700 }}>{u.etudiants.toLocaleString('fr')}</td>
                  <td>
                    <div style={{ fontSize:'.82rem',fontWeight:600 }}>{u.admin}</div>
                    <div style={{ fontSize:'.7rem',color:'var(--slate)' }}>{u.email}</div>
                  </td>
                  <td style={{ fontFamily:'Syne',fontWeight:700,color:u.mrr>0?'var(--green)':'var(--slate)' }}>
                    {u.mrr>0?`${(u.mrr/1000).toFixed(0)}K XOF`:'—'}
                  </td>
                  <td style={{ fontSize:'.78rem',color:'var(--slate)' }}>
                    {u.lastLogin==='—'?'—':u.lastLogin.includes('T')?new Date(u.lastLogin).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):u.lastLogin}
                  </td>
                  <td><span className={`badge ${STATUS_B[u.statut]||'badge-slate'}`}>{u.statut}</span></td>
                  <td>
                    <div style={{ display:'flex',gap:5 }}>
                      <button className="btn btn-sm btn-secondary" style={{ fontSize:'.72rem' }} onClick={()=>setModal({mode:'view',univ:u})}>👁 Voir</button>
                      <button className="btn btn-sm btn-secondary" style={{ fontSize:'.72rem' }} onClick={()=>openEdit(u)}>✏️</button>
                      <button className="btn btn-sm" onClick={()=>toggleStatut(u.id)}
                        style={{ fontSize:'.72rem',background:u.statut==='ACTIF'?'var(--red-light)':'var(--green-light)',color:u.statut==='ACTIF'?'var(--red)':'var(--green)',border:'none',borderRadius:6,padding:'5px 8px',cursor:'pointer',fontWeight:600 }}>
                        {u.statut==='ACTIF'?'⏸ Suspendre':'▶ Activer'}
                      </button>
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