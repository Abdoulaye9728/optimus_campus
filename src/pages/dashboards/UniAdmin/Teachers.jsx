import { useState, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Import Supabase

const SPECIALITES = ['Informatique','Mathématiques','Droit','Gestion','Finance','Médecine','Sciences','Lettres','Économie','Physique']
const STATUTS = ['ACTIF','CONGÉ','RETRAITÉ']
const STATUS_B = {ACTIF:'badge-green',CONGÉ:'badge-gold',RETRAITÉ:'badge-slate'}
const EMPTY = {nom:'',prenom:'',email:'',tel:'',specialite:'Informatique',grade:'Maître de conférences',heures:240,status:'ACTIF',photo:null}

function genId(){return 'ENS-'+String(Math.floor(Math.random()*900+100))}

export default function UniAdminTeachers() {
  const [teachers, setTeachers] = useState([]) // Initialisé à vide
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(null)
  const [selected, setSelected] = useState(null)
  const [form, setForm]         = useState(EMPTY)
  const [search, setSearch]     = useState('')
  const [toast, setToast]       = useState(null)

  const showToast = msg=>{ setToast(msg); setTimeout(()=>setToast(null),3000) }

  // ── 1. CHARGEMENT SUPABASE ──
  useEffect(() => {
    fetchTeachers()
  }, [])

  const fetchTeachers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('teachers')
      .select('*')
      .order('nom', { ascending: true })

    if (data) {
      // Mapping SQL (effectuees) vers ton code (effectuées) pour ne rien casser
      setTeachers(data.map(t => ({
        ...t,
        effectuées: t.effectuees 
      })))
    }
    setLoading(false)
  }

  // ── 2. ACTIONS CRUD RÉELLES ──
  const handleSave = async () => {
    if(!form.nom||!form.prenom) return

    const payload = {
      nom: form.nom,
      prenom: form.prenom,
      email: form.email,
      tel: form.tel,
      specialite: form.specialite,
      grade: form.grade,
      heures: Number(form.heures),
      status: form.status
    }

    if (modal === 'add') {
      const { error } = await supabase.from('teachers').insert([{ id: genId(), ...payload, effectuees: 0 }])
      if (!error) showToast(`${form.prenom} ${form.nom} ajouté(e)`)
    } else {
      const { error } = await supabase.from('teachers').update(payload).eq('id', selected.id)
      if (!error) showToast('Dossier mis à jour')
    }

    setModal(null)
    fetchTeachers()
  }

  const handleDelete = async (id) => {
    const t = teachers.find(x=>x.id===id)
    const { error } = await supabase.from('teachers').delete().eq('id', id)
    
    if (!error) {
      showToast(`${t.prenom} ${t.nom} supprimé(e)`)
      fetchTeachers()
    }
    setModal(null)
  }

  const filtered = teachers.filter(t=>!search||`${t.prenom} ${t.nom} ${t.email} ${t.specialite}`.toLowerCase().includes(search.toLowerCase()))

  const F=({label,name,type='text',options})=>(
    <div className="form-group">
      <label className="form-label">{label}</label>
      {options?<select className="form-input form-select" value={form[name]||''} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))}>{options.map(o=><option key={o} value={o}>{o}</option>)}</select>
      :<input className="form-input" type={type} value={form[name]||''} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))} placeholder={label}/>}
    </div>
  )

  if (loading) return <DashLayout title="Enseignants"><div>Chargement de la base enseignants...</div></DashLayout>

  return (
    <DashLayout title="Enseignants" requiredRole="admin_universite">
      {toast&&<div className="fade-in" style={{position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)'}}>✅ {toast}</div>}

      {(modal==='add'||modal==='edit')&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <div className="card" style={{width:'100%',maxWidth:560,borderRadius:14,padding:0}}>
            <div style={{padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div style={{fontFamily:'Syne',fontWeight:800,fontSize:'1rem',color:'var(--ink)'}}>{modal==='add'?'➕ Ajouter un enseignant':'✏️ Modifier'}</div>
              <button onClick={()=>setModal(null)} style={{background:'none',border:'none',fontSize:'1.4rem',cursor:'pointer',color:'var(--slate)'}}>×</button>
            </div>
            <div style={{padding:24}}>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}><F label="Nom" name="nom"/><F label="Prénom" name="prenom"/></div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}><F label="Email" name="email" type="email"/><F label="Téléphone" name="tel"/></div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <F label="Spécialité" name="specialite" options={SPECIALITES}/>
                <F label="Grade" name="grade" options={['Professeur','Maître de conférences','Maître-assistant','Vacataire','Chargé de cours']}/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <F label="Volume horaire annuel" name="heures" type="number"/>
                <F label="Statut" name="status" options={STATUTS}/>
              </div>
              <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:16}}>
                <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
                <button className="btn btn-primary" onClick={handleSave} disabled={!form.nom||!form.prenom}>{modal==='add'?'Ajouter':'Enregistrer'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="dash-page-title">Corps enseignant</div>
      <div className="dash-page-sub">{teachers.length} enseignants · {teachers.filter(t=>t.status==='ACTIF').length} actifs</div>

      <div className="kpi-grid">
        {[
          {label:'Total enseignants',value:teachers.length,sub:`${teachers.filter(t=>t.grade==='Professeur').length} professeurs`,icon:'👨‍🏫',color:'var(--blue)'},
          {label:'En activité',value:teachers.filter(t=>t.status==='ACTIF').length,sub:'Sur le semestre en cours',icon:'✅',color:'var(--green)'},
          {label:'Volume total',value:`${teachers.reduce((s,t)=>s+Number(t.heures),0)}h`,sub:'Réparties sur l\'année',icon:'⏱️',color:'var(--teal)'},
          {label:'Vacataires',value:teachers.filter(t=>t.grade==='Vacataire').length,sub:'Contrats temporaires',icon:'📋',color:'var(--slate)'},
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{display:'flex',justifyContent:'space-between'}}><div className="kpi-label">{k.label}</div><span style={{fontSize:'1.3rem'}}>{k.icon}</span></div>
            <div className="kpi-value" style={{color:k.color}}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{padding:'16px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}>
          <div className="section-title">Liste des enseignants</div>
          <div style={{display:'flex',gap:8}}>
            <input className="form-input" placeholder="🔍 Nom, spécialité…" value={search} onChange={e=>setSearch(e.target.value)} style={{width:200,padding:'7px 12px',fontSize:'.82rem'}}/>
            <button className="btn btn-primary btn-sm" onClick={()=>{setForm(EMPTY);setModal('add')}}>+ Ajouter</button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Enseignant</th><th>Grade</th><th>Spécialité</th><th>Volume horaire</th><th>Progression</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((t,i)=>{
                const pct=Math.round((t.effectuées||0)/t.heures*100)
                return(
                  <tr key={i}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <div style={{width:36,height:36,borderRadius:'50%',overflow:'hidden',background:'var(--mist)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'Syne',fontWeight:700,fontSize:'.8rem',flexShrink:0,border:'1px solid #e8edf4'}}>
                          {t.prenom[0]}{t.nom[0]}
                        </div>
                        <div>
                          <div style={{fontWeight:600,color:'var(--ink)',fontSize:'.9rem'}}>{t.prenom} {t.nom}</div>
                          <div style={{fontSize:'.72rem',color:'var(--slate)'}}>{t.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{fontSize:'.82rem'}}>{t.grade}</td>
                    <td><span className="badge badge-blue" style={{fontSize:'.72rem'}}>{t.specialite}</span></td>
                    <td style={{fontFamily:'Syne',fontWeight:700,fontSize:'.9rem'}}>{t.effectuées||0}h / {t.heures}h</td>
                    <td style={{minWidth:100}}>
                      <div style={{background:'var(--mist)',borderRadius:4,height:8,overflow:'hidden'}}>
                        <div style={{width:`${Math.min(100,pct)}%`,height:'100%',background:pct>=100?'var(--green)':pct>=50?'var(--blue)':'var(--amber)',borderRadius:4}}/>
                      </div>
                      <div style={{fontSize:'.68rem',color:'var(--slate)',marginTop:2}}>{pct}%</div>
                    </td>
                    <td><span className={`badge ${STATUS_B[t.status]}`}>{t.status}</span></td>
                    <td>
                      <div style={{display:'flex',gap:5}}>
                        <button className="btn btn-sm" style={{background:'var(--blue-light)',color:'var(--blue)',border:'none',borderRadius:6,padding:'5px 8px',fontWeight:600,cursor:'pointer',fontSize:'.75rem'}} onClick={()=>{setSelected(t);setForm({...t, heures: t.heures});setModal('edit')}}>✏️</button>
                        <button className="btn btn-sm" style={{background:'var(--red-light)',color:'var(--red)',border:'none',borderRadius:6,padding:'5px 8px',fontWeight:600,cursor:'pointer',fontSize:'.75rem'}} onClick={()=>handleDelete(t.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}