import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' // Client Supabase

export default function BadgesPage() {
  const navigate = useNavigate()
  
  // ── États des données Supabase ──
  const [dbData, setDbData] = useState({
    badges: [],
    students: [],
    paiements: []
  })
  const [loading, setLoading] = useState(true)
  
  // ── États UI (Design d'origine conservé) ──
  const [search, setSearch] = useState('')
  const [filterSt, setFilterSt] = useState('ALL')
  const [showAdd, setShowAdd]   = useState(false)
  const [form, setForm]         = useState({ studentName:'', matricule:'', cardNumber:'', cardType:'RFID' })
  const [toast, setToast]       = useState(null)

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),3000) }

  // ── 1. CHARGEMENT SQL RÉEL ──
  useEffect(() => {
    fetchBadgesData()
  }, [])

  const fetchBadgesData = async () => {
    setLoading(true)
    try {
      const [resBadges, resStudents, resPaiements] = await Promise.all([
        supabase.from('badges').select('*'),
        supabase.from('students').select('*'),
        supabase.from('paiements').select('*')
      ])

      setDbData({
        badges: resBadges.data || [],
        students: resStudents.data || [],
        paiements: resPaiements.data || []
      })
    } catch (err) {
      console.error("Erreur de chargement des badges:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. LOGIQUE D'ENRICHISSEMENT (Zéro omission) ──
  const enriched = useMemo(() => {
    return dbData.badges.map(b => {
      // Lien avec l'étudiant pour récupérer le nom
      const student = dbData.students.find(s => s.id === b.student_id)
      const studentName = student ? `${student.prenom} ${student.nom}` : 'Inconnu'
      
      // Calcul des impayés (Mapping SQL -> Variables UI)
      const pays    = dbData.paiements.filter(p => p.student_id === b.student_id)
      const retard  = pays.filter(p => p.statut === 'EN RETARD')
      const attente = pays.filter(p => p.statut === 'EN ATTENTE')
      
      const montantDu = retard.reduce((s,p)=>s + (p.montant || 0), 0) + 
                        attente.reduce((s,p)=>s + (p.montant || 0), 0)
      
      const maxRetard = Math.max(0, ...retard.map(p => p.delai_retard || 0))
      
      return { 
        ...b, 
        studentName, 
        matricule: b.student_id,
        cardNumber: b.card_number,
        cardType: b.card_type,
        issuedAt: b.issued_at,
        expiresAt: b.expires_at,
        blockedReason: b.blocked_reason,
        montantDu, 
        maxRetard 
      }
    })
  }, [dbData])

  const filtered = enriched.filter(b => {
    const q = search.toLowerCase()
    const matchQ = !q || b.studentName.toLowerCase().includes(q) || b.matricule.toLowerCase().includes(q) || b.cardNumber.toLowerCase().includes(q)
    const matchSt = filterSt==='ALL' || (filterSt==='ACTIVE'&&b.status==='ACTIVE') || (filterSt==='BLOCKED'&&b.status==='BLOCKED') || (filterSt==='IMPAYE'&&b.montantDu>0)
    return matchQ && matchSt
  })

  // Statistiques KPIs (Live SQL)
  const actifs       = dbData.badges.filter(b=>b.status==='ACTIVE').length
  const bloqués      = dbData.badges.filter(b=>b.status==='BLOCKED').length
  const avecImpayes  = enriched.filter(b=>b.montantDu>0&&b.status==='ACTIVE').length
  const sansInscrits = Math.max(0, dbData.students.length - dbData.badges.length)

  // ── 3. ACTIONS SUPABASE RÉELLES ──
  const toggleBadge = async (id, reason='') => {
    const current = dbData.badges.find(b => b.id === id)
    const wasActive = current?.status === 'ACTIVE'
    const newStatus = wasActive ? 'BLOCKED' : 'ACTIVE'

    const { error } = await supabase
      .from('badges')
      .update({ 
        status: newStatus,
        blocked_reason: wasActive ? (reason || 'Bloqué manuellement') : null
      })
      .eq('id', id)

    if (!error) {
      showToast(wasActive ? 'Badge bloqué — portique mis à jour' : 'Badge réactivé ✓')
      fetchBadgesData()
    }
  }

  const addBadge = async () => {
    if (!form.matricule || !form.cardNumber) return

    const payload = {
      id: `BADGE-${Date.now().toString().slice(-3)}`,
      student_id: form.matricule,
      card_number: form.cardNumber,
      card_type: form.cardType,
      status: 'ACTIVE',
      issued_at: new Date().toISOString().slice(0, 10),
      expires_at: '2027-06-30',
      paiement_statut: 'À JOUR',
      montant_impaye: 0,
      blocage_impayes: false
    }

    const { error } = await supabase.from('badges').insert([payload])

    if (!error) {
      setForm({studentName:'', matricule:'', cardNumber:'', cardType:'RFID'})
      setShowAdd(false)
      showToast('Badge créé et activé sur le portique')
      fetchBadgesData()
    } else {
      showToast('Erreur : Matricule introuvable ou carte déjà assignée', 'error')
    }
  }

  if (loading) return <DashLayout title="Badges"><div>Synchronisation des terminaux de contrôle d'accès...</div></DashLayout>

  return (
    <DashLayout title="Badges & Cartes" requiredRole="admin_universite">
      
      {/* Toast Design Origine */}
      {toast && (
        <div style={{position:'fixed',top:72,right:24,zIndex:9999,background:'var(--green)',color:'#fff',padding:'12px 20px',borderRadius:10,fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)'}}>
          ✅ {toast}
        </div>
      )}

      <div className="dash-page-title">🪪 Badges & Cartes d'accès</div>
      <div className="dash-page-sub">Attribution et gestion des badges RFID — Base SQL temps réel</div>

      {/* Alerte Impayés (Design Intact) */}
      {avecImpayes > 0 && (
        <div style={{display:'flex',alignItems:'center',gap:12,background:'var(--amber-light)',border:'1px solid rgba(212,137,26,.25)',borderLeft:'4px solid var(--amber)',borderRadius:10,padding:'12px 18px',marginBottom:16}}>
          <span style={{fontSize:'1.3rem'}}>⚠️</span>
          <div style={{flex:1}}>
            <div style={{fontFamily:'Syne',fontWeight:700,color:'var(--amber)',fontSize:'.88rem'}}>{avecImpayes} badge(s) actif(s) avec impayés en cours</div>
            <div style={{fontSize:'.78rem',color:'var(--ink-60)',marginTop:2}}>Ces badges ont toujours accès au portique. Gérer les blocages dans le module dédié.</div>
          </div>
          <button className="btn btn-sm btn-secondary" onClick={()=>navigate('/dashboard/uni-admin/impayes-acces')}>Gérer →</button>
        </div>
      )}

      {/* KPI Cards (Design Intact) */}
      <div className="kpi-grid" style={{marginBottom:24}}>
        {[
          {label:'Badges actifs',      value:actifs,       icon:'✅', color:'var(--green)', sub:`Sur ${dbData.students.length} étudiants`},
          {label:'Badges bloqués',     value:bloqués,      icon:'🚫', color:'var(--red)',   sub:'Impayés + sanctions'},
          {label:'Actifs avec impayés',value:avecImpayes,  icon:'⚠️', color:'var(--amber)', sub:'Accès à risque'},
          {label:'Sans badge assigné', value:sansInscrits, icon:'➕', color:'var(--slate)', sub:'À enrôler'},
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{display:'flex',justifyContent:'space-between'}}><div className="kpi-label">{k.label}</div><span style={{fontSize:'1.2rem'}}>{k.icon}</span></div>
            <div className="kpi-value" style={{color:k.color}}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="card">
        {/* Barre de recherche et filtres (Design Intact) */}
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
          <div className="section-title">Badges enregistrés ({filtered.length})</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
            <input className="form-input" placeholder="Nom, matricule, N° carte…" value={search} onChange={e=>setSearch(e.target.value)} style={{width:200}}/>
            <select className="form-input form-select" value={filterSt} onChange={e=>setFilterSt(e.target.value)} style={{width:160}}>
              <option value="ALL">Tous</option>
              <option value="ACTIVE">Actifs</option>
              <option value="BLOCKED">Bloqués</option>
              <option value="IMPAYE">Avec impayés</option>
            </select>
            <button className="btn btn-primary btn-sm" onClick={()=>setShowAdd(!showAdd)}>+ Nouveau badge</button>
          </div>
        </div>

        {/* Formulaire d'ajout (Design Intact) */}
        {showAdd && (
          <div style={{padding:'18px 24px',background:'var(--mist)',borderBottom:'1px solid #e8edf4'}}>
            <div style={{fontFamily:'Syne',fontWeight:700,marginBottom:14,fontSize:'.9rem'}}>Nouveau badge RFID</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:12,marginBottom:14}}>
              {[['Matricule','matricule','ETU-20XX-XXXX'],['N° Carte RFID','cardNumber','A4F2B891']].map(([label,key,ph])=>(
                <div className="form-group" key={key} style={{margin:0}}>
                  <label className="form-label">{label}</label>
                  <input className="form-input" placeholder={ph} value={form[key]} onChange={e=>setForm(p=>({...p,[key]:e.target.value}))}/>
                </div>
              ))}
              <div className="form-group" style={{margin:0}}>
                <label className="form-label">Type</label>
                <select className="form-input form-select" value={form.cardType} onChange={e=>setForm(p=>({...p,cardType:e.target.value}))}>
                  <option value="RFID">RFID</option>
                  <option value="QR">QR Code</option>
                </select>
              </div>
            </div>
            <div style={{display:'flex',gap:8}}>
              <button className="btn btn-primary btn-sm" onClick={addBadge}>Créer et activer</button>
              <button className="btn btn-secondary btn-sm" onClick={()=>setShowAdd(false)}>Annuler</button>
            </div>
          </div>
        )}

        {/* Tableau des Badges (Design Intact) */}
        <div className="table-wrap">
          <table>
            <thead><tr><th>Étudiant</th><th>Matricule</th><th>N° Carte RFID</th><th>Type</th><th>Paiements</th><th>Portique</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.map((b,i)=>(
                <tr key={i} style={{background:b.status==='BLOCKED'?'rgba(192,57,43,.03)':''}}>
                  <td>
                    <strong style={{color:'var(--ink)',fontSize:'.88rem'}}>{b.studentName}</strong>
                    <div style={{fontSize:'.7rem',color:'var(--slate)',marginTop:1}}>Assigné {b.issuedAt||'—'} · expire {b.expiresAt}</div>
                  </td>
                  <td style={{fontFamily:'monospace',fontSize:'.75rem',color:'var(--slate)'}}>{b.matricule}</td>
                  <td>
                    <span style={{fontFamily:'monospace',fontSize:'.78rem',background:'var(--mist)',padding:'3px 8px',borderRadius:4}}>{b.cardNumber}</span>
                  </td>
                  <td><span className="badge badge-slate" style={{fontSize:'.65rem'}}>{b.cardType||'RFID'}</span></td>
                  <td>
                    {b.montantDu > 0 ? (
                      <div>
                        <span className={`badge badge-${b.maxRetard>60?'red':'gold'}`} style={{fontSize:'.65rem'}}>
                          {b.montantDu.toLocaleString('fr')} XOF dû
                        </span>
                        <div style={{fontSize:'.65rem',color:b.maxRetard>60?'var(--red)':'var(--amber)',marginTop:2}}>
                          {b.maxRetard>0?`Retard ${b.maxRetard}j`:'En attente'}
                        </div>
                      </div>
                    ) : <span className="badge badge-green" style={{fontSize:'.65rem'}}>À jour ✓</span>}
                    {b.blockedReason && <div style={{fontSize:'.63rem',color:'var(--red)',marginTop:2,maxWidth:150}}>{b.blockedReason}</div>}
                  </td>
                  <td>
                    <span className={`badge badge-${b.status==='ACTIVE'?'green':'red'}`} style={{fontSize:'.7rem'}}>
                      {b.status==='ACTIVE'?'✅ Autorisé':'🚫 Bloqué'}
                    </span>
                  </td>
                  <td>
                    <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
                      <button className="btn btn-sm" style={{fontSize:'.72rem',background:b.status==='ACTIVE'?'var(--red-light)':'var(--green-light)',color:b.status==='ACTIVE'?'var(--red)':'var(--green)'}}
                        onClick={()=>toggleBadge(b.id, b.montantDu>0?`Impayé — ${b.montantDu.toLocaleString('fr')} XOF`:'')}>
                        {b.status==='ACTIVE'?'🚫 Bloquer':'✅ Activer'}
                      </button>
                      {b.montantDu>0&&b.status==='ACTIVE'&&(
                        <button className="btn btn-sm btn-secondary" style={{fontSize:'.65rem'}} onClick={()=>navigate('/dashboard/uni-admin/impayes-acces')}>💳</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={7} style={{textAlign:'center', padding:30}}>Aucun badge trouvé</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Pied de tableau (Design Intact) */}
        <div style={{padding:'10px 20px',borderTop:'1px solid #e8edf4',background:'var(--mist)',borderRadius:'0 0 12px 12px',display:'flex',gap:16,alignItems:'center',flexWrap:'wrap',fontSize:'.8rem',color:'var(--slate)'}}>
          <span><strong style={{color:'var(--green)'}}>{actifs}</strong> actifs · <strong style={{color:'var(--red)'}}>{bloqués}</strong> bloqués · <strong style={{color:'var(--amber)'}}>{avecImpayes}</strong> avec impayés</span>
          <div style={{marginLeft:'auto',fontSize:'.75rem'}}>💡 Sync temps réel TCP/IP · SQL Cloud</div>
        </div>
      </div>
    </DashLayout>
  )
}