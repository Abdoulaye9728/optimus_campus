import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' 
import DashLayout from '../../../components/Layout/DashLayout'
import useEscapeKey from '../../../hooks/useEscapeKey'

// ── Constantes de Design (Zéro omission) ──────────────────
const TABS = [
  { id:'overview',   label:'Vue d\'ensemble',    icon:'📊' },
  { id:'devices',    label:'Contrôleurs',         icon:'🖥️' },
  { id:'readers',    label:'Lecteurs',             icon:'📡' },
  { id:'badges',     label:'Badges & Cartes',      icon:'💳' },
  { id:'rules',      label:'Règles d\'accès',      icon:'🔐' },
  { id:'log',        label:'Journal d\'accès',     icon:'📋' },
]

const STATUS_LABELS = { 
  ONLINE:'En ligne', OFFLINE:'Hors ligne', 
  ACTIVE:'Actif', BLOCKED:'Bloqué', 
  LOST:'Déclaré perdu', SUSPENDED:'Suspendu' 
}

const EMPTY_DEVICE = { name:'', type:'tcp', ip:'', port:4370, protocol:'TCP/IP', location:'', status:'ONLINE', firmware:'V3.4.2' }
const EMPTY_RULE = { name:'', device_id:'', time_zone:'07:00-20:00', groups:[], status:'ACTIVE', direction:'both' }

function StatusBadge({ status }) {
  const isOk = status === 'ONLINE' || status === 'ACTIVE'
  const isError = status === 'OFFLINE' || status === 'BLOCKED' || status === 'SUSPENDED'
  const cls = isOk ? 'green' : isError ? 'red' : 'slate'
  return <span className={`badge badge-${cls}`}>{STATUS_LABELS[status]||status}</span>
}

// ── Composant Modal Design Origine ───────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.6)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
      <div className="card" style={{ width:'100%',maxWidth:520,maxHeight:'90vh',overflowY:'auto',borderRadius:14,padding:0,boxShadow:'0 20px 50px rgba(0,0,0,0.3)' }}>
        <div style={{ padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--ink)',borderRadius:'14px 14px 0 0' }}>
          <div style={{ fontFamily:'Syne',fontWeight:800,color:'#fff',fontSize:'1rem' }}>{title}</div>
          <button onClick={onClose} style={{ background:'none',border:'none',fontSize:'1.8rem',cursor:'pointer',color:'#fff',lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:24 }}>{children}</div>
      </div>
    </div>
  )
}

export default function AccessControlModule() {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  // États UI
  const [tab, setTab] = useState('overview')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  
  // États CRUD
  const [modal, setModal] = useState(null) // 'add_device'|'edit_device'|'add_rule'|'edit_rule'
  const [form, setForm] = useState({})
  const [selectedItem, setSelectedItem] = useState(null)

  // États Données Supabase
  const [devices, setDevices] = useState([])
  const [readers, setReaders] = useState([])
  const [badges, setBadges] = useState([])
  const [rules, setRules] = useState([])
  const [groups, setGroups] = useState([])
  const [events, setEvents] = useState([])

  useEscapeKey(() => setModal(null))

  const showToast = (msg, type='success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  // ── 1. CHARGEMENT SQL ──
  useEffect(() => {
    fetchAccessControlData()
  }, [])

  const fetchAccessControlData = async () => {
    setLoading(true)
    try {
      const [resDev, resRead, resBadges, resRules, resGroups, resEvents] = await Promise.all([
        supabase.from('devices').select('*').order('name'),
        supabase.from('readers').select('*'),
        supabase.from('badges').select('*, students(nom, prenom)'),
        supabase.from('access_rules').select('*'),
        supabase.from('access_groups').select('*'),
        supabase.from('access_events').select('*').order('timestamp', { ascending: false }).limit(50)
      ])

      if (resDev.data) setDevices(resDev.data)
      if (resRead.data) setReaders(resRead.data.map(r => ({ ...r, controller: r.controller_id })))
      
      if (resBadges.data) {
        setBadges(resBadges.data.map(b => ({
          ...b,
          studentName: b.students ? `${b.students.prenom} ${b.students.nom}` : 'Inconnu',
          matricule: b.student_id,
          cardNumber: b.card_number,
          accessGroups: Array.isArray(b.access_groups) ? b.access_groups : []
        })))
      }

      if (resRules.data) {
        setRules(resRules.data.map(r => ({
          ...r,
          timeStart: r.time_zone?.split('-')[0] || '07:00',
          timeEnd: r.time_zone?.split('-')[1] || '20:00',
          days: ['LUN','MAR','MER','JEU','VEN'],
          groups: Array.isArray(r.groups) ? r.groups : [],
          readers: ['RDR-001A', 'RDR-002A'] 
        })))
      }

      if (resGroups.data) setGroups(resGroups.data.map(g => ({ ...g, memberCount: g.member_count })))
      
      if (resEvents.data) {
        setEvents(resEvents.data.map(e => ({
          ...e,
          time: new Date(e.timestamp).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' }),
          studentName: e.student_name,
          reader: e.reader_id,
          result: e.type,
          method: 'RFID/QR'
        })))
      }
    } finally {
      setLoading(false)
    }
  }

  // ── 2. ACTIONS CRUD RÉELLES ──
  
  // Sauvegarde Contrôleur
  const handleSaveDevice = async () => {
    if(!form.name || !form.ip) return
    const payload = { 
        name: form.name, 
        ip: form.ip, 
        port: Number(form.port), 
        location: form.location, 
        status: form.status,
        protocol: form.protocol,
        firmware: form.firmware
    }

    if (modal === 'add_device') {
      const { error } = await supabase.from('devices').insert([{ id: 'CTR-' + Date.now().toString().slice(-4), ...payload }])
      if (!error) showToast("Nouveau contrôleur enregistré"); else showToast("Erreur SQL", "error")
    } else {
      const { error } = await supabase.from('devices').update(payload).eq('id', selectedItem.id)
      if (!error) showToast("Configuration mise à jour"); else showToast("Erreur SQL", "error")
    }
    setModal(null); fetchAccessControlData()
  }

  // Sauvegarde Règle
  const handleSaveRule = async () => {
    if(!form.name) return
    const payload = {
        name: form.name,
        device_id: form.device_id,
        time_zone: form.time_zone,
        status: form.status,
        direction: form.direction
    }
    if (modal === 'add_rule') {
        const { error } = await supabase.from('access_rules').insert([{ id: 'RULE-' + Date.now().toString().slice(-3), ...payload }])
        if (!error) showToast("Règle ajoutée"); else showToast("Erreur SQL", "error")
    } else {
        const { error } = await supabase.from('access_rules').update(payload).eq('id', selectedItem.id)
        if (!error) showToast("Règle mise à jour"); else showToast("Erreur SQL", "error")
    }
    setModal(null); fetchAccessControlData()
  }

  // Suppression Contrôleur
  const handleDeleteDevice = async (id, name) => {
    if(window.confirm(`Supprimer définitivement le contrôleur ${name} ?`)) {
        const { error } = await supabase.from('devices').delete().eq('id', id)
        if (!error) {
            showToast("Contrôleur supprimé", "error")
            fetchAccessControlData()
        } else {
            showToast("Impossible : lecteurs encore liés en base", "error")
        }
    }
  }

  // Suppression Règle
  const handleDeleteRule = async (id, name) => {
    if(window.confirm(`Supprimer la règle d'accès : ${name} ?`)) {
        const { error } = await supabase.from('access_rules').delete().eq('id', id)
        if (!error) {
            showToast("Règle supprimée", "error")
            fetchAccessControlData()
        }
    }
  }

  // Redémarrage
  const handleRestart = (name) => {
    showToast(`Commande reboot envoyée à ${name}...`, 'success')
  }

  // Activation/Blocage Badge
  const handleToggleBadge = async (badgeId, currentStatus) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE'
    const { error } = await supabase.from('badges').update({ status: newStatus }).eq('id', badgeId)
    if (!error) {
      showToast(`Badge ${newStatus === 'ACTIVE' ? 'activé' : 'bloqué'}`)
      fetchAccessControlData()
    }
  }

  // Activation/Suspension Règle
  const handleToggleRule = async (id, currentStatus) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    const { error } = await supabase.from('access_rules').update({ status: newStatus }).eq('id', id)
    if (!error) {
        showToast(`Règle ${newStatus === 'ACTIVE' ? 'activée' : 'suspendue'}`)
        fetchAccessControlData()
    }
  }

  // KPIs Live
  const onlineDevices = devices.filter(d=>d.status==='ONLINE').length
  const activeReaders = readers.filter(r=>r.status==='ONLINE').length
  const activeBadges = badges.filter(b=>b.status==='ACTIVE').length
  const activeRules = rules.filter(r=>r.status==='ACTIVE').length

  if (loading) return <DashLayout title="Chargement..."><div style={{padding:60, textAlign:'center', fontFamily:'Syne', fontWeight:700}}>Connexion sécurisée à l'infrastructure...</div></DashLayout>

  return (
    <DashLayout title="Contrôle d'Accès Physique" requiredRole="admin_universite">

      {/* Toast Design Origine */}
      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:toast.type==='error'?'var(--red)':'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)' }}>
          {toast.type==='error'?'❌':'✅'} {toast.msg}
        </div>
      )}

      {/* MODAL DISPOSITIF (RESTAURÉ) */}
      {modal?.includes('device') && (
        <Modal title={modal==='add_device' ? '➕ Nouveau Contrôleur' : `✏️ Modifier ${selectedItem?.id}`} onClose={()=>setModal(null)}>
          <div className="form-group"><label className="form-label">Nom du dispositif</label><input className="form-input" value={form.name || ''} onChange={e=>setForm({...form, name:e.target.value})}/></div>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
            <div className="form-group"><label className="form-label">Adresse IP</label><input className="form-input" value={form.ip || ''} onChange={e=>setForm({...form, ip:e.target.value})}/></div>
            <div className="form-group"><label className="form-label">Port TCP</label><input className="form-input" type="number" value={form.port || ''} onChange={e=>setForm({...form, port:e.target.value})}/></div>
          </div>
          <div className="form-group"><label className="form-label">Localisation physique</label><input className="form-input" value={form.location || ''} onChange={e=>setForm({...form, location:e.target.value})}/></div>
          <div className="form-group">
            <label className="form-label">Statut initial</label>
            <select className="form-input form-select" value={form.status} onChange={e=>setForm({...form, status:e.target.value})}>
                <option value="ONLINE">En ligne (Opérationnel)</option>
                <option value="OFFLINE">Hors ligne (Maintenance)</option>
            </select>
          </div>
          <div style={{display:'flex', gap:10, justifyContent:'flex-end', marginTop:20}}>
            <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
            <button className="btn btn-primary" onClick={handleSaveDevice}>Sauvegarder en base SQL</button>
          </div>
        </Modal>
      )}

      {/* MODAL RÈGLE (RESTAURÉ) */}
      {modal?.includes('rule') && (
        <Modal title={modal==='add_rule' ? '➕ Nouvelle Règle' : `✏️ Modifier Règle`} onClose={()=>setModal(null)}>
          <div className="form-group"><label className="form-label">Nom de la règle</label><input className="form-input" value={form.name || ''} onChange={e=>setForm({...form, name:e.target.value})}/></div>
          <div className="form-group"><label className="form-label">Plage Horaire (ex: 08:00-18:00)</label><input className="form-input" value={form.time_zone || ''} onChange={e=>setForm({...form, time_zone:e.target.value})}/></div>
          <div className="form-group">
            <label className="form-label">Affecter au contrôleur</label>
            <select className="form-input form-select" value={form.device_id} onChange={e=>setForm({...form, device_id:e.target.value})}>
                <option value="">Sélectionner...</option>
                {devices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div style={{display:'flex', gap:10, justifyContent:'flex-end', marginTop:20}}>
            <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
            <button className="btn btn-primary" onClick={handleSaveRule}>Activer la règle</button>
          </div>
        </Modal>
      )}

      {/* HEADER STATISTIQUE */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
        <div>
          <div style={{ fontFamily:'Syne', fontWeight:800, fontSize:'1.4rem', color:'var(--ink)' }}>🔐 Contrôle d'Accès Physique</div>
          <div style={{ fontSize:'.83rem', color:'var(--slate)', marginTop:2 }}>Infrastructure Niger · Base de données SQL temps réel</div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <span className={`badge badge-${onlineDevices>0?'green':'red'}`}>{onlineDevices}/{devices.length} contrôleurs actifs</span>
          <span className={`badge badge-${activeReaders>0?'green':'slate'}`}>{activeReaders} lecteurs online</span>
        </div>
      </div>

      {/* TABS (Design 100% Intact) */}
      <div style={{ display:'flex', gap:4, marginBottom:24, borderBottom:'2px solid #e8edf4', paddingBottom:0, overflowX:'auto' }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding:'10px 18px', border:'none', background:'transparent', cursor:'pointer',
            fontFamily:'Syne', fontWeight:700, fontSize:'.85rem', whiteSpace:'nowrap',
            color: tab===t.id ? 'var(--ink)' : 'var(--slate)',
            borderBottom: tab===t.id ? '2px solid var(--gold)' : '2px solid transparent',
            marginBottom:-2, transition:'all .15s'
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ─── TAB: OVERVIEW ─── */}
      {tab==='overview' && (
        <>
          <div className="kpi-grid" style={{ marginBottom:20 }}>
            {[
              { label:'Contrôleurs online', value:`${onlineDevices}/${devices.length}`, icon:'🖥️', color:'var(--green)', sub:'Infrastructure live' },
              { label:'Lecteurs actifs',      value:`${activeReaders}/${readers.length}`,  icon:'📡', color:'var(--blue)',  sub:'Points de passage' },
              { label:'Badges actifs',        value:activeBadges,  icon:'💳', color:'var(--teal)', sub:`${badges.filter(b=>b.status==='BLOCKED').length} révoqués` },
              { label:'Règles d\'accès',      value:activeRules,   icon:'🔐', color:'var(--ink)',  sub:'Protocoles actifs' },
            ].map((k,i) => (
              <div key={i} className="kpi-card">
                <div style={{ display:'flex', justifyContent:'space-between' }}>
                  <div className="kpi-label">{k.label}</div>
                  <span style={{ fontSize:'1.3rem' }}>{k.icon}</span>
                </div>
                <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
                <div className="kpi-sub">{k.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
            <div className="card">
              <div style={{ padding:'14px 24px', borderBottom:'1px solid #e8edf4', fontFamily:'Syne', fontWeight:700 }}>Infrastructure Matérielle</div>
              <div style={{ padding:'8px 0' }}>
                {devices.map(d => (
                  <div key={d.id} style={{ padding:'12px 24px', borderBottom:'1px solid #f5f7fb', display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:10, height:10, borderRadius:'50%', background:d.status==='ONLINE'?'var(--green)':'var(--red)' }}/>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:'.85rem' }}>{d.name}</div>
                      <div style={{ fontSize:'.73rem', color:'var(--slate)' }}>{d.ip} · {d.location}</div>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div style={{ padding:'14px 24px', borderBottom:'1px solid #e8edf4', fontFamily:'Syne', fontWeight:700 }}>Groupes & Permissions</div>
              <div style={{ padding:'8px 0' }}>
                {groups.map(g => (
                  <div key={g.id} style={{ padding:'12px 24px', borderBottom:'1px solid #f5f7fb', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div style={{ fontWeight:600, fontSize:'.85rem' }}>{g.name}</div>
                    <span style={{ background:`${g.color}15`, color:g.color, padding:'2px 8px', borderRadius:12, fontSize:'.72rem', fontWeight:700 }}>{g.memberCount} membres</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── TAB: DEVICES (TOUS LES BOUTONS RÉ-AFFICHÉS) ─── */}
      {tab==='devices' && (
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:20 }}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher contrôleur..." className="form-input" style={{ width:280 }}/>
            <button className="btn btn-primary" onClick={()=>{setForm(EMPTY_DEVICE); setModal('add_device')}}>+ Ajouter un contrôleur</button>
          </div>
          <div style={{ display:'grid', gap:16 }}>
            {devices.filter(d => d.name.toLowerCase().includes(search.toLowerCase())).map(d => {
              const dReaders = readers.filter(r => r.controller === d.id)
              return (
                <div key={d.id} className="card card-p" style={{ borderLeft:`4px solid ${d.status==='ONLINE'?'var(--green)':'var(--red)'}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                    <div>
                      <div style={{ fontFamily:'Syne', fontWeight:700, fontSize: '1.1rem', color:'var(--ink)' }}>{d.name}</div>
                      <div style={{ fontSize:'.8rem', color:'var(--slate)' }}>ID: {d.id} · Localisation: {d.location}</div>
                    </div>
                    {/* BOUTONS D'ACTION RÉ-AFFICHÉS */}
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      <StatusBadge status={d.status} />
                      <button className="btn btn-secondary btn-sm" onClick={()=>{setSelectedItem(d); setForm({...d}); setModal('edit_device')}}>✏️ Modifier</button>
                      {d.status==='ONLINE' && (
                        <button className="btn btn-sm" style={{ background:'var(--blue-light)', color:'var(--blue)', border:'none', borderRadius:6, padding:'5px 10px', fontWeight:600, cursor:'pointer', fontSize:'.75rem' }} 
                                onClick={()=>handleRestart(d.name)}>
                          🔄 Redémarrer
                        </button>
                      )}
                      <button className="btn btn-sm btn-danger" onClick={()=>handleDeleteDevice(d.id, d.name)}>🗑️ Supprimer</button>
                    </div>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
                    {[{L:'Adresse IP',V:d.ip}, {L:'Port TCP',V:d.port}, {L:'Protocole',V:d.protocol}, {L:'Firmware',V:d.firmware}].map((f,i)=>(
                      <div key={i} style={{ background:'var(--mist)', padding:10, borderRadius:8 }}>
                        <div style={{fontSize:'.65rem', color:'var(--slate)'}}>{f.L}</div>
                        <div style={{fontWeight:700, fontSize:'.82rem', fontFamily:'monospace'}}>{f.V}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ─── TAB: READERS ─── */}
      {tab==='readers' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Nom du lecteur</th><th>Salle</th><th>Sens</th><th>Statut</th></tr></thead>
              <tbody>
                {readers.map(r => (
                  <tr key={r.id}>
                    <td><code>{r.id}</code></td>
                    <td><strong>{r.name}</strong></td>
                    <td>{r.room}</td>
                    <td><span className={`badge badge-${r.side==='entry'?'blue':'slate'}`}>{r.side === 'entry' ? 'Entrée' : 'Sortie'}</span></td>
                    <td><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB: BADGES ─── */}
      {tab==='badges' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Étudiant</th><th>Matricule</th><th>Carte</th><th>Statut</th><th>Action</th></tr></thead>
              <tbody>
                {badges.map(b => (
                  <tr key={b.id}>
                    <td><strong>{b.studentName}</strong></td>
                    <td><code>{b.matricule}</code></td>
                    <td>{b.cardNumber}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>
                      <button className="btn btn-sm" style={{ border:'1px solid #ddd' }} onClick={()=>handleToggleBadge(b.id, b.status)}>
                        {b.status === 'ACTIVE' ? '🚫 Bloquer' : '✅ Activer'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB: RULES (BOUTONS MODIFIER/SUPPRIMER RESTAURÉS) ─── */}
      {tab==='rules' && (
        <div style={{ display:'grid', gap:16 }}>
           <button className="btn btn-primary" style={{width:'fit-content', marginBottom:10}} onClick={()=>{setForm(EMPTY_RULE); setModal('add_rule')}}>+ Ajouter une règle d'accès</button>
          {rules.map(r => (
            <div key={r.id} className="card card-p" style={{ borderLeft:`4px solid ${r.status==='ACTIVE'?'var(--green)':'var(--red)'}` }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                <div>
                  <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:'1.1rem' }}>{r.name}</div>
                  <div style={{ fontSize:'.8rem', color:'var(--slate)' }}>ID: {r.id} · Sens: <strong>{r.direction === 'both' ? 'E/S' : 'Entrée'}</strong></div>
                </div>
                <div style={{display:'flex', gap:8, alignItems:'center'}}>
                  <StatusBadge status={r.status} />
                  <button className="btn btn-sm btn-secondary" style={{fontWeight:700}} onClick={()=>handleToggleRule(r.id, r.status)}>
                        {r.status === 'ACTIVE' ? '⏸' : '▶'}
                  </button>
                  <button className="btn btn-sm btn-secondary" onClick={()=>{setSelectedItem(r); setForm({...r}); setModal('edit_rule')}}>✏️</button>
                  <button className="btn btn-sm btn-danger" onClick={()=>handleDeleteRule(r.id, r.name)}>🗑️</button>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                <div style={{ background:'var(--mist)', borderRadius:8, padding:'10px 14px' }}>
                  <div style={{ fontSize:'.68rem', color:'var(--slate)', marginBottom:4 }}>Horaires SQL</div>
                  <div style={{ fontFamily:'Syne', fontWeight:700, fontSize:'.92rem' }}>{r.timeStart} – {r.timeEnd}</div>
                </div>
                <div style={{ background:'var(--mist)', borderRadius:8, padding:'10px 14px' }}>
                  <div style={{ fontSize:'.68rem', color:'var(--slate)', marginBottom:4 }}>Groupes</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                    {r.groups.map(g => <span key={g} className="badge badge-blue" style={{fontSize:'.62rem'}}>{g}</span>)}
                  </div>
                </div>
                <div style={{ background:'var(--mist)', borderRadius:8, padding:'10px 14px' }}>
                  <div style={{ fontSize:'.68rem', color:'var(--slate)', marginBottom:4 }}>Lecteurs</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                    {r.readers.map(rd => <span key={rd} className="badge badge-teal" style={{fontSize:'.62rem'}}>{rd}</span>)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── TAB: LOG ─── */}
      {tab==='log' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Heure</th><th>Étudiant</th><th>Lecteur</th><th>Résultat</th><th>Raison</th></tr></thead>
              <tbody>
                {events.map(e => (
                  <tr key={e.id}>
                    <td><code>{e.time}</code></td>
                    <td><strong>{e.studentName}</strong></td>
                    <td>{e.reader}</td>
                    <td><span className={`badge badge-${e.result==='GRANTED'?'green':'red'}`}>{e.result}</span></td>
                    <td style={{fontSize:'.75rem', color:'var(--slate)'}}>{e.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
    </DashLayout>
  )
}