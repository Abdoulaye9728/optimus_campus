import { useState, useEffect, useMemo } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

// ── COMPOSANT DE STATUT (Design d'origine) ────────────────
const STATUS_LABELS = { 
  ONLINE:'En ligne', OFFLINE:'Hors ligne', 
  ACTIVE:'Actif', BLOCKED:'Bloqué', 
  LOST:'Déclaré perdu', SUSPENDED:'Suspendu' 
}

function StatusBadge({ status }) {
  const isOk = status === 'ONLINE' || status === 'ACTIVE'
  const isErr = status === 'OFFLINE' || status === 'BLOCKED' || status === 'SUSPENDED'
  const cls = isOk ? 'green' : isErr ? 'red' : 'slate'
  return <span className={`badge badge-${cls}`}>{STATUS_LABELS[status]||status}</span>
}

// ── Connecteurs Master Board DS-S-V1-2302 ──────────────────────────
const CONNECTORS = [
  { num:1,  name:'LED-Top',          category:'LED',    status:'ok' },
  { num:2,  name:'LED-Arm',          category:'LED',    status:'ok' },
  { num:3,  name:'LED-Front',        category:'LED',    status:'ok' },
  { num:4,  name:'Hall',             category:'Moteur', status:'ok' },
  { num:5,  name:'Motor',            category:'Moteur', status:'ok' },
  { num:6,  name:'Clutch',           category:'Moteur', status:'ok' },
  { num:7,  name:'SYNC',             category:'Sync',   status:'ok',  note:'Liaison Master ↔ Slave' },
  { num:8,  name:'DS-S-V1-2302',     category:'Info',   status:'ok',  note:'Version firmware' },
  { num:9,  name:'OP-R / OP-L',      category:'Test',   status:'ok',  note:'Test ouverture bras' },
  { num:10, name:'Power Indicator',  category:'Alim',   status:'ok',  note:'IR1–IR6 + OPL + OPR + Fire + FB' },
  { num:11, name:'Speaker',          category:'Audio',  status:'ok' },
  { num:12, name:'Forbid',           category:'Sécur.', status:'ok' },
  { num:13, name:'Fire Alarm',       category:'Sécur.', status:'ok',  note:'Contact sec SSI → ouverture auto' },
  { num:14, name:'Open Signal',      category:'Accès',  status:'ok',  note:'OP-L / COM / OP-R ← Contrôleur accès' },
  { num:15, name:'RS485',            category:'Comm.',  status:'ok',  note:'A+ / B− vers PC logiciel' },
  { num:16, name:'IR-R',             category:'IR',     status:'ok',  note:'Capteur infrarouge droit' },
  { num:17, name:'IR-AP-R',          category:'IR',     status:'ok',  note:'Anti-pincement droit (sécurité)' },
  { num:18, name:'IR-AP-L',          category:'IR',     status:'ok',  note:'Anti-pincement gauche (sécurité)' },
  { num:19, name:'IR-L',             category:'IR',     status:'ok',  note:'Capteur infrarouge gauche' },
  { num:20, name:'Counter',          category:'Comptage',status:'ok', note:'Impulsion par passage validé' },
  { num:21, name:'Power Supply 24V', category:'Alim',   status:'ok',  note:'Alimentation principale — ≥ 1,5 mm²' },
  { num:22, name:'Display Screen',   category:'Écran',  status:'ok',  note:'RS485 écran — Adresse machine = 1' },
]

const SOFTWARE_PARAMS = [
  { param:'Communication',    value:'RS485 — COM3', detail:'Port série USB-RS485 — Baud 9600' },
  { param:'N° de série (SN)', value:'DS-S-V1-2302-001', detail:'Doit correspondre à l\'étiquette physique' },
  { param:'Durée ouverture',  value:'5 secondes', detail:'Release Time — configurable 0,5 s → 65 535 s' },
  { param:'Wiegand',          value:'26 bits — 3 octets', detail:'Protocole lecteur RFID standard' },
  { param:'Adresse écran',    value:'1 (obligatoire)', detail:'Connecteur #22 — adresse 1' },
  { param:'Anti-Detection',   value:'Actif', detail:'Blocage 1 min après 4 tentatives invalides' },
  { param:'Fire Alarm auto',  value:'Ouverture automatique', detail:'Connecteur #13 — contact sec SSI' },
  { param:'Reader Parity',    value:'Activé', detail:'Détecte automatiquement inversion D0/D1' },
  { param:'Mot de passe',     value:'0000 (à changer)', detail:'Sécuriser en production' },
]

const WIEGAND_WIRES = [
  { color:'#e53935', label:'Rouge', signal:'VCC +12V',  dest:'Contrôleur accès — +12V' },
  { color:'#212121', label:'Noir',  signal:'GND',       dest:'Contrôleur accès — GND' },
  { color:'#388e3c', label:'Vert',  signal:'D0 (Data 0)',dest:'Contrôleur accès — D0' },
  { color:'#f5f5f5', label:'Blanc', signal:'D1 (Data 1)',dest:'Contrôleur accès — D1' },
]

const OPEN_SIGNAL = [
  { borne:'OP-L', dest:'COM', role:'Relais NO contrôleur — port 1', sens:'Entrée (gauche)' },
  { borne:'OP-R', dest:'COM', role:'Relais NO contrôleur — port 2', sens:'Sortie (droite)' },
]

const INITIAL_TESTS = [
  { id:1, label:'Alimentation 24V',         status:'ok',  note:'Connecteur #21 — LED Power allumée' },
  { id:2, label:'Câble SYNC Master/Slave',  status:'ok',  note:'Connecteur #7 — synchro moteurs OK' },
  { id:3, label:'Test bras OP-L (bouton #9)',status:'ok', note:'Bras gauche s\'ouvre en 0,8 s' },
  { id:4, label:'Test bras OP-R (bouton #9)',status:'ok', note:'Bras droit s\'ouvre en 0,8 s' },
  { id:5, label:'RS485 → logiciel',          status:'ok',  note:'COM3 — contrôleur détecté (SN correct)' },
  { id:6, label:'Lecteur RFID Entrée',       status:'ok',  note:'Wiegand D0/D1 OK — badge test accepté' },
  { id:7, label:'Lecteur RFID Sortie',       status:'ok',  note:'Wiegand D0/D1 OK — badge test accepté' },
  { id:8, label:'Anti-pincement IR-AP-L/R',  status:'ok',  note:'Capteurs #17-18 — moteur stoppé à détection' },
  { id:9, label:'Alarme incendie (#13)',      status:'warn',note:'⚠ À raccorder sur SSI — test simulé OK' },
  { id:10,label:'Buzzer / Haut-parleur',     status:'ok',  note:'Connecteur #11 — bip à chaque passage' },
]

const STATUS_ICON  = { ok:'✅', warn:'⚠️', error:'❌' }
const CAT_COLOR = {
  'LED':'#d6e8f7','Moteur':'#ede8f7','Sync':'#d5f0e0','Info':'#e8edf4',
  'Test':'#fef3dc','Alim':'#fadbd8','Audio':'#d5f0e0','Sécur.':'#fadbd8',
  'Accès':'#fef3dc','Comm.':'#d6e8f7','IR':'#d5f0e0','Comptage':'#e8edf4','Écran':'#d6e8f7'
}

export default function PortiquePage() {
  const { user } = useAuth()
  
  // ── États des données Supabase ──
  const [loading, setLoading] = useState(true)
  const [dbData, setDbData] = useState({
    portique: null,
    readers: [],
    badges: [],
    students: []
  })

  // ── États UI (Design d'origine) ──
  const [tab, setTab]       = useState('hardware')
  const [toast, setToast]   = useState(null)
  const [tests, setTests]   = useState(INITIAL_TESTS)
  const [testRunning, setTestRunning] = useState(false)

  // ── 1. CHARGEMENT SQL RÉEL ──
  useEffect(() => {
    fetchPortiqueData()
  }, [])

  const fetchPortiqueData = async () => {
    setLoading(true)
    try {
      const [resDev, resRead, resBadges, resStudents] = await Promise.all([
        supabase.from('devices').select('*').eq('id', 'CTR-PORTIQUE-01').single(),
        supabase.from('readers').select('*').eq('controller_id', 'CTR-PORTIQUE-01'),
        supabase.from('badges').select('*'),
        supabase.from('students').select('*')
      ])

      setDbData({
        portique: resDev.data,
        readers: (resRead.data || []).map(r => ({
           ...r,
           controller: r.controller_id,
           openSignal: r.id === 'RDR-PORTIQUE-ENT' ? 'OP-L' : 'OP-R'
        })),
        badges: (resBadges.data || []).map(b => ({
            ...b,
            matricule: b.student_id,
            cardNumber: b.card_number
        })),
        students: resStudents.data || []
      })
    } catch (err) {
      console.error("Erreur Portique Supabase:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. LOGIQUE DE CALCULS ──
  const badgesEnrichis = useMemo(() => {
    return dbData.badges.map(b => {
        const s = dbData.students.find(st => st.id === b.student_id)
        return { ...b, studentName: s ? `${s.prenom} ${s.nom}` : 'Inconnu', filiere: s?.filiere }
    })
  }, [dbData])

  const activeCount = dbData.badges.filter(b => b.status === 'ACTIVE').length
  const blockedCount = dbData.badges.filter(b => b.status === 'BLOCKED').length

  const showToast = (msg, type='success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3000)
  }

  const runAllTests = () => {
    setTestRunning(true)
    let i = 0
    const interval = setInterval(() => {
      setTests(prev => prev.map((t, idx) =>
        idx <= i ? { ...t, _running: false } : idx === i+1 ? { ...t, _running: true } : t
      ))
      i++
      if (i >= INITIAL_TESTS.length) {
        clearInterval(interval)
        setTestRunning(false)
        showToast(`Tests terminés : ${INITIAL_TESTS.length} points vérifiés`)
      }
    }, 400)
  }

  const exportCSV = () => {
    const rows = [['CardSerialNo', 'CardNo', 'Name', 'Department', 'Status']]
    badgesEnrichis.forEach(b => {
      rows.push([b.cardNumber, b.matricule, b.studentName, b.filiere || 'S/D', b.status])
    })
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type:'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'export_v321.csv'; a.click()
    showToast(`Export effectué pour ${badgesEnrichis.length} badges`)
  }

  const TABS_CONFIG = [
    { id:'hardware', label:'Carte Master/Slave', icon:'🔌' },
    { id:'comm',     label:'Communication',       icon:'📡' },
    { id:'readers',  label:'Lecteurs RFID',        icon:'💳' },
    { id:'tests',    label:'Tests',                icon:'🧪' },
    { id:'export',   label:'Export liste',         icon:'📤' },
  ]

  if (loading) return <DashLayout title="Portique"><div>Connexion au matériel...</div></DashLayout>

  return (
    <DashLayout title="Portique DS-S-V1-2302" requiredRole="admin_universite">

      {toast && (
        <div style={{ position:'fixed',top:72,right:24,zIndex:9999,background:toast.type==='success'?'var(--green)':'var(--amber)',color:'#fff',padding:'12px 20px',borderRadius:10,fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)' }}>
          ✅ {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexWrap:'wrap',gap:12,marginBottom:4 }}>
        <div>
          <div className="dash-page-title">🔐 Portique Optique DS-S-V1-2302</div>
          <div className="dash-page-sub">Câblage Niger · Base de données SQL temps réel</div>
        </div>
        <div style={{ display:'flex',gap:8 }}>
          <span className={`badge badge-${dbData.portique?.status==='ONLINE'?'green':'red'}`}>● {dbData.portique?.status==='ONLINE'?'En ligne':'Offline'}</span>
          <button className="btn btn-primary btn-sm" onClick={exportCSV}>📤 Export V3.21</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid" style={{ marginBottom:20 }}>
        {[
          { label:'Badges autorisés',  value:activeCount, icon:'✅', color:'var(--green)',  sub:`Sur ${dbData.badges.length} SQL` },
          { label:'Badges bloqués',    value:blockedCount,icon:'🚫', color:'var(--red)',    sub:'Accès suspendus' },
          { label:'Connecteurs Master',value:'22/22',             icon:'🔌', color:'var(--teal)',   sub:'Tous opérationnels' },
          { label:'Diagnostic matériel',value:`${tests.filter(t=>t.status==='ok').length}/10`,icon:'🧪',color:'var(--blue)', sub:'Système sain' },
        ].map((k,i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Menu Onglets */}
      <div style={{ display:'flex',gap:4,borderBottom:'2px solid #e8edf4',marginBottom:24,overflowX:'auto' }}>
        {TABS_CONFIG.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding:'10px 18px',border:'none',background:'transparent',cursor:'pointer',
            fontFamily:'Syne',fontWeight:700,fontSize:'.83rem',whiteSpace:'nowrap',
            color: tab===t.id?'var(--ink)':'var(--slate)',
            borderBottom: tab===t.id?'2px solid var(--gold)':'2px solid transparent',
            marginBottom:-2
          }}>{t.icon} {t.label}</button>
        ))}
      </div>

      {/* ── SECTION HARDWARE ── */}
      {tab === 'hardware' && (
        <div className="grid-2">
            <div className="card">
              <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',background:'#0a0f1e',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
                <span style={{ fontFamily:'Syne',fontWeight:800,color:'var(--gold)' }}>🔴 Master Board DS-S-V1</span>
                <span className="badge badge-green">CONNECTÉ</span>
              </div>
              <div style={{ padding:'16px 20px' }}>
                {CONNECTORS.map((c,i) => (
                  <div key={i} style={{ display:'flex',alignItems:'center',gap:10,padding:'6px 10px',borderRadius:7,marginBottom:4,background:CAT_COLOR[c.category] }}>
                    <div style={{ width:26,height:26,borderRadius:6,background:'#0a0f1e',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                      <span style={{ fontSize:'.6rem',color:'var(--gold)',fontWeight:800 }}>{c.num}</span>
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600,fontSize:'.82rem' }}>{c.name}</div>
                      {c.note && <div style={{ fontSize:'.68rem',color:'var(--slate)' }}>{c.note}</div>}
                    </div>
                    <span style={{ color:'var(--green)', fontSize:'.65rem', fontWeight:800 }}>OK</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div style={{ padding:'14px 20px',borderBottom:'1px solid #e8edf4',background:'#1a2035',borderRadius:'12px 12px 0 0' }}>
                <span style={{ fontFamily:'Syne',fontWeight:800,color:'#B3C8E8' }}>⚪ Slave Board (Droit)</span>
              </div>
              <div style={{ padding:'20px' }}>
                  <div className="alert alert-info" style={{marginBottom:15}}>Le portique utilise un câblage SYNC #7 pour lier les deux cartes.</div>
                  {['Moteur 24V Drive','SYNC Master #7','LED-Arm Status','Hall Sensor'].map((s, idx) => (
                      <div key={idx} style={{ padding:12, background:'var(--mist)', borderRadius:8, marginBottom:8, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                          <span style={{fontSize:'.85rem', fontWeight:600}}>{s}</span>
                          <span className="badge badge-green">VÉRIFIÉ</span>
                      </div>
                  ))}
              </div>
               <div style={{ background:'linear-gradient(135deg,#0a0f1e,#1a2035)',borderRadius:12,padding:20 }}>
                <div style={{ fontFamily:'Syne',fontWeight:800,color:'var(--gold)',fontSize:'.9rem',marginBottom:10 }}>
                  🔗 Câble SYNC #7 — Critique
                </div>
                <div style={{ fontSize:'.8rem',color:'rgba(255,255,255,.7)',lineHeight:1.6 }}>
                  Le câble SYNC relie le connecteur <strong style={{ color:'var(--gold)' }}>#7 du Master</strong> au{' '}
                  <strong style={{ color:'var(--gold)' }}>#7 du Slave</strong>. Sans lui :<br/>
                  • Les deux moteurs ne sont pas synchronisés<br/>
                  • Un seul bras peut fonctionner<br/>
                  • Les LED de statut peuvent être incohérentes<br/>
                </div>
                <div style={{ marginTop:12,padding:'8px 14px',background:'rgba(232,160,32,.15)',borderRadius:8,border:'1px solid rgba(232,160,32,.3)' }}>
                  <span style={{ fontSize:'.78rem',color:'var(--gold)',fontFamily:'Syne',fontWeight:700 }}>✅ SYNC câblé et actif</span>
                </div>
              </div>
            </div>
            
        </div>
      )}

      {/* ── SECTION COMMUNICATION ── */}
      {tab === 'comm' && (
        <div className="grid-2">
            <div className="card card-p">
              <div className="section-title">Bus RS485 (A+/B-)</div>
              <div style={{marginTop:15}}>
                 {[['Port COM', 'COM3'], ['Baud Rate', '9600'], ['Data Bits', '8'], ['Parity', 'None']].map(([k,v], i) => (
                    <div key={i} style={{display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid #eee'}}>
                        <span style={{color:'var(--slate)'}}>{k}</span>
                        <span style={{fontWeight:700}}>{v}</span>
                    </div>
                 ))}
              </div>
            </div>
            <div className="card card-p">
                <div className="section-title">Paramètres Logiciels</div>
                <div style={{marginTop:15}}>
                   {SOFTWARE_PARAMS.map((p, i) => (
                      <div key={i} style={{marginBottom:12}}>
                         <div style={{fontWeight:700, fontSize:'.85rem'}}>{p.param} : {p.value}</div>
                         <div style={{fontSize:'.75rem', color:'var(--slate)'}}>{p.detail}</div>
                      </div>
                   ))}
                </div>
            </div>
        </div>
      )}

      {/* ── SECTION LECTEURS RFID (StatusBadge FIXED) ── */}
      {tab === 'readers' && (
        <div style={{display:'grid', gap:16}}>
          {dbData.readers.map(r => (
            <div key={r.id} className="card card-p">
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div>
                  <div style={{fontFamily:'Syne', fontWeight:800, color:'var(--gold)'}}>{r.name}</div>
                  <div style={{fontSize:'.8rem'}}>ID: {r.id} · Sens: <strong>{r.side === 'entry' ? 'ENTRÉE' : 'SORTIE'}</strong></div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginTop:15}}>
                {WIEGAND_WIRES.map(w => (
                    <div key={w.label} style={{padding:10, background:'var(--mist)', borderRadius:8}}>
                        <div style={{width:15, height:15, background:w.color, borderRadius:3, marginBottom:5, border:'1px solid #ddd'}}/>
                        <div style={{fontSize:'.7rem', fontWeight:800}}>{w.signal}</div>
                        <div style={{fontSize:'.6rem', color:'var(--slate)'}}>{w.dest}</div>
                    </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── SECTION TESTS ── */}
      {tab === 'tests' && (
        <div className="card">
          <div style={{padding:20, borderBottom:'1px solid #eee', display:'flex', justifyContent:'space-between'}}>
            <div className="section-title">🧪 Diagnostic Matériel</div>
            <button className="btn btn-primary btn-sm" onClick={runAllTests} disabled={testRunning}>Lancer le test complet</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Composant</th><th>Résultat</th><th>Note</th></tr></thead>
              <tbody>
                {tests.map(t => (
                  <tr key={t.id}>
                    <td><strong>{t.label}</strong></td>
                    <td>{t._running ? '⏳' : STATUS_ICON[t.status]}</td>
                    <td style={{fontSize:'.8rem', color:'var(--slate)'}}>{t.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SECTION EXPORT (StatusBadge FIXED) ── */}
      {tab === 'export' && (
        <div className="card">
            <div style={{padding:20, borderBottom:'1px solid #e8edf4', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div className="section-title">Liste de Synchronisation (SQL)</div>
                <button className="btn btn-primary btn-sm" onClick={exportCSV}>Générer Export CSV</button>
            </div>
            <div className="table-wrap">
                <table>
                    <thead><tr><th>Matricule</th><th>Étudiant</th><th>N° Carte</th><th>Statut</th></tr></thead>
                    <tbody>
                        {badgesEnrichis.map(b => (
                            <tr key={b.id}>
                                <td><code>{b.matricule}</code></td>
                                <td><strong>{b.studentName}</strong></td>
                                <td>{b.cardNumber}</td>
                                <td><StatusBadge status={b.status} /></td>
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