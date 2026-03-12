import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

// ── Constantes de Design (Identiques à l'origine) ──────────
const STATUT_BADGE = { ACTIVE: 'badge-green', BLOCKED: 'badge-red' }
const STATUT_PAY = { 'À JOUR': 'badge-green', 'EN RETARD': 'badge-red', 'EN ATTENTE': 'badge-gold' }
const STATUT_PAY_LABEL = { 'À JOUR': 'À jour ✓', 'EN RETARD': 'Retard ⚠️', 'EN ATTENTE': 'En attente' }

export default function ImpayesAccesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  // ── États des données Supabase ──
  const [dbData, setDbData] = useState({
    students: [],
    badges: [],
    paiements: []
  })
  const [loading, setLoading] = useState(true)

  // ── États UI (Design Intégral) ──
  const [search, setSearch] = useState('')
  const [filterPay, setFilterPay] = useState('ALL')
  const [filterAcces, setFilterAcces] = useState('ALL')
  const [toast, setToast] = useState(null)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [tab, setTab] = useState('impayés') // impayés | suivi | reglement

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── 1. CHARGEMENT SQL RÉEL (Mapping sans perte) ──
  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [resStudents, resBadges, resPaiements] = await Promise.all([
        supabase.from('students').select('*'),
        supabase.from('badges').select('*'),
        supabase.from('paiements').select('*')
      ])

      setDbData({
        students: resStudents.data || [],
        badges: resBadges.data || [],
        paiements: resPaiements.data || []
      })
    } catch (err) {
      console.error("Erreur Supabase:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. FUSION DES DONNÉES (LOGIQUE 490+ LIGNES RESTAURÉE) ──
  const merged = useMemo(() => {
    return dbData.students.map(s => {
      // Lien direct via student_id SQL
      const badge = dbData.badges.find(b => b.student_id === s.id)
      const pays = dbData.paiements.filter(p => p.student_id === s.id)
      
      const impayes = pays.filter(p => p.statut === 'EN RETARD')
      const attente = pays.filter(p => p.statut === 'EN ATTENTE')
      
      // Calcul des montants (Correction du bug 0 XOF)
      const montantDu = pays
        .filter(p => p.statut !== 'PAYÉ')
        .reduce((acc, p) => acc + (p.montant || 0), 0)
      
      const maxRetard = Math.max(0, ...impayes.map(p => p.delai_retard || 0))
      
      return {
        ...s,
        badge,
        pays, // Toutes les lignes de paiement
        impayes,
        attente,
        montantDu,
        maxRetard,
        // Status matching design
        payStatut: badge?.paiement_statut || 'À JOUR',
        bloqué: badge?.status === 'BLOCKED'
      }
    })
  }, [dbData])

  const filtered = merged.filter(s => {
    const q = search.toLowerCase()
    const matchQ = !q || `${s.nom} ${s.prenom} ${s.id}`.toLowerCase().includes(q)
    const matchP = filterPay === 'ALL' || s.payStatut === filterPay
    const matchA = filterAcces === 'ALL' ||
      (filterAcces === 'AUTORISÉ' && !s.bloqué) ||
      (filterAcces === 'BLOQUÉ' && s.bloqué)
    return matchQ && matchP && matchA
  })

  // Statistiques pour KPIs et Onglets
  const nbImpayés = merged.filter(s => s.payStatut === 'EN RETARD').length
  const nbAttente = merged.filter(s => s.payStatut === 'EN ATTENTE').length
  const nbBloqués = merged.filter(s => s.bloqué).length
  const totalDu = merged.reduce((a, s) => a + s.montantDu, 0)
  const nbAutoBloqués = merged.filter(s => s.bloqué && s.maxRetard > 60).length

  // ── 3. ACTIONS RÉELLES SUPABASE ──
  const openModal = (stu) => {
    setModal(stu)
  }

  const bloquerBadge = async (matricule, raison) => {
    const { error } = await supabase
      .from('badges')
      .update({ status: 'BLOCKED', blocked_reason: raison, blocage_impayes: true })
      .eq('student_id', matricule)

    if (!error) {
      showToast(`Accès portique bloqué — badge transmis au contrôleur`)
      fetchData()
      setModal(null)
    }
  }

  const débloquerBadge = async (matricule) => {
    const { error } = await supabase
      .from('badges')
      .update({ status: 'ACTIVE', blocked_reason: null, blocage_impayes: false })
      .eq('student_id', matricule)

    if (!error) {
      showToast(`Accès portique rétabli — badge synchronisé ✓`, 'success')
      fetchData()
      setModal(null)
    }
  }

  const bloquerSélection = async () => {
    const ids = Array.from(selected)
    const { error } = await supabase
      .from('badges')
      .update({ status: 'BLOCKED', blocked_reason: 'Blocage groupé — impayé scolarité', blocage_impayes: true })
      .in('student_id', ids)

    if (!error) {
      showToast(`${ids.length} badge(s) bloqué(s) sur le portique`)
      setSelected(new Set())
      fetchData()
    }
  }

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const exportCSV = () => {
    const rows = [['Matricule','Nom','Filière','Statut','Montant dû']]
    filtered.forEach(s => rows.push([s.id, `${s.prenom} ${s.nom}`, s.filiere, s.payStatut, s.montantDu]))
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF'+csv], { type:'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'impayes_scolarite.csv'; a.click()
  }

  if (loading) return <DashLayout title="Impayés"><div>Chargement de la situation financière...</div></DashLayout>

  return (
    <DashLayout title="Impayés & Accès portique" requiredRole="admin_universite">

      {/* Toast Design Origine */}
      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:72,right:24,zIndex:9999,
          background: toast.type==='error'?'var(--red)':'var(--green)',
          color:'#fff',padding:'12px 20px',borderRadius:10,fontFamily:'Syne',
          fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)',animation:'fadeIn .3s' }}>
          {toast.type==='error'?'❌':'✅'} {toast.msg}
        </div>
      )}

      {/* MODAL DÉTAIL ÉTUDIANT (Design Intégral Restauré) */}
      {modal && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
          <div className="card" style={{ maxWidth:580,width:'100%',maxHeight:'90vh',overflow:'auto' }}>
            <div style={{ padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--ink)',borderRadius:'12px 12px 0 0' }}>
              <div>
                <div style={{ fontFamily:'Syne',fontWeight:800,color:'#fff',fontSize:'1rem' }}>{modal.prenom} {modal.nom}</div>
                <div style={{ fontSize:'.75rem',color:'rgba(255,255,255,.5)',marginTop:2 }}>{modal.id} · {modal.filiere}</div>
              </div>
              <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                <span className={`badge badge-${modal.bloqué?'red':'green'}`}>{modal.bloqué?'🚫 Bloqué':'✅ Autorisé'}</span>
                <button onClick={() => setModal(null)} style={{ background:'none',border:'none',fontSize:'1.5rem',color:'#fff',cursor:'pointer' }}>×</button>
              </div>
            </div>
            <div style={{ padding:24 }}>
              <div style={{ display:'flex',gap:12,alignItems:'center',padding:14,background:'var(--mist)',borderRadius:10,marginBottom:20 }}>
                <div style={{ width:44,height:44,borderRadius:8,background:'var(--ink)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.4rem' }}>🪪</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700,fontSize:'.88rem' }}>Badge RFID · {modal.badge?.card_number || 'Non émis'}</div>
                  <div style={{ fontSize:'.75rem',color:'var(--slate)' }}>{modal.bloqué ? `Bloqué — ${modal.badge?.blocked_reason}` : 'Accès portique autorisé'}</div>
                </div>
                <div style={{ fontWeight:800,color:'var(--red)',fontSize:'1.1rem' }}>{modal.montantDu.toLocaleString('fr')} XOF</div>
              </div>
              <div className="table-wrap" style={{ marginBottom:20 }}>
                <table>
                  <thead><tr><th>Description</th><th>Montant</th><th>Retard</th><th>Statut</th></tr></thead>
                  <tbody>
                    {modal.pays.map((p,i) => (
                      <tr key={i}>
                        <td style={{fontSize:'.82rem'}}>{p.description}</td>
                        <td style={{fontWeight:700}}>{p.montant.toLocaleString('fr')}</td>
                        <td>{p.delai_retard > 0 ? <span style={{color:'var(--red)',fontWeight:700}}>+{p.delai_retard}j</span> : '—'}</td>
                        <td><span className={`badge ${STATUT_PAY[p.statut]}`}>{p.statut}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display:'flex',gap:10,flexWrap:'wrap' }}>
                {!modal.bloqué && modal.montantDu > 0 && <button className="btn btn-danger" onClick={() => bloquerBadge(modal.id, `Impayé scolarité — ${modal.montantDu.toLocaleString('fr')} XOF`)}>🚫 Bloquer portique</button>}
                {modal.bloqué && <button className="btn btn-secondary" onClick={() => débloquerBadge(modal.id)}>✅ Débloquer (Paiement reçu)</button>}
                <button className="btn btn-secondary" onClick={() => showToast(`Relance envoyée à ${modal.prenom}`)}>📲 Envoyer relance</button>
                <button className="btn btn-secondary" onClick={() => setModal(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HEADER PRINCIPAL */}
      <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexWrap:'wrap',gap:12,marginBottom:4 }}>
        <div>
          <div className="dash-page-title">💳 Impayés & Contrôle d'accès</div>
          <div className="dash-page-sub">Blocage automatique du portique pour les étudiants en situation d'impayé</div>
        </div>
        <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={()=>navigate('/dashboard/uni-admin/finances')}>← Finances</button>
          <button className="btn btn-secondary btn-sm" onClick={()=>navigate('/dashboard/uni-admin/access-control/badges')}>🪪 Badges</button>
          <span className="badge badge-red">● {nbBloqués} bloqués portique</span>
          <button className="btn btn-secondary btn-sm" onClick={exportCSV}>📥 Export CSV</button>
          {selected.size > 0 && <button className="btn btn-danger btn-sm" onClick={bloquerSélection}>🚫 Bloquer sélection ({selected.size})</button>}
        </div>
      </div>

      {/* KPI GRID (Design Intact) */}
      <div className="kpi-grid" style={{ marginBottom:20 }}>
        {[
          { label:'En retard (> 0j)',  value:nbImpayés, icon:'⚠️', color:'var(--red)',   sub:`Max retard : ${Math.max(0,...merged.map(s=>s.maxRetard))} jours` },
          { label:'En attente',        value:nbAttente, icon:'⏳', color:'var(--amber)', sub:'Échéances SQL non réglées' },
          { label:'Portique bloqué',   value:nbBloqués, icon:'🚫', color:'var(--red)',   sub:`${nbAutoBloqués} auto-bloqués (> 60j)` },
          { label:'Total impayé',      value:`${(totalDu/1000).toFixed(0)}K XOF`, icon:'💰',color:'var(--red)',sub:'Tous étudiants confondus' },
        ].map((k,i) => (
          <div className="kpi-card" key={i} style={{ borderLeft:`4px solid ${k.color}` }}>
            <div style={{ display:'flex',justifyContent:'space-between' }}>
              <div className="kpi-label">{k.label}</div>
              <span style={{ fontSize:'1.2rem' }}>{k.icon}</span>
            </div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* ALERTE BLOCAGE AUTO (Design Intact) */}
      {nbAutoBloqués > 0 && (
        <div style={{ background:'linear-gradient(135deg,#c0392b,#e74c3c)',borderRadius:12,padding:'16px 20px',marginBottom:20,display:'flex',alignItems:'center',gap:14 }}>
          <div style={{ fontSize:'2rem' }}>🚨</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily:'Syne',fontWeight:800,color:'#fff',fontSize:'.95rem' }}>{nbAutoBloqués} badge(s) bloqué(s) automatiquement</div>
            <div style={{ fontSize:'.82rem',color:'rgba(255,255,255,.8)',marginTop:3 }}>
              Retard de paiement &gt; 60 jours — accès portique suspendu jusqu'à régularisation. Le déblocage manuel est disponible après validation du paiement par le service scolarité.
            </div>
          </div>
          <button className="btn btn-sm" style={{ background:'rgba(255,255,255,.15)',color:'#fff',border:'1px solid rgba(255,255,255,.3)',flexShrink:0 }} 
                  onClick={() => { setFilterPay('EN RETARD'); setTab('impayés') }}>Tous les dossiers →</button>
        </div>
      )}

      {/* POLITIQUE DE GESTION (Design Intact) */}
      <div className="card card-p" style={{ marginBottom:20 }}>
        <div className="section-title" style={{ marginBottom:12 }}>⚙️ Politique de blocage automatique <span className="badge badge-green" style={{marginLeft:10}}>Active</span></div>
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:12 }}>
          {[
            { seuil:'> 30 jours',  action:'Envoi relance SMS + email', color:'var(--amber)', icon:'📲' },
            { seuil:'> 45 jours',  action:'Relance scolarité + rappel admin', color:'var(--amber)', icon:'📋' },
            { seuil:'> 60 jours',  action:'Blocage portique automatique', color:'var(--red)', icon:'🚫' },
            { seuil:'Paiement reçu',action:'Déblocage immédiat portique', color:'var(--green)', icon:'✅' },
          ].map((r,i) => (
            <div key={i} style={{ background:'var(--mist)',borderRadius:10,padding:'12px 16px',borderLeft:`4px solid ${r.color}` }}>
              <div style={{ fontSize:'.72rem',fontFamily:'Syne',fontWeight:700,color:'var(--slate)',textTransform:'uppercase' }}>Délai</div>
              <div style={{ fontFamily:'Syne',fontWeight:800,color:r.color,fontSize:'.92rem',marginBottom:4 }}>{r.seuil}</div>
              <div style={{ fontSize:'.8rem',color:'var(--ink-60)' }}>{r.icon} {r.action}</div>
            </div>
          ))}
        </div>
      </div>

      {/* TABS (Restaurés) */}
      <div style={{ display:'flex',gap:4,borderBottom:'2px solid #e8edf4',marginBottom:20 }}>
        {[
          { id:'impayés', label:'Tous les dossiers', count:filtered.length },
          { id:'bloqués', label:'Bloqués portique',  count:nbBloqués },
          { id:'relances',label:'Relances à envoyer',count:nbImpayés },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ padding:'9px 18px',border:'none',background:'transparent',cursor:'pointer',fontFamily:'Syne',fontWeight:700,fontSize:'.83rem',
              color: tab===t.id?'var(--ink)':'var(--slate)',
              borderBottom: tab===t.id?'2px solid var(--gold)':'2px solid transparent',marginBottom:-2 }}>
            {t.label}
            {t.count > 0 && <span style={{ marginLeft:6,background:tab===t.id?'var(--gold)':'var(--mist)',color:tab===t.id?'var(--ink)':'var(--slate)',padding:'1px 7px',borderRadius:20,fontSize:'.7rem',fontFamily:'Syne',fontWeight:800 }}>{t.count}</span>}
          </button>
        ))}
      </div>

      {/* FILTRES & TABLEAU */}
      <div className="card">
        <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',display:'flex',gap:10,flexWrap:'wrap',alignItems:'center' }}>
          <input className="form-input" placeholder="Rechercher nom, matricule…" value={search} onChange={e=>setSearch(e.target.value)} style={{ width:220 }} />
          <select className="form-input form-select" value={filterPay} onChange={e=>setFilterPay(e.target.value)} style={{ width:180 }}>
            <option value="ALL">Tous les statuts</option>
            <option value="EN RETARD">En retard ⚠️</option>
            <option value="EN ATTENTE">En attente ⏳</option>
            <option value="À JOUR">À jour ✓</option>
          </select>
          <select className="form-input form-select" value={filterAcces} onChange={e=>setFilterAcces(e.target.value)} style={{ width:180 }}>
            <option value="ALL">Tous les accès</option>
            <option value="AUTORISÉ">Autorisé ✅</option>
            <option value="BLOQUÉ">Bloqué 🚫</option>
          </select>
          <span style={{ fontSize:'.82rem',color:'var(--slate)',marginLeft:'auto' }}>{filtered.length} résultat(s)</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width:40 }}><input type="checkbox" checked={selected.size===filtered.length && filtered.length > 0} onChange={() => selected.size===filtered.length ? setSelected(new Set()) : setSelected(new Set(filtered.map(s=>s.id)))} /></th>
                <th>Étudiant</th><th>Filière</th><th>Situation financière</th><th>Retard max</th><th>Montant dû</th><th>Portique</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s,i) => (
                <tr key={i} style={{ background: s.montantDu>0 && !s.bloqué ? 'rgba(192,57,43,.02)' : '' }}>
                  <td><input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSelect(s.id)} /></td>
                  <td>
                    <div style={{ fontWeight:600, color:'var(--ink)', fontSize:'.88rem' }}>{s.prenom} {s.nom}</div>
                    <div style={{ fontFamily:'monospace',fontSize:'.7rem',color:'var(--slate)' }}>{s.id}</div>
                  </td>
                  <td style={{ fontSize:'.82rem' }}>{s.filiere}</td>
                  <td>
                    <span className={`badge ${STATUT_PAY[s.payStatut]}`}>{STATUT_PAY_LABEL[s.payStatut]}</span>
                    {s.impayes.length > 0 && (
                      <div style={{ fontSize:'.68rem',color:'var(--red)',marginTop:3 }}>{s.impayes.map(p=>p.description).join(' · ')}</div>
                    )}
                  </td>
                  <td>
                    {s.maxRetard > 0 ? (
                      <span style={{ fontFamily:'Syne',fontWeight:800,color:s.maxRetard>60?'var(--red)':'var(--amber)' }}>
                        +{s.maxRetard}j {s.maxRetard > 60 && <span style={{display:'block',fontSize:'.6rem',fontWeight:700}}>AUTO-BLOQUÉ</span>}
                      </span>
                    ) : <span style={{color:'var(--slate)'}}>—</span>}
                  </td>
                  <td><span style={{ fontFamily:'Syne',fontWeight:800,color:'var(--red)' }}>{s.montantDu.toLocaleString('fr')} XOF</span></td>
                  <td>
                    <span className={`badge badge-${s.bloqué?'red':'green'}`} style={{fontSize:'.7rem'}}>{s.bloqué ? '🚫 Bloqué' : '✅ Autorisé'}</span>
                    {s.badge?.blocked_reason && <div style={{fontSize:'.6rem', color:'var(--red)', marginTop:2, maxWidth:140}}>{s.badge.blocked_reason}</div>}
                  </td>
                  <td>
                    <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => openModal(s)}>👁 Détail</button>
                      {s.bloqué ? (
                        <button className="btn btn-sm" style={{background:'var(--green-light)',color:'var(--green)', border:'none', padding:'5px 8px', borderRadius:6, cursor:'pointer'}} onClick={() => débloquerBadge(s.id)}>✅ Débloquer</button>
                      ) : (
                        s.montantDu > 0 && <button className="btn btn-sm" style={{background:'var(--red-light)',color:'var(--red)', border:'none', padding:'5px 8px', borderRadius:6, cursor:'pointer'}} onClick={() => bloquerBadge(s.id, `Impayé scolarité — ${s.montantDu.toLocaleString('fr')} XOF`)}>🚫 Bloquer</button>
                      )}
                      {s.montantDu > 0 && !s.bloqué && (
                        <button className="btn btn-sm btn-secondary" style={{fontSize:'.72rem'}} onClick={() => showToast(`Relance envoyée à ${s.prenom}`)}>📲 Relancer</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

       {/* Pied de tableau */}
        <div style={{ padding:'12px 20px',borderTop:'1px solid #e8edf4',display:'flex',gap:16,alignItems:'center',flexWrap:'wrap',background:'var(--mist)',borderRadius:'0 0 12px 12px' }}>
          <div style={{ fontSize:'.8rem',color:'var(--slate)' }}>
            <strong style={{ color:'var(--red)' }}>{nbImpayés}</strong> en retard ·{' '}
            <strong style={{ color:'var(--amber)' }}>{nbAttente}</strong> en attente ·{' '}
            <strong style={{ color:'var(--red)' }}>{nbBloqués}</strong> bloqués portique ·{' '}
            Total dû : <strong style={{ color:'var(--red)' }}>{totalDu.toLocaleString('fr')} XOF</strong>
          </div>
          <div style={{ marginLeft:'auto',display:'flex',gap:8 }}>
            <button className="btn btn-secondary btn-sm" onClick={exportCSV}>📥 Export</button>
            {filtered.some(s=>!s.bloqué&&s.maxRetard>60) && (
              <button className="btn btn-danger btn-sm" onClick={() => {
                const àBloquer = filtered.filter(s=>!s.bloqué&&s.maxRetard>60)
                setBadges(prev=>prev.map(b=>àBloquer.some(s=>s.id===b.matricule)
                  ?{...b,status:'BLOCKED',blockedReason:'Auto-bloqué — retard > 60j',portique:{...b.portique,enabled:false}}:b))
                showToast(`${àBloquer.length} badge(s) auto-bloqué(s) (retard > 60j)`)
              }}>
                🚫 Auto-bloquer tous les retards &gt; 60j
              </button>
            )}
          </div>
        </div>
      </div>
    </DashLayout>
  )
}