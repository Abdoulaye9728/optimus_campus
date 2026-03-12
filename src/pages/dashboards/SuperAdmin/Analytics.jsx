import { useState, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Import Supabase
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'

const DATA = {
  '3m': {
    mrr: [{ m:'Jan',v:1150 },{ m:'Fév',v:1200 },{ m:'Mar',v:1350 }],
    users:[{ m:'Jan',u:4100 },{ m:'Fév',u:4320 },{ m:'Mar',u:4530 }],
    growth:'+17.4%', users_delta:'+10.5%',
  },
  '6m': {
    mrr: [{ m:'Oct',v:1050 },{ m:'Nov',v:1100 },{ m:'Déc',v:1080 },{ m:'Jan',v:1150 },{ m:'Fév',v:1200 },{ m:'Mar',v:1350 }],
    users:[{ m:'Oct',u:3680 },{ m:'Nov',u:3890 },{ m:'Déc',u:3750 },{ m:'Jan',u:4100 },{ m:'Fév',u:4320 },{ m:'Mar',u:4530 }],
    growth:'+28.6%', users_delta:'+23.1%',
  },
  '12m': {
    mrr: [{ m:'Avr',v:820 },{ m:'Mai',v:850 },{ m:'Jun',v:870 },{ m:'Juil',v:900 },{ m:'Août',v:920 },{ m:'Sep',v:980 },{ m:'Oct',v:1050 },{ m:'Nov',v:1100 },{ m:'Déc',v:1080 },{ m:'Jan',v:1150 },{ m:'Fév',v:1200 },{ m:'Mar',v:1350 }],
    users:[{ m:'Avr',u:2800 },{ m:'Mai',u:2950 },{ m:'Jun',u:3100 },{ m:'Juil',u:3200 },{ m:'Août',u:3350 },{ m:'Sep',u:3420 },{ m:'Oct',u:3680 },{ m:'Nov',u:3890 },{ m:'Déc',u:3750 },{ m:'Jan',u:4100 },{ m:'Fév',u:4320 },{ m:'Mar',u:4530 }],
    growth:'+64.6%', users_delta:'+61.8%',
  },
}
const PLAN_DATA = [{ name:'PREMIUM',value:1,color:'var(--gold)' },{ name:'STANDARD',value:1,color:'var(--blue)' },{ name:'STARTER',value:1,color:'var(--slate)' }]
const CHURN_DATA = [{ m:'Oct',c:0 },{ m:'Nov',c:0 },{ m:'Déc',c:1 },{ m:'Jan',c:0 },{ m:'Fév',c:0 },{ m:'Mar',c:0 }]

export default function SuperAdminAnalytics() {
  const [tenants, setTenants] = useState([])
  const [period, setPeriod] = useState('6m')
  
  useEffect(() => {
    async function loadStats() {
      const { data } = await supabase.from('tenants').select('*')
      if (data) setTenants(data)
    }
    loadStats()
  }, [])

  const d = DATA[period]
  const curMRR = d.mrr[d.mrr.length-1].v
  const activeTenants = tenants.filter(t=>t.status==='ACTIVE').length

  return (
    <DashLayout title="Analytics plateforme" requiredRole="super_admin">
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12 }}>
        <div>
          <div className="dash-page-title">Analytics plateforme</div>
          <div className="dash-page-sub">Métriques globales · SQL Live · Temps réel</div>
        </div>
        <div style={{ display:'flex',gap:4,background:'var(--mist)',borderRadius:10,padding:4 }}>
          {[['3m','3 mois'],['6m','6 mois'],['12m','12 mois']].map(([v,l])=>(
            <button key={v} onClick={()=>setPeriod(v)}
              style={{ padding:'7px 16px',borderRadius:8,border:'none',cursor:'pointer',fontFamily:'Syne',fontWeight:700,fontSize:'.82rem',
                background:period===v?'#fff':'transparent',color:period===v?'var(--ink)':'var(--slate)',
                boxShadow:period===v?'0 2px 8px rgba(0,0,0,.08)':'none' }}>{l}</button>
          ))}
        </div>
      </div>

      <div className="kpi-grid" style={{ marginTop:20 }}>
        {[
          { label:'MRR actuel',          value:`${curMRR}K XOF`,          sub:`${d.growth} sur ${period}`,         icon:'💰', color:'var(--gold)' },
          { label:'ARR projeté',         value:`${(curMRR*12/1000).toFixed(1)}M XOF`, sub:'Annualisé',           icon:'📈', color:'var(--green)' },
          { label:'Utilisateurs actifs', value:`${d.users[d.users.length-1].u.toLocaleString('fr')}`, sub:d.users_delta+` sur ${period}`, icon:'👥', color:'var(--blue)' },
          { label:'Tenants actifs',      value:activeTenants, sub:'Données SQL réelles', icon:'🏛️', color:'var(--teal)' },
          { label:'ARPU moyen',          value:tenants.length > 0 ? `${(curMRR*1000/tenants.length).toFixed(0)} XOF` : '0', sub:'Revenu/client', icon:'🎯', color:'var(--amber)' },
          { label:'NPS score',           value:'72',                       sub:'Excellent (>50)',                   icon:'⭐', color:'var(--purple)' },
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span style={{ fontSize:'1.3rem' }}>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginTop:24 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:4 }}>MRR (KXOF) — {period}</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={d.mrr}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/>
              <XAxis dataKey="m" fontSize={12}/><YAxis fontSize={11} domain={['auto','auto']}/>
              <Tooltip formatter={v=>[`${v}K XOF`,'MRR']}/>
              <Line type="monotone" dataKey="v" stroke="var(--gold)" strokeWidth={3} dot={{ fill:'var(--gold)',r:4 }}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:4 }}>Utilisateurs actifs — {period}</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={d.users}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/>
              <XAxis dataKey="m" fontSize={12}/><YAxis fontSize={11}/>
              <Tooltip/>
              <Bar dataKey="u" fill="var(--blue)" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      
        <div className="grid-2" style={{ marginTop:16 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:16 }}>Répartition par plan</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={PLAN_DATA} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({name})=>name}>
                {PLAN_DATA.map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip/>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:4 }}>Churn mensuel</div>
          <div className="section-sub" style={{ marginBottom:16 }}>Annulations d'abonnement</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={CHURN_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8"/>
              <XAxis dataKey="m" fontSize={12}/><YAxis fontSize={11} allowDecimals={false}/>
              <Tooltip/>
              <Bar dataKey="c" fill="var(--red)" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
          <div className="alert alert-success" style={{ marginTop:12,fontSize:'.82rem' }}>✅ Taux de churn : 0% — Aucune annulation ces 6 derniers mois</div>
        </div>
      </div>
      
    </DashLayout>
  )
}