import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase'

export default function UniAdminScolarite() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    pending: 0,
    active: 0,
    total: 0,
    examsToPlan: 0,
    docs: 8 // Gardé en statique car pas de table 'documents' encore
  })

  // ── CHARGEMENT DES COMPTEURS RÉELS ──
  useEffect(() => {
    fetchScolariteStats()
  }, [])

  const fetchScolariteStats = async () => {
    setLoading(true)
    try {
      // 1. Compter les étudiants par statut
      const { data: stdData } = await supabase.from('students').select('status')
      
      // 2. Compter les examens sans salle
      const { data: exData } = await supabase.from('examens').select('salle')

      if (stdData) {
        setStats(prev => ({
          ...prev,
          total: stdData.length,
          active: stdData.filter(s => s.status === 'ACTIF').length,
          pending: stdData.filter(s => s.status === 'PENDING' || s.status === 'EN ATTENTE').length
        }))
      }

      if (exData) {
        setStats(prev => ({
          ...prev,
          examsToPlan: exData.filter(e => !e.salle || e.salle === '').length
        }))
      }
    } catch (error) {
      console.error("Erreur stats scolarité:", error)
    } finally {
      setLoading(false)
    }
  }

  const modules = [
    {icon:'📝',title:'Inscriptions & dossiers',desc:'Validation des dossiers, gestion des inscriptions par filière',count:`${stats.pending} en attente`,color:'var(--amber)',route:'/dashboard/scolarite/inscriptions'},
    {icon:'📅',title:'Emplois du temps',desc:'Planning des cours, gestion des créneaux et des salles',count:'3 conflits',color:'var(--blue)',route:'/dashboard/scolarite/edt'},
    {icon:'📋',title:'Examens & convocations',desc:'Sessions d\'examens, attribution des salles et surveillants',count:`${stats.examsToPlan} à planifier`,color:'var(--red)',route:'/dashboard/scolarite/examens'},
    {icon:'🏆',title:'Notes & résultats',desc:'Saisie des notes, délibérations et publication des résultats',count:'2 à publier',color:'var(--green)',route:'/dashboard/scolarite/notes'},
    {icon:'📄',title:'Documents officiels',desc:'Attestations, relevés de notes, certificats de scolarité',count:`${stats.docs} demandes`,color:'var(--teal)',route:'/dashboard/scolarite/documents'},
  ]

  if (loading) return <DashLayout title="Scolarité"><div>Calcul des indicateurs...</div></DashLayout>

  return (
    <DashLayout title="Scolarité" requiredRole="admin_universite">
      <div className="dash-page-title">Gestion de la Scolarité</div>
      <div className="dash-page-sub">Supervision et accès rapide aux modules de scolarité</div>
      
      <div className="kpi-grid">
        {[
          {label:'Dossiers en attente', value:stats.pending.toString(), sub:'Action requise', icon:'📝', color:'var(--red)'},
          {label:'Étudiants inscrits', value:stats.active.toLocaleString('fr'), sub:`Sur ${stats.total} dossiers`, icon:'✅', color:'var(--green)'},
          {label:'Examens à planifier', value:stats.examsToPlan.toString(), sub:'Sans salle assignée', icon:'📋', color:'var(--amber)'},
          {label:'Documents à traiter', value:stats.docs.toString(), sub:'Attestations & relevés', icon:'📄', color:'var(--blue)'},
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{display:'flex',justifyContent:'space-between'}}><div className="kpi-label">{k.label}</div><span style={{fontSize:'1.3rem'}}>{k.icon}</span></div>
            <div className="kpi-value" style={{color:k.color}}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:14,marginTop:8}}>
        {modules.map((m,i)=>(
          <div key={i} onClick={()=>navigate(m.route)}
            style={{background:'#fff',border:'1px solid #e8edf4',borderRadius:14,padding:20,cursor:'pointer',borderLeft:`4px solid ${m.color}`,transition:'all .15s'}}
            onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow='0 6px 20px rgba(0,0,0,.08)'}}
            onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow=''}}>
            <div style={{width:44,height:44,borderRadius:12,background:m.color+'18',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.4rem',marginBottom:12}}>{m.icon}</div>
            <div style={{fontFamily:'Syne',fontWeight:800,color:'var(--ink)',fontSize:'.95rem',marginBottom:4}}>{m.title}</div>
            <div style={{fontSize:'.8rem',color:'var(--slate)',marginBottom:12,lineHeight:1.5}}>{m.desc}</div>
            <span style={{fontSize:'.75rem',fontWeight:700,padding:'3px 10px',borderRadius:8,background:m.color+'18',color:m.color}}>{m.count}</span>
          </div>
        ))}
      </div>
    </DashLayout>
  )
}