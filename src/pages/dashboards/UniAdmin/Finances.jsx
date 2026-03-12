import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' // Client Supabase
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'

const collecteData = [
  { m:'Oct',enc:82 },{ m:'Nov',enc:88 },{ m:'Déc',enc:91 },
  { m:'Jan',enc:85 },{ m:'Fév',enc:93 },{ m:'Mar',enc:76 },
]
const METHODES = ['Tous','Orange Money','Wave','Mobile Money','Virement','Caisse','Free Money']
const STATUTS  = ['Tous','PAYÉ','EN ATTENTE','EN RETARD']
const STATUS_B = { 'PAYÉ':'badge-green','EN ATTENTE':'badge-gold','EN RETARD':'badge-red' }

export default function UniAdminFinances() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState([])
  const [search, setSearch] = useState('')
  const [filterSt, setFilterSt] = useState('Tous')
  const [filterMe, setFilterMe] = useState('Tous')
  const [toast, setToast] = useState(null)
  const [showAll, setShowAll] = useState(false)

  // ── 1. CHARGEMENT DEPUIS SUPABASE ──
  useEffect(() => {
    fetchPayments()
  }, [])

  const fetchPayments = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('paiements')
        .select('*, students(nom, prenom)')
        .order('id', { ascending: false })

      if (data) {
        // Mapping pour garder vos noms de variables JS intacts
        const mapped = data.map(p => ({
          id: p.id,
          nom: p.students ? `${p.students.prenom} ${p.students.nom}` : 'Inconnu',
          mat: p.student_id,
          desc: p.description,
          montant: p.montant,
          date: p.date_paiement,
          methode: p.methode,
          statut: p.statut,
          delaiRetard: p.delai_retard || 0
        }))
        setPayments(mapped)
      }
    } catch (err) {
      console.error("Erreur SQL Finances:", err)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  // ── 2. LOGIQUE DE FILTRAGE (Design Intact) ──
  const filtered = useMemo(() => payments.filter(p => {
    const q = search.toLowerCase()
    return (!q || `${p.nom} ${p.mat} ${p.id}`.toLowerCase().includes(q)) &&
           (filterSt === 'Tous' || p.statut === filterSt) &&
           (filterMe === 'Tous' || p.methode === filterMe)
  }), [payments, search, filterSt, filterMe])

  const displayed = showAll ? filtered : filtered.slice(0, 30)

  // ── 3. CALCULS DES INDICATEURS ──
  const totalEnc  = payments.filter(p => p.statut === 'PAYÉ').reduce((s,p) => s + (p.montant || 0), 0)
  const totalAtt  = payments.filter(p => p.statut !== 'PAYÉ').reduce((s,p) => s + (p.montant || 0), 0)
  const nbPayé    = payments.filter(p => p.statut === 'PAYÉ').length
  const nbAttente = payments.filter(p => p.statut === 'EN ATTENTE').length
  const nbRetard  = payments.filter(p => p.statut === 'EN RETARD').length
  const nbImpayés = new Set(payments.filter(p => p.statut === 'EN RETARD').map(p => p.mat)).size
  const total     = payments.length

  const safeTotal = total || 1
  const pieData = [
    { name:'Payé',       value: Math.round(nbPayé   / safeTotal * 100), color:'var(--green)' },
    { name:'En attente', value: Math.round(nbAttente / safeTotal * 100), color:'var(--amber)' },
    { name:'Retard',     value: Math.round(nbRetard  / safeTotal * 100), color:'var(--red)'   },
  ]

  // ── 4. ACTIONS CRUD RÉELLES ──
  const handleValider = async (id) => {
    const { error } = await supabase
      .from('paiements')
      .update({ statut: 'PAYÉ', methode: 'Caisse', date_paiement: new Date().toLocaleDateString('fr-FR') })
      .eq('id', id)

    if (!error) {
      showToast('Paiement validé ✓')
      fetchPayments()
    }
  }

  const exportCSV = () => {
    const rows = [['Réf.','Étudiant','Matricule','Description','Montant XOF','Date','Méthode','Statut']]
    filtered.forEach(p => rows.push([p.id, p.nom, p.mat, p.desc, p.montant, p.date, p.methode, p.statut]))
    const csv  = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob(['\uFEFF'+csv], { type:'text/csv;charset=utf-8' })
    const a    = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'export_finance.csv'; a.click()
    showToast(`${filtered.length} lignes exportées`)
  }

  if (loading) return <DashLayout title="Finances"><div>Chargement du registre financier...</div></DashLayout>

  return (
    <DashLayout title="Finances" requiredRole="admin_universite">
      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)' }}>
          ✅ {toast}
        </div>
      )}

      <div className="dash-page-title">Gestion Financière</div>
      <div className="dash-page-sub">Suivi des {total} paiements SQL · Scolarité 2025-2026</div>

      {nbImpayés > 0 && (
        <div style={{ display:'flex',alignItems:'center',gap:14,background:'linear-gradient(135deg,#c0392b,#e74c3c)',borderRadius:12,padding:'14px 20px',marginBottom:20,marginTop:4 }}>
          <span style={{ fontSize:'1.6rem' }}>🚨</span>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:'Syne',fontWeight:800,color:'#fff',fontSize:'.92rem' }}>
              {nbImpayés} étudiant{nbImpayés>1?'s':''} en retard — accès portique concerné
            </div>
            <div style={{ fontSize:'.78rem',color:'rgba(255,255,255,.75)',marginTop:2 }}>
              Blocage automatique au-delà de 60 jours de retard.
            </div>
          </div>
          <button className="btn btn-sm" onClick={() => navigate('/dashboard/uni-admin/access-control')}
            style={{ background:'rgba(255,255,255,.2)',color:'#fff',border:'1px solid rgba(255,255,255,.35)',flexShrink:0,fontWeight:700 }}>
            🚫 Gérer les accès →
          </button>
        </div>
      )}

      <div className="kpi-grid">
        {[
          { label:'Recettes encaissées', value:`${(totalEnc/1000).toFixed(0)}K XOF`, sub:`${nbPayé} règlements SQL`, icon:'💰', color:'var(--green)' },
          { label:'En attente / retard', value:`${(totalAtt/1000).toFixed(0)}K XOF`, sub:`${nbAttente+nbRetard} lignes`,   icon:'⏳', color:'var(--amber)' },
          { label:'Taux de recouvrement',value:`${total > 0 ? pieData[0].value : 100}%`,  sub:`Objectif : 95%`, icon:'📈', color:'var(--blue)'  },
          { label:'Lignes EN RETARD',    value:nbRetard, sub:`${nbImpayés} étudiant(s)`, icon:'⚠️', color:'var(--red)'   },
        ].map((k,i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}>
              <div className="kpi-label">{k.label}</div>
              <span style={{ fontSize:'1.3rem' }}>{k.icon}</span>
            </div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom:24 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:16 }}>Collecte mensuelle (%)</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={collecteData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/>
              <XAxis dataKey="m" fontSize={12}/><YAxis domain={[60,100]} fontSize={12}/>
              <Tooltip formatter={v => [`${v}%`]}/>
              <Bar dataKey="enc" name="Encaissé" fill="var(--green)" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:16 }}>Répartition des statuts</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value"
                label={({ name, value }) => `${name} ${value}%`} labelLine={false} fontSize={11}>
                {pieData.map((e,i) => <Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip formatter={v => [`${v}%`]}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div style={{ padding:'16px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10 }}>
          <div className="section-title">Transactions ({filtered.length})</div>
          <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
            <input className="form-input" placeholder="🔍 Nom, matricule, ID…"
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ width:200,padding:'7px 12px',fontSize:'.82rem' }}/>
            <select className="form-input form-select" value={filterSt} onChange={e => setFilterSt(e.target.value)} style={{ width:140,padding:'7px 10px',fontSize:'.82rem' }}>
              {STATUTS.map(s => <option key={s}>{s}</option>)}
            </select>
            <select className="form-input form-select" value={filterMe} onChange={e => setFilterMe(e.target.value)} style={{ width:150,padding:'7px 10px',fontSize:'.82rem' }}>
              {METHODES.map(m => <option key={m}>{m}</option>)}
            </select>
            <button className="btn btn-secondary btn-sm" onClick={exportCSV}>📥 Exporter</button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Réf.</th><th>Étudiant</th><th>Description</th>
                <th>Montant (XOF)</th><th>Date</th><th>Méthode</th><th>Statut</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((p,i) => (
                <tr key={i}>
                  <td style={{ fontFamily:'monospace',fontSize:'.72rem',color:'var(--slate)' }}>{p.id}</td>
                  <td>
                    <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.88rem' }}>{p.nom}</div>
                    <div style={{ fontSize:'.7rem',color:'var(--slate)',fontFamily:'monospace' }}>{p.mat}</div>
                  </td>
                  <td style={{ fontSize:'.83rem' }}>{p.desc}</td>
                  <td style={{ fontFamily:'Syne',fontWeight:800,color:'var(--ink)' }}>
                    {(p.montant||0).toLocaleString('fr')}
                  </td>
                  <td style={{ fontSize:'.82rem',color:'var(--slate)' }}>{p.date || '—'}</td>
                  <td style={{ fontSize:'.82rem' }}>{p.methode || '—'}</td>
                  <td>
                    <span className={`badge ${STATUS_B[p.statut] || 'badge-slate'}`}>{p.statut}</span>
                    {p.statut === 'EN RETARD' && p.delaiRetard > 0 && (
                      <div style={{ fontSize:'.65rem',color:'var(--red)',marginTop:2,fontWeight:700 }}>+{p.delaiRetard}j</div>
                    )}
                  </td>
                  <td>
                    <div style={{ display:'flex',gap:5,flexWrap:'wrap' }}>
                      {p.statut !== 'PAYÉ' && (
                        <button className="btn btn-sm"
                          style={{ background:'var(--green-light)',color:'var(--green)',border:'none',borderRadius:6,padding:'5px 8px',fontWeight:600,cursor:'pointer',fontSize:'.75rem' }}
                          onClick={() => handleValider(p.id)}>✓ Valider</button>
                      )}
                      {(p.statut === 'EN RETARD' || p.statut === 'EN ATTENTE') && (
                        <button className="btn btn-sm"
                          style={{ background:'var(--amber-light)',color:'var(--amber)',border:'none',borderRadius:6,padding:'5px 8px',fontWeight:600,cursor:'pointer',fontSize:'.75rem' }}
                          onClick={() => showToast(`Relance envoyée à ${p.nom}`)}>📧</button>
                      )}
                      {p.statut === 'EN RETARD' && (
                        <button className="btn btn-sm"
                          style={{ background:'var(--red-light)',color:'var(--red)',border:'none',borderRadius:6,padding:'5px 8px',fontWeight:600,cursor:'pointer',fontSize:'.75rem' }}
                          onClick={() => showToast(`Badge ${p.mat} bloqué portique`)}
                          title="Bloquer accès portique">🚫</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer du tableau : RÉSUMÉ INTACT */}
        <div style={{ padding:'10px 20px',borderTop:'1px solid #e8edf4',background:'var(--mist)',borderRadius:'0 0 12px 12px',display:'flex',gap:16,fontSize:'.8rem',color:'var(--slate)',flexWrap:'wrap' }}>
          <span>Encaissé SQL : <strong style={{ color:'var(--green)' }}>{totalEnc.toLocaleString('fr')} XOF</strong></span>
          <span>À recouvrer : <strong style={{ color:'var(--amber)' }}>{totalAtt.toLocaleString('fr')} XOF</strong></span>
          <span style={{ marginLeft:'auto' }}>
            <strong style={{ color:'var(--red)' }}>{nbRetard}</strong> EN RETARD ·{' '}
            <strong style={{ color:'var(--amber)' }}>{nbAttente}</strong> EN ATTENTE
          </span>
        </div>
      </div>
    </DashLayout>
  )
}