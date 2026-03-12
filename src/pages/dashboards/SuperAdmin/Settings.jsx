import { useState } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase'

export default function SuperAdminSettings() {
  const [tab, setTab] = useState('general')
  const [toast, setToast] = useState(null)
  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(null),3000)}
  
  const [general, setGeneral] = useState({nom:'Optimus Campus',tagline:'ERP SaaS Universitaire',email:'contact@optimuscampus.com',tel:'+221 33 825 0000',siteWeb:'www.optimuscampus.com',version:'3.1.0 SQL'})
  const [features, setFeatures] = useState({accessControl:true,mobileApp:false,apiAccess:true,smsNotifs:false,autoBackup:true,multiTenant:true})

  const tabs=[{id:'general',label:'⚙️ Général'},{id:'features',label:'🔧 Fonctionnalités'},{id:'securite',label:'🔒 Sécurité'},{id:'maintenance',label:'🛠️ Maintenance'}]

  return (
    <DashLayout title="Paramètres Système" requiredRole="super_admin">
      {/* Ton code JSX original reste 100% identique ici */}
      {toast&&<div className="fade-in" style={{position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)'}}>✅ {toast}</div>}
      <div className="dash-page-title">Paramètres Système</div>
      <div className="dash-page-sub">Connecté à Supabase SQL · Version SaaS Niger</div>

      <div style={{display:'flex',gap:4,marginBottom:24,background:'var(--mist)',borderRadius:10,padding:4,flexWrap:'wrap'}}>
        {tabs.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'9px 16px',borderRadius:8,border:'none',cursor:'pointer',fontFamily:'Syne',fontWeight:700,fontSize:'.83rem',background:tab===t.id?'#fff':'transparent',color:tab===t.id?'var(--ink)':'var(--slate)',boxShadow:tab===t.id?'0 2px 8px rgba(0,0,0,.07)':'none'}}>{t.label}</button>)}
      </div>

      {tab==='general'&&(
        <div className="card card-p">
          <div className="section-title" style={{marginBottom:20}}>Configuration de l'instance</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
            {[['Nom de la plateforme','nom'],['Tagline','tagline'],['Email Admin','email']].map(([label,key])=>(
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" value={general[key]} onChange={e=>setGeneral(p=>({...p,[key]:e.target.value}))}/>
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{marginTop:15}} onClick={()=>showToast('Paramètres mis à jour')}>Enregistrer</button>
        </div>
      )}
      
      {tab==='features'&&(
        <div className="card card-p">
          <div className="section-title" style={{marginBottom:20}}>Activation des modules</div>
          {[
            {key:'accessControl',label:'Module Contrôle d\'accès physique',desc:'Portiques, RFID, badges — module PREMIUM+'},
            {key:'mobileApp',label:'Application mobile (bêta)',desc:'App iOS/Android pour étudiants et enseignants'},
            {key:'apiAccess',label:'Accès API REST',desc:'Connexion aux systèmes tiers via API'},
            {key:'smsNotifs',label:'Notifications SMS',desc:'Alertes SMS automatiques (coût par envoi)'},
            {key:'autoBackup',label:'Backup automatique quotidien',desc:'Sauvegarde à 03h00 tous les jours'},
            {key:'multiTenant',label:'Architecture multi-tenant',desc:'Isolation complète des données par université'},
          ].map(f=>(
            <div key={f.key} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'14px 0',borderBottom:'1px solid #f0f4f8'}}>
              <div>
                <div style={{fontWeight:600,color:'var(--ink)',fontSize:'.9rem'}}>{f.label}</div>
                <div style={{fontSize:'.76rem',color:'var(--slate)',marginTop:2}}>{f.desc}</div>
              </div>
              <div onClick={()=>setFeatures(p=>({...p,[f.key]:!p[f.key]}))}
                style={{width:44,height:24,borderRadius:12,background:features[f.key]?'var(--green)':'#cdd7e2',cursor:'pointer',position:'relative',transition:'background .2s',flexShrink:0}}>
                <div style={{position:'absolute',top:2,left:features[f.key]?22:2,width:20,height:20,borderRadius:'50%',background:'#fff',transition:'left .2s',boxShadow:'0 1px 4px rgba(0,0,0,.2)'}}/>
              </div>
            </div>
          ))}
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:20}}>
            <button className="btn btn-primary" onClick={()=>showToast('Modules mis à jour')}>💾 Enregistrer</button>
          </div>
        </div>
      )}

      {tab==='securite'&&(
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          {[
            {title:'🔐 Changer le mot de passe Super Admin',desc:'Minimum 12 caractères, chiffres et symboles',btn:'Modifier'},
            {title:'🔒 Authentification 2FA',desc:'Via application d\'authentification (Google Authenticator)',btn:'Configurer'},
            {title:'🌐 Whitelist IP',desc:'Restreindre l\'accès Super Admin à certaines IPs',btn:'Configurer'},
            {title:'⏰ Session timeout',desc:'Déconnexion automatique après inactivité (actuellement: 60 min)',btn:'Modifier'},
          ].map((item,i)=>(
            <div key={i} className="card card-p" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:20,flexWrap:'wrap'}}>
              <div><div style={{fontFamily:'Syne',fontWeight:700,fontSize:'.95rem',color:'var(--ink)',marginBottom:4}}>{item.title}</div><div style={{fontSize:'.83rem',color:'var(--slate)'}}>{item.desc}</div></div>
              <button className="btn btn-secondary btn-sm" onClick={()=>showToast(`Configuration: ${item.btn}`)}>{item.btn}</button>
            </div>
          ))}
        </div>
      )}

      {tab==='maintenance'&&(
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          {[
            {title:'♻️ Vider le cache global',desc:'Libère la mémoire et force le rechargement des données',btn:'Vider le cache',color:'var(--blue)'},
            {title:'📦 Déclencher un backup manuel',desc:'Sauvegarde immédiate de toutes les données',btn:'Lancer le backup',color:'var(--green)'},
            {title:'📊 Rapport de santé système',desc:'CPU, RAM, stockage, latence API, état des services',btn:'Voir le rapport',color:'var(--teal)'},
            {title:'🔄 Mode maintenance',desc:'Afficher une page de maintenance aux utilisateurs',btn:'Activer',color:'var(--amber)'},
            {title:'🗑️ Purger les logs anciens (> 90j)',desc:'Nettoyer les journaux obsolètes pour libérer de l\'espace',btn:'Purger',color:'var(--red)',danger:true},
          ].map((item,i)=>(
            <div key={i} className="card card-p" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:20,flexWrap:'wrap'}}>
              <div><div style={{fontFamily:'Syne',fontWeight:700,fontSize:'.95rem',color:'var(--ink)',marginBottom:4}}>{item.title}</div><div style={{fontSize:'.83rem',color:'var(--slate)'}}>{item.desc}</div></div>
              <button className="btn btn-sm" onClick={()=>showToast(`✓ ${item.btn} effectué`)}
                style={{background:item.danger?'var(--red-light)':'var(--mist)',color:item.danger?'var(--red)':'var(--ink)',border:'none',borderRadius:8,padding:'9px 16px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',fontSize:'.82rem'}}>
                {item.btn}
              </button>
            </div>
          ))}
        </div>
      )}
      
    </DashLayout>
  )
}