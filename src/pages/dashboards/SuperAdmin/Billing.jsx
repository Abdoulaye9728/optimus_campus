import { useState, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase' // Import Supabase

const PLANS={
  STARTER:{prix:150000,features:['500 étudiants','1 campus','Support email','Scolarité de base']},
  STANDARD:{prix:350000,features:['3 500 étudiants','3 campus','Support prioritaire','Scolarité + Finance']},
  PREMIUM:{prix:650000,features:['Illimité','Campus illimités','Support 24/7','Tous les modules + API']},
  ENTERPRISE:{prix:null,features:['Sur devis','SLA garanti','Intégrations custom','Dedicated success manager']},
}

export default function SuperAdminBilling() {
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  
  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(null),3000)}

  // Chargement des données réelles
  useEffect(() => {
    async function loadBillingData() {
      setLoading(true)
      const { data } = await supabase.from('tenants').select('*')
      if (data) setTenants(data)
      setLoading(false)
    }
    loadBillingData()
  }, [])

  const total = tenants.reduce((s,t)=>s+(t.mrr || 0),0)

  if (loading) return <DashLayout title="Facturation"><div>Chargement des finances...</div></DashLayout>

  return (
    <DashLayout title="Facturation" requiredRole="super_admin">
      {toast&&<div className="fade-in" style={{position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)'}}>✅ {toast}</div>}
      <div className="dash-page-title">Facturation & Abonnements</div>
      <div className="dash-page-sub">Gestion des abonnements et revenus de la plateforme</div>
      
      <div className="kpi-grid">
        {[
          {label:'MRR total',value:(total/1000).toFixed(0)+'K XOF',sub:'Revenus mensuels SQL',icon:'💰',color:'var(--gold)'},
          {label:'ARR projeté',value:(total*12/1000).toFixed(0)+'K XOF',sub:'Revenus annuels',icon:'📈',color:'var(--green)'},
          {label:'Clients actifs',value:tenants.filter(t=>t.status==='ACTIVE').length,sub:`Sur ${tenants.length} total`,icon:'🏛️',color:'var(--blue)'},
          {label:'Ticket moyen',value:tenants.length > 0 ? Math.round(total/tenants.length/1000)+'K XOF' : '0K',sub:'MRR par client',icon:'📊',color:'var(--teal)'},
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{display:'flex',justifyContent:'space-between'}}><div className="kpi-label">{k.label}</div><span style={{fontSize:'1.3rem'}}>{k.icon}</span></div>
            <div className="kpi-value" style={{color:k.color}}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="section-title" style={{margin:'20px 0 12px'}}>Plans & Tarification</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:14,marginBottom:24}}>
        {Object.entries(PLANS).map(([plan,info])=>(
          <div key={plan} className="card card-p" style={{borderTop:`3px solid ${plan==='PREMIUM'?'var(--gold)':plan==='STANDARD'?'var(--blue)':plan==='ENTERPRISE'?'var(--teal)':'var(--slate)'}`}}>
            <div style={{fontFamily:'Syne',fontWeight:800,fontSize:'1rem',color:'var(--ink)',marginBottom:4}}>{plan}</div>
            <div style={{fontFamily:'Syne',fontWeight:800,fontSize:'1.3rem',color:'var(--gold)',marginBottom:12}}>
              {info.prix?info.prix.toLocaleString('fr')+' XOF/mois':'Sur devis'}
            </div>
            {info.features.map((f,i)=><div key={i} style={{fontSize:'.8rem',color:'var(--slate)',padding:'3px 0'}}>✓ {f}</div>)}
            <div style={{marginTop:12,fontSize:'.82rem',fontWeight:600,color:'var(--teal)'}}>
              {tenants.filter(t=>t.plan===plan).length} client(s) actif(s)
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{padding:'14px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div className="section-title">Factures en cours (Live)</div>
          <button className="btn btn-secondary btn-sm" onClick={()=>showToast('Factures exportées en PDF')}>📥 Exporter</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Université</th><th>Plan</th><th>MRR (XOF)</th><th>Prochain renouvellement</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {tenants.map((t,i)=>(
                <tr key={i}>
                  <td style={{fontWeight:600,color:'var(--ink)'}}>{t.name}</td>
                  <td><span className={`badge ${t.plan==='PREMIUM'?'badge-gold':t.plan==='STANDARD'?'badge-blue':'badge-slate'}`}>{t.plan}</span></td>
                  <td style={{fontFamily:'Syne',fontWeight:800}}>{(t.mrr || 0).toLocaleString('fr')}</td>
                  <td style={{fontSize:'.82rem',color:'var(--slate)'}}>01/04/2026</td>
                  <td><span className={`badge ${t.status==='ACTIVE'?'badge-green':'badge-red'}`}>{t.status}</span></td>
                  <td><button className="btn btn-secondary btn-sm" onClick={()=>showToast(`Facture envoyée à ${t.name}`)}>🧾 Facture</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}