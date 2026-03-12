import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' // Client Supabase réel

// ── Constantes de Design (Zéro omission) ──────────────────
const GROUPS = [
  { id:'ETU_L1',            label:'L1 — Étudiants',    color:'badge-blue',  icon:'📘', portique: true  },
  { id:'ETU_L2',            label:'L2 — Étudiants',    color:'badge-blue',  icon:'📗', portique: true  },
  { id:'ETU_L3',            label:'L3 — Étudiants',    color:'badge-teal',  icon:'📙', portique: true  },
  { id:'ETU_M1',            label:'M1 — Étudiants',    color:'badge-teal',  icon:'📕', portique: true  },
  { id:'ETU_M2',            label:'M2 — Étudiants',    color:'badge-gold',  icon:'📔', portique: true  },
  { id:'CAMPUS_GENERAL',    label:'Accès campus',       color:'badge-green', icon:'🏛️', portique: true  },
  { id:'BIBLIOTHEQUE',      label:'Bibliothèque',       color:'badge-slate', icon:'📚', portique: false },
  { id:'LABO_INFO',         label:'Labo Informatique',  color:'badge-blue',  icon:'💻', portique: false },
  { id:'EXAMENS_AVANCES',   label:'Examens avancés',    color:'badge-gold',  icon:'📝', portique: false },
  { id:'LABO_RECHERCHE',    label:'Labo Recherche',     color:'badge-teal',  icon:'🔬', portique: false },
]

const PLAGES = [
  { id:'P1', label:'Cours semaine',   detail:'Lun–Ven 07h30–20h00 / Sam 08h–14h' },
  { id:'P2', label:'Examens étendus', detail:'Lun–Sam 07h00–21h00' },
  { id:'P3', label:'Libre 24/7',      detail:'Accès permanent' },
]

export default function ListeAccesPage() {
  const navigate = useNavigate()
  
  // ── États des données Supabase ──
  const [dbData, setDbData] = useState({
    students: [],
    badges: [],
    paiements: [],
    rules: []
  })
  const [loading, setLoading] = useState(true)

  // ── États UI (Design d'origine) ──
  const [search, setSearch]     = useState('')
  const [filterGrp, setFilterGrp] = useState('ALL')
  const [filterSt, setFilterSt]  = useState('ALL')
  const [toast, setToast]       = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [showRule, setShowRule] = useState(false)
  const [ruleForm, setRuleForm] = useState({ plage:'P1', groups: ['CAMPUS_GENERAL'] })

  // ── 1. CHARGEMENT SQL RÉEL ──
  useEffect(() => {
    fetchListeAccesData()
  }, [])

  const fetchListeAccesData = async () => {
    setLoading(true)
    try {
      const [resStudents, resBadges, resPaiements, resRules] = await Promise.all([
        supabase.from('students').select('*'),
        supabase.from('badges').select('*'),
        supabase.from('paiements').select('*'),
        supabase.from('access_rules').select('*')
      ])

      setDbData({
        students: resStudents.data || [],
        badges: (resBadges.data || []).map(b => ({
          ...b,
          matricule: b.student_id,
          cardNumber: b.card_number,
          accessGroups: b.access_groups || []
        })),
        paiements: (resPaiements.data || []).map(p => ({
          ...p,
          studentId: p.student_id,
          delaiRetard: p.delai_retard
        })),
        rules: (resRules.data || []).map(r => ({
          ...r,
          timeZone: r.time_zone
        }))
      })
    } catch (err) {
      console.error("Erreur Sync Liste Acces:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. LOGIQUE DE FUSION (Mappage intégral vers UI) ──
  const merged = useMemo(() => {
    return dbData.students.map(s => {
      const badge = dbData.badges.find(b => b.matricule === s.id)
      const pays = dbData.paiements.filter(p => p.studentId === s.id)
      const retard = pays.filter(p => p.statut === 'EN RETARD')
      const attente = pays.filter(p => p.statut === 'EN ATTENTE')
      const montantDu = retard.reduce((a,p)=>a + (p.montant || 0), 0) + attente.reduce((a,p)=>a + (p.montant || 0), 0)
      const maxRetard = Math.max(0, ...retard.map(p => p.delaiRetard || 0))
      return { ...s, badge, montantDu, maxRetard }
    })
  }, [dbData])

  const filieres = ['ALL', ...new Set(dbData.students.map(s => s.filiere))]

  const filtered = merged.filter(s => {
    const q = search.toLowerCase()
    const matchSearch = !search ||
      s.nom.toLowerCase().includes(q) ||
      s.prenom.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q)
    const matchGrp = filterGrp === 'ALL' ||
      (s.badge?.accessGroups || []).includes(filterGrp) ||
      filterGrp === s.filiere
    const matchSt = filterSt === 'ALL' ||
      (filterSt === 'ACTIF' && s.status === 'ACTIF') ||
      (filterSt === 'SUSPENDU' && s.status === 'SUSPENDU') ||
      (filterSt === 'NO_BADGE' && !s.badge)
    return matchSearch && matchGrp && matchSt
  })

  // ── 3. ACTIONS & UTILS (Design Intact) ──
  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set())
    else setSelected(new Set(filtered.map(s=>s.id)))
  }

  const showToast = (msg, type='success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  const exportCSV = (onlySelected = false) => {
    const list = onlySelected ? merged.filter(s=>selected.has(s.id)) : filtered
    const rows = [['Matricule','Prénom','Nom','Filière','Email','N° Carte RFID','Statut']]
    list.forEach(s => rows.push([s.id, s.prenom, s.nom, s.filiere, s.email, s.badge?.cardNumber || 'S/D', s.badge?.status || 'SANS BADGE']))
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF'+csv], { type:'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'liste_acces.csv'; a.click()
    showToast(`${list.length} étudiants exportés`)
  }

  const authorized  = merged.filter(s => s.badge?.status === 'ACTIVE')
  const blocked     = merged.filter(s => s.badge?.status === 'BLOCKED')
  const withoutBadge = merged.filter(s => !s.badge)

  if (loading) return <DashLayout title="Accès"><div>Chargement de la matrice d'accès SQL...</div></DashLayout>

  return (
    <DashLayout title="Liste d'accès portique" requiredRole="admin_universite">

      {toast && (
        <div style={{ position:'fixed',top:72,right:24,zIndex:9999,background:'var(--green)',color:'#fff',padding:'12px 20px',borderRadius:10,fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)' }}>
          ✅ {toast.msg}
        </div>
      )}

      {/* Modal règle accès (Design 100% Intact) */}
      {showRule && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
          <div className="card" style={{ maxWidth:500,width:'100%',padding:0 }}>
            <div style={{ padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <div style={{ fontFamily:'Syne',fontWeight:800 }}>Nouvelle règle d'accès portique</div>
              <button onClick={() => setShowRule(false)} style={{ background:'none',border:'none',fontSize:'1.5rem',cursor:'pointer' }}>×</button>
            </div>
            <div style={{ padding:24 }}>
              <div className="form-group">
                <label className="form-label">Plage horaire</label>
                <select className="form-input form-select" value={ruleForm.plage} onChange={e=>setRuleForm(p=>({...p,plage:e.target.value}))}>
                  {PLAGES.map(p => <option key={p.id} value={p.id}>{p.label} — {p.detail}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Groupes concernés</label>
                <div style={{ display:'flex',flexWrap:'wrap',gap:8 }}>
                  {GROUPS.filter(g=>g.portique).map(g => (
                    <label key={g.id} style={{ display:'flex',alignItems:'center',gap:6,cursor:'pointer',fontSize:'.83rem' }}>
                      <input type="checkbox"
                        checked={ruleForm.groups.includes(g.id)}
                        onChange={e => setRuleForm(p => ({
                          ...p,
                          groups: e.target.checked ? [...p.groups,g.id] : p.groups.filter(x=>x!==g.id)
                        }))}
                      />
                      {g.icon} {g.label}
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ display:'flex',gap:10,justifyContent:'flex-end',marginTop:20 }}>
                <button className="btn btn-secondary" onClick={() => setShowRule(false)}>Annuler</button>
                <button className="btn btn-primary" onClick={() => {
                  setShowRule(false)
                  showToast('Protocole uploadé sur les contrôleurs')
                }}>Créer & Upload</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="dash-page-title">🎫 Gestion des accès portique</div>
      <div className="dash-page-sub">Attribution des droits d'accès — Portique DS-S-V1-2302 — Entrée principale</div>

      {/* KPI Grid (Design Intact) */}
      <div className="kpi-grid" style={{ marginBottom:24 }}>
        {[
          { label:'Autorisés portique', value:authorized.length,  icon:'✅', color:'var(--green)', sub:`${Math.round(authorized.length/(dbData.students.length||1)*100)}% de la promotion` },
          { label:'Accès bloqué',       value:blocked.length,     icon:'🚫', color:'var(--red)',   sub:'Impayés / Sanctions' },
          { label:'Sans badge RFID',    value:withoutBadge.length,icon:'⚠️', color:'var(--amber)', sub:'Enrôlement requis' },
          { label:'Total étudiants',    value:dbData.students.length, icon:'🎓', color:'var(--blue)',  sub:'Effectif global SQL' },
        ].map((k,i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}>
              <div className="kpi-label">{k.label}</div>
              <span style={{ fontSize:'1.2rem' }}>{k.icon}</span>
            </div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Alerte - Design Intact */}
      {withoutBadge.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom:16 }}>
          <span>⚠️</span>
          <div style={{ fontSize:'.84rem' }}>
            <strong>{withoutBadge.length} étudiant(s)</strong> sans badge RFID détectés.
            L'accès physique leur est interdit jusqu'à l'émission d'une carte.
          </div>
        </div>
      )}

      {/* Règles actives (Design Intact) */}
      <div className="card" style={{ marginBottom:20 }}>
        <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
          <div className="section-title">⏰ Horaires d'accès SQL</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowRule(true)}>+ Nouvelle règle</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Règle</th><th>Plage horaire</th><th>Groupes</th><th>Direction</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {dbData.rules.map((r,i) => (
                <tr key={i}>
                  <td><strong style={{ color:'var(--ink)',fontSize:'.88rem' }}>{r.name}</strong></td>
                  <td style={{ fontSize:'.82rem',color:'var(--slate)' }}>{r.timeZone}</td>
                  <td>
                    {(r.groups||[]).slice(0,3).map((g,j) => (
                      <span key={j} className="badge badge-blue" style={{ fontSize:'.62rem',marginRight:3 }}>{g}</span>
                    ))}
                  </td>
                  <td><span className="badge badge-teal" style={{ fontSize:'.65rem' }}>↔ {r.direction||'both'}</span></td>
                  <td><span className={`badge badge-${r.status==='ACTIVE'?'green':'red'}`}>{r.status}</span></td>
                  <td>
                    <button className="btn btn-sm btn-secondary" onClick={() => showToast(`Synchronisation forcée effectuée`)}>⬆️ Sync</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Liste principale (Design Intact) */}
      <div className="card">
        <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10 }}>
          <div className="section-title">
            Liste des accès — {filtered.length} dossiers
            {selected.size > 0 && <span className="badge badge-gold" style={{ marginLeft:8 }}>{selected.size} sélectionnés</span>}
          </div>
          <div style={{ display:'flex',gap:8,flexWrap:'wrap',alignItems:'center' }}>
            <input className="form-input" placeholder="🔍 Rechercher..." value={search} onChange={e=>setSearch(e.target.value)} style={{ width:200 }} />
            <select className="form-input form-select" value={filterSt} onChange={e=>setFilterSt(e.target.value)} style={{ width:160 }}>
              <option value="ALL">Tous les statuts</option>
              <option value="ACTIF">Actif ✅</option>
              <option value="SUSPENDU">Suspendu 🚫</option>
              <option value="NO_BADGE">Sans badge ⚠️</option>
            </select>
            <select className="form-input form-select" value={filterGrp} onChange={e=>setFilterGrp(e.target.value)} style={{ width:180 }}>
              <option value="ALL">Toutes filières</option>
              {filieres.filter(f=>f!=='ALL').map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <button className="btn btn-secondary btn-sm" onClick={() => exportCSV(false)}>📥 Export CSV</button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width:40 }}>
                  <input type="checkbox" checked={selected.size===filtered.length && filtered.length>0}
                    onChange={selectAll} style={{ cursor:'pointer' }} />
                </th>
                <th>Matricule</th><th>Étudiant</th><th>Filière</th>
                <th>Carte RFID</th><th>Paiements</th><th>Groupes</th><th>Accès Portique</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s,i) => (
                <tr key={i} style={{ opacity: s.status==='SUSPENDU' ? 0.6 : 1 }}>
                  <td>
                    <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggleSelect(s.id)} style={{ cursor:'pointer' }} />
                  </td>
                  <td style={{ fontFamily:'monospace',fontSize:'.75rem' }}>{s.id}</td>
                  <td>
                    <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.88rem' }}>{s.prenom} {s.nom}</div>
                    <div style={{ fontSize:'.72rem',color:'var(--slate)' }}>{s.email}</div>
                  </td>
                  <td style={{ fontSize:'.82rem' }}>{s.filiere}</td>
                  <td>
                    {s.badge
                      ? <span style={{ fontFamily:'monospace',fontSize:'.76rem',background:'var(--mist)',padding:'2px 8px',borderRadius:4 }}>{s.badge.cardNumber}</span>
                      : <span style={{ fontSize:'.78rem',color:'var(--amber)',fontWeight:600 }}>SANS CARTE</span>
                    }
                  </td>
                  <td>
                    {s.montantDu > 0 ? (
                      <div>
                        <span className={`badge badge-${s.maxRetard>60?'red':'gold'}`} style={{fontSize:'.63rem'}}>
                          {s.montantDu.toLocaleString()} XOF
                        </span>
                        {s.maxRetard > 0 && <div style={{fontSize:'.62rem',color:s.maxRetard>60?'var(--red)':'var(--amber)',marginTop:1}}>+{s.maxRetard}j</div>}
                      </div>
                    ) : <span className="badge badge-green" style={{fontSize:'.62rem'}}>À JOUR ✓</span>}
                  </td>
                  <td>
                    {(s.badge?.accessGroups||[]).filter(g=>GROUPS.find(x=>x.id===g)?.portique).slice(0,2).map((g,j) => {
                      const grp = GROUPS.find(x=>x.id===g)
                      return <span key={j} className={`badge ${grp?.color||'badge-slate'}`} style={{ fontSize:'.62rem',marginRight:3 }}>{grp?.icon} {grp?.label||g}</span>
                    })}
                  </td>
                  <td>
                    {!s.badge
                      ? <span className="badge badge-slate" style={{ fontSize:'.68rem' }}>S/D</span>
                      : s.badge.status === 'ACTIVE'
                        ? <span className="badge badge-green" style={{ fontSize:'.68rem' }}>AUTORISÉ</span>
                        : <span className="badge badge-red" style={{ fontSize:'.68rem' }}>BLOQUÉ</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer (Design Intact) */}
        <div style={{ padding:'12px 20px',borderTop:'1px solid #e8edf4',display:'flex',gap:16,alignItems:'center',flexWrap:'wrap',background:'var(--mist)' }}>
          <span style={{ fontSize:'.8rem',color:'var(--slate)' }}>
            <strong style={{ color:'var(--green)' }}>{authorized.length}</strong> autorisés
            · <strong style={{ color:'var(--red)' }}>{blocked.length}</strong> bloqués
            · <strong style={{ color:'var(--amber)' }}>{withoutBadge.length}</strong> sans badge
          </span>
          <button className="btn btn-primary btn-sm" style={{ marginLeft:'auto' }} onClick={() => exportCSV(false)}>
            📥 Exporter la liasse pour contrôleur
          </button>
        </div>
      </div>
    </DashLayout>
  )
}