import { useState, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Import Supabase

const LEVEL_B={INFO:'badge-blue',SUCCESS:'badge-green',WARNING:'badge-gold',ERROR:'badge-red'}

export default function SuperAdminAudit() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')

  useEffect(() => {
    async function fetchLogs() {
      setLoading(true)
      const { data } = await supabase
        .from('access_events')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(50)
      
      if (data) {
        const mapped = data.map(l => ({
          id: l.id,
          time: new Date(l.timestamp).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }),
          user: l.student_name || l.matricule || 'Système',
          action: l.type === 'GRANTED' ? 'ACCESS_GRANTED' : 'ACCESS_DENIED',
          detail: `${l.reader_id} — ${l.reason || 'Passage portique'}`,
          level: l.type === 'GRANTED' ? 'SUCCESS' : 'WARNING'
        }))
        setLogs(mapped)
      }
      setLoading(false)
    }
    fetchLogs()
  }, [])

  const filtered = logs.filter(l=>{
    const q=search.toLowerCase()
    const matchQ=!q||`${l.user} ${l.action} ${l.detail}`.toLowerCase().includes(q)
    const matchF=filter==='ALL'||l.level===filter
    return matchQ&&matchF
  })

  if (loading) return <DashLayout title="Journal d'audit"><div>Récupération des journaux...</div></DashLayout>

  return (
    <DashLayout title="Journal d'audit" requiredRole="super_admin">
      <div className="dash-page-title">Journal d'Audit</div>
      <div className="dash-page-sub">Traçabilité complète des actions sur la plateforme</div>
      <div className="kpi-grid">
        {[
          {label:'Événements SQL',value:logs.length,sub:'Dernières entrées',icon:'📋',color:'var(--blue)'},
          {label:'Erreurs',value:logs.filter(l=>l.level==='ERROR').length,sub:'Problèmes critiques',icon:'❌',color:'var(--red)'},
          {label:'Alertes',value:logs.filter(l=>l.level==='WARNING').length,sub:'Accès refusés',icon:'⚠️',color:'var(--amber)'},
          {label:'Succès',value:logs.filter(l=>l.level==='SUCCESS').length,sub:'Opérations réussies',icon:'✅',color:'var(--green)'},
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{display:'flex',justifyContent:'space-between'}}><div className="kpi-label">{k.label}</div><span style={{fontSize:'1.3rem'}}>{k.icon}</span></div>
            <div className="kpi-value" style={{color:k.color}}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{marginTop:20}}>
        <div style={{padding:'14px 24px',borderBottom:'1px solid #e8edf4',display:'flex',gap:10,flexWrap:'wrap',justifyContent:'space-between',alignItems:'center'}}>
          <div className="section-title">Flux d'événements ({filtered.length})</div>
          <div style={{display:'flex',gap:8}}>
            <input className="form-input" placeholder="🔍 Rechercher..." value={search} onChange={e=>setSearch(e.target.value)} style={{width:220,padding:'7px 10px',fontSize:'.82rem'}}/>
            <select className="form-input form-select" value={filter} onChange={e=>setFilter(e.target.value)} style={{width:130,padding:'7px 10px',fontSize:'.82rem'}}>
              {['ALL','INFO','SUCCESS','WARNING','ERROR'].map(l=><option key={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Horodatage</th><th>Utilisateur</th><th>Action</th><th>Détail</th><th>Niveau</th></tr></thead>
            <tbody>
              {filtered.map((l,i)=>(
                <tr key={i}>
                  <td style={{fontFamily:'monospace',fontSize:'.75rem',color:'var(--slate)'}}>{l.time}</td>
                  <td style={{fontSize:'.8rem',maxWidth:180,overflow:'hidden',textOverflow:'ellipsis'}}>{l.user}</td>
                  <td><code style={{background:'var(--mist)',padding:'2px 7px',borderRadius:5,fontSize:'.75rem',color:'var(--ink)'}}>{l.action}</code></td>
                  <td style={{fontSize:'.82rem',color:'var(--slate)',maxWidth:280}}>{l.detail}</td>
                  <td><span className={`badge ${LEVEL_B[l.level]}`}>{l.level}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}