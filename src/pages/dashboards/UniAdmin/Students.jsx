import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import useEscapeKey from '../../../hooks/useEscapeKey'
import { supabase } from '../../../lib/supabase'

// ── Configuration & Constantes ─────────────────────────────
const FILIERES = ['L1 Informatique','L2 Informatique','L3 Informatique','M1 Informatique','M2 Informatique',
  'L1 Droit','L2 Droit','L3 Droit','M1 Droit','L1 Sciences Économiques','L2 Sciences Économiques',
  'L3 Sciences Économiques','L1 Médecine','L2 Médecine','L3 Médecine','M1 Gestion','M2 Finance']
const STATUSES = ['ACTIF','SUSPENDU','DIPLÔMÉ','RETIRÉ']
const STATUS_BADGE = { ACTIF:'badge-green', SUSPENDU:'badge-red', 'DIPLÔMÉ':'badge-teal', RETIRÉ:'badge-slate' }
const EMPTY_FORM = { nom:'', prenom:'', email:'', telephone:'', dateNaissance:'', genre:'M',
  nationalite:'Sénégalaise', filiere:'L1 Informatique', niveau:'L1', annee:'2025-2026',
  status:'ACTIF', photo:null, photoPreview:null }

function genMatricule() {
  return 'ETU-' + new Date().getFullYear() + '-' + String(Math.floor(Math.random()*9000+1000))
}

// ── Composants UI ──────────────────────────────────────────
function Modal({ title, onClose, width=560, children }) {
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(10,15,30,.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16,overflowY:'auto' }}>
      <div className="card" style={{ width:'100%',maxWidth:width,borderRadius:14,padding:0,margin:'auto' }}>
        <div style={{ padding:'18px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',position:'sticky',top:0,background:'#fff',borderRadius:'14px 14px 0 0',zIndex:1 }}>
          <div style={{ fontFamily:'Syne',fontWeight:800,fontSize:'1rem',color:'var(--ink)' }}>{title}</div>
          <button onClick={onClose} style={{ background:'none',border:'none',fontSize:'1.5rem',cursor:'pointer',color:'var(--slate)',lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:24,maxHeight:'75vh',overflowY:'auto' }}>{children}</div>
      </div>
    </div>
  )
}

function Field({ label, name, form, setForm, type='text', options, required }) {
  const val = form[name] ?? ''
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && <span style={{ color:'var(--red)' }}> *</span>}</label>
      {options
        ? <select className="form-input form-select" value={val} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))}>
            {options.map(o=><option key={o} value={o}>{o}</option>)}
          </select>
        : <input className="form-input" type={type} value={val} placeholder={label}
            onChange={e=>setForm(p=>({...p,[name]:e.target.value}))} />
      }
    </div>
  )
}

function StudentForm({ form, setForm }) {
  const photoRef = useRef()
  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => setForm(p => ({ ...p, photo: ev.target.result, photoPreview: ev.target.result }))
    reader.readAsDataURL(file)
  }
  return (
    <div>
      <div style={{ display:'flex',alignItems:'center',gap:16,marginBottom:20,padding:16,background:'var(--mist)',borderRadius:10 }}>
        <div onClick={()=>photoRef.current?.click()} style={{ width:72,height:72,borderRadius:'50%',overflow:'hidden',background:'#e0e8f0',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',border:'2px dashed #cdd7e2',flexShrink:0,fontSize:'1.8rem' }}>
          {(form.photoPreview || form.photo) ? <img src={form.photoPreview || form.photo} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }}/> : '📷'}
        </div>
        <div>
          <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.88rem',marginBottom:4 }}>Photo de l'étudiant</div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={()=>photoRef.current?.click()}>
            {(form.photoPreview || form.photo) ? '🔄 Changer la photo' : '📁 Choisir une photo'}
          </button>
        </div>
        <input ref={photoRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handlePhoto}/>
      </div>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
        <Field label="Nom" name="nom" form={form} setForm={setForm} required />
        <Field label="Prénom" name="prenom" form={form} setForm={setForm} required />
      </div>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
        <Field label="Email" name="email" form={form} setForm={setForm} type="email" required />
        <Field label="Téléphone" name="telephone" form={form} setForm={setForm} type="tel" />
      </div>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
        <Field label="Date de naissance" name="dateNaissance" form={form} setForm={setForm} type="date" />
        <Field label="Genre" name="genre" form={form} setForm={setForm} options={['M','F']} />
      </div>
      <div style={{ display:'grid',gridTemplateColumns:'2fr 1fr',gap:12 }}>
        <Field label="Filière" name="filiere" form={form} setForm={setForm} options={FILIERES} required />
        <Field label="Statut" name="status" form={form} setForm={setForm} options={STATUSES} />
      </div>
      <Field label="Année académique" name="annee" form={form} setForm={setForm} options={['2025-2026','2024-2025','2023-2024']} />
    </div>
  )
}

function CSVImportPanel({ onImport, onClose }) {
  const fileRef = useRef()
  const [rows, setRows] = useState([])
  const [step, setStep] = useState('upload')
  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      const lines = ev.target.result.split('\n')
      const data = lines.slice(1).filter(l => l.trim()).map(line => {
        const cols = line.split(',')
        return { ...EMPTY_FORM, nom: cols[0], prenom: cols[1], email: cols[2], telephone: cols[3], filiere: cols[8]?.trim() || 'L1 Informatique' }
      })
      setRows(data); setStep('preview')
    }
    reader.readAsText(file)
  }
  return (
    <div style={{ textAlign:'center' }}>
      {step === 'upload' ? (
        <div onClick={()=>fileRef.current.click()} style={{ padding:40, border:'2px dashed #ccc', cursor:'pointer' }}>
          📂 Importer un CSV
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={handleFile} />
        </div>
      ) : (
        <button className="btn btn-primary" onClick={() => onImport(rows)}>✅ Confirmer ({rows.length})</button>
      )}
    </div>
  )
}

function PhotoImportPanel({ students, onUpdate, onClose }) {
  const [assignments, setAssignments] = useState({})
  const handleFileForStudent = (id, e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => setAssignments(prev => ({ ...prev, [id]: { preview: ev.target.result } }))
    reader.readAsDataURL(file)
  }
  return (
    <div>
      <div style={{ display:'flex',flexDirection:'column',gap:10,maxHeight:300,overflowY:'auto',marginBottom:16 }}>
        {students.map(s => (
          <div key={s.id} style={{ display:'flex',alignItems:'center',gap:14,padding:10,background:'var(--mist)',borderRadius:10 }}>
            <label style={{ cursor:'pointer' }}>
                <div style={{ width:40,height:40,borderRadius:'50%',overflow:'hidden',background:'#fff',border:assignments[s.id]?'2px solid var(--green)':'1px solid #ddd' }}>
                  <img src={assignments[s.id]?.preview || s.photo || 'https://via.placeholder.com/40'} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                </div>
                <input type="file" accept="image/*" hidden onChange={e=>handleFileForStudent(s.id, e)}/>
            </label>
            <div style={{flex:1}}>{s.prenom} {s.nom}</div>
          </div>
        ))}
      </div>
      <button className="btn btn-primary" onClick={() => onUpdate(assignments)}>💾 Enregistrer</button>
    </div>
  )
}

// ── PAGE PRINCIPALE ────────────────────────────────────────
export default function UniAdminStudents() {
  const { user, seedData } = useAuth()
  const navigate = useNavigate()
  const tenant = seedData?.tenants?.find(t=>t.id===user?.tenant) || { name: 'Optimus Campus' }

  const [students, setStudents] = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(null)
  const [selected, setSelected] = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [search, setSearch]     = useState('')
  const [filterStatus, setFilter] = useState('ALL')
  const [filterFiliere, setFilterFiliere] = useState('ALL')
  const [toast, setToast]       = useState(null)
  const [page, setPage]         = useState(1)
  const PER_PAGE = 6

  useEscapeKey(() => setModal(null))

  // ── 1. CHARGEMENT SQL ──
  useEffect(() => { fetchStudents() }, [])

  const fetchStudents = async () => {
    setLoading(true)
    const { data } = await supabase.from('students').select('*').order('id', { ascending: false })
    if (data) {
      setStudents(data.map(s => ({
        ...s,
        telephone: s.tel,
        dateNaissance: s.date_naissance,
        dateInscription: s.created_at?.slice(0,10) || '2024-09-01'
      })))
    }
    setLoading(false)
  }

  const showToast = (msg, type='success') => { setToast({ msg, type }); setTimeout(()=>setToast(null), 3500) }

  // ── 2. FONCTIONS DE NAVIGATION (FIXED) ──
  const openAdd  = () => { setForm({ ...EMPTY_FORM }); setModal('add') }
  const openEdit = (s) => { setSelected(s); setForm({ ...s, telephone: s.tel, dateNaissance: s.date_naissance }); setModal('edit') }
  const openView = (s) => { setSelected(s); setModal('view') }

  // ── 3. ACTIONS CRUD RÉELLES ──
  const handleSave = async () => {
    if (!form.nom || !form.prenom) return
    const payload = {
      nom: form.nom, prenom: form.prenom, email: form.email, tel: form.telephone,
      filiere: form.filiere, annee: form.annee, status: form.status, genre: form.genre,
      date_naissance: form.dateNaissance, photo: form.photoPreview || form.photo
    }
    if (modal === 'add') {
      await supabase.from('students').insert([{ id: genMatricule(), ...payload }])
    } else {
      await supabase.from('students').update(payload).eq('id', selected.id)
    }
    setModal(null); fetchStudents(); showToast("Enregistré avec succès")
  }

  const handleDelete = async () => {
    await supabase.from('students').delete().eq('id', selected.id)
    setModal(null); fetchStudents(); showToast("Supprimé", 'error')
  }

  const handleToggleStatus = async (s) => {
    const next = s.status === 'ACTIF' ? 'SUSPENDU' : 'ACTIF'
    await supabase.from('students').update({ status: next }).eq('id', s.id)
    fetchStudents(); showToast(`${s.prenom} → ${next}`)
  }

  const handleCSVImport = async (rows) => {
    const toInsert = rows.map(r => ({ id: genMatricule(), ...r, tel: r.telephone }))
    await supabase.from('students').insert(toInsert)
    setModal(null); fetchStudents(); showToast("Importation réussie")
  }

  const handlePhotos = async (assignments) => {
    for (const id in assignments) {
      await supabase.from('students').update({ photo: assignments[id].preview }).eq('id', id)
    }
    setModal(null); fetchStudents(); showToast("Photos mises à jour")
  }

  // Filtrage & Pagination
  const filtered = students.filter(s => {
    const q = search.toLowerCase()
    const mS = !q || `${s.prenom} ${s.nom} ${s.id} ${s.email}`.toLowerCase().includes(q)
    const mSt = filterStatus === 'ALL' || s.status === filterStatus
    const mF = filterFiliere === 'ALL' || s.filiere === filterFiliere
    return mS && mSt && mF
  })

  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const filiereList = ['ALL', ...new Set(students.map(s=>s.filiere))]

  if (loading) return <DashLayout title="Étudiants"><div style={{padding:60, textAlign:'center'}}>Chargement base SQL...</div></DashLayout>

  return (
    <DashLayout title="Gestion des Étudiants" requiredRole="admin_universite">

      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:toast.type==='error'?'var(--red)':'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 24px rgba(0,0,0,.2)' }}>
          {toast.type==='error'?'🗑️':'✅'} {toast.msg}
        </div>
      )}

      {/* Modals */}
      {(modal==='add'||modal==='edit') && (
        <Modal title={modal==='add'?'➕ Ajouter un étudiant':'✏️ Modifier le dossier'} onClose={()=>setModal(null)} width={640}>
          <StudentForm form={form} setForm={setForm}/>
          <div style={{ display:'flex',gap:12,justifyContent:'flex-end',marginTop:20,paddingTop:16,borderTop:'1px solid #e8edf4' }}>
            <button className="btn btn-secondary" onClick={()=>setModal(null)}>Annuler</button>
            <button className="btn btn-primary" onClick={handleSave}>{modal==='add'?'Créer le dossier':'Enregistrer'}</button>
          </div>
        </Modal>
      )}

      {modal==='view' && selected && (
        <Modal title={`👤 Profil de l'étudiant`} onClose={()=>setModal(null)} width={560}>
          <div style={{ display:'flex',gap:16,marginBottom:20 }}>
            <div style={{ width:72,height:72,borderRadius:'50%',overflow:'hidden',background:'var(--mist)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'2rem',flexShrink:0,border:'2px solid #e8edf4' }}>
              {selected.photo ? <img src={selected.photo} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }}/> : '👤'}
            </div>
            <div>
              <div style={{ fontFamily:'Syne',fontWeight:800,fontSize:'1.1rem',color:'var(--ink)' }}>{selected.prenom} {selected.nom}</div>
              <div style={{ fontFamily:'monospace',fontSize:'.82rem',color:'var(--gold)',fontWeight:700,marginBottom:6 }}>{selected.id}</div>
              <span className={`badge ${STATUS_BADGE[selected.status]}`}>{selected.status}</span>
            </div>
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:20 }}>
            {[ ['📧 Email',selected.email],['📞 Téléphone',selected.tel||'—'],['🎂 Naissance',selected.dateNaissance],['📚 Filière',selected.filiere],['📅 Année',selected.annee],['🗓️ Inscription',selected.dateInscription],['⚥ Genre',selected.genre==='M'?'Masculin':'Féminin'] ].map(([k,v])=>(
              <div key={k} style={{ background:'var(--mist)',borderRadius:8,padding:'10px 12px' }}>
                <div style={{ fontSize:'.68rem',color:'var(--slate)',marginBottom:3 }}>{k}</div>
                <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.85rem' }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex',gap:10 }}>
            <button className="btn btn-sm" style={{ background:'var(--blue-light)',color:'var(--blue)',border:'none',padding:'7px 14px',borderRadius:7,fontWeight:600,cursor:'pointer' }}
              onClick={()=>{ setModal('edit'); setForm({...selected, telephone:selected.tel, dateNaissance: selected.date_naissance}) }}>✏️ Modifier</button>
            <button className="btn btn-sm" style={{ background:selected.status==='ACTIF'?'var(--amber-light)':'var(--green-light)',color:selected.status==='ACTIF'?'var(--amber)':'var(--green)',border:'none',padding:'7px 14px',borderRadius:7,fontWeight:600,cursor:'pointer' }}
              onClick={()=>handleToggleStatus(selected)}> {selected.status==='ACTIF'?'🔒 Suspendre':'🔓 Réactiver'} </button>
            <button className="btn btn-sm" style={{ background:'var(--red-light)',color:'var(--red)',border:'none',padding:'7px 14px',borderRadius:7,fontWeight:600,cursor:'pointer' }}
              onClick={()=>setModal('delete')}>🗑️ Supprimer</button>
          </div>
        </Modal>
      )}

      {modal==='delete' && selected && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:1100,display:'flex',alignItems:'center',justifyContent:'center',padding:20 }}>
          <div className="card" style={{ maxWidth:400,width:'100%',padding:28,borderRadius:14,textAlign:'center' }}>
            <div style={{ fontSize:'2.5rem',marginBottom:12 }}>🗑️</div>
            <div style={{ fontFamily:'Syne',fontWeight:800,fontSize:'1rem',color:'var(--ink)',marginBottom:8 }}>
              Supprimer "{selected.prenom} {selected.nom}" ?
            </div>
            <div style={{ fontSize:'.85rem',color:'var(--slate)',marginBottom:20 }}>Cette action est irréversible. Le dossier sera définitivement supprimé.</div>
            <div style={{ display:'flex',gap:12,justifyContent:'center' }}>
              <button className="btn btn-secondary" onClick={()=>setModal('view')}>Annuler</button>
              <button className="btn btn-danger" onClick={handleDelete}>Supprimer définitivement</button>
            </div>
          </div>
        </div>
      )}

      {modal==='csv' && <Modal title="📥 Import CSV" onClose={()=>setModal(null)} width={620}><CSVImportPanel onImport={handleCSVImport} onClose={()=>setModal(null)}/></Modal>}
      {modal==='photos' && <Modal title="📸 Import Photos" onClose={()=>setModal(null)} width={580}><PhotoImportPanel students={students} onUpdate={handlePhotos} onClose={()=>setModal(null)}/></Modal>}

      {/* Header Origine */}
      <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexWrap:'wrap',gap:12,marginBottom:4 }}>
        <div>
          <div className="dash-page-title">Gestion des Étudiants</div>
          <div className="dash-page-sub">{tenant.name} · {students.length} dossiers SQL</div>
        </div>
        <div style={{ display:'flex',gap:10,flexWrap:'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={()=>setModal('photos')}>📸 Photos</button>
          <button className="btn btn-secondary btn-sm" onClick={()=>setModal('csv')}>📥 CSV</button>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Ajouter un étudiant</button>
        </div>
      </div>

      {/* KPIs Origine */}
      <div className="kpi-grid" style={{ marginTop:20 }}>
        {[
          { label:'Total étudiants', value:students.length, sub:`${students.filter(s=>s.status==='ACTIF').length} actifs`, color:'var(--blue)', icon:'🎓' },
          { label:'Actifs',          value:students.filter(s=>s.status==='ACTIF').length, sub:'Dossiers valides', color:'var(--green)', icon:'✅' },
          { label:'Suspendus',       value:students.filter(s=>s.status==='SUSPENDU').length, sub:'Accès bloqués', color:'var(--red)', icon:'🔒' },
          { label:'Filieres',        value:new Set(students.map(s=>s.filiere)).size, sub:'Programmes', color:'var(--teal)', icon:'📚' },
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span style={{ fontSize:'1.3rem' }}>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Filters Origine */}
      <div style={{ display:'flex',gap:10,flexWrap:'wrap',marginBottom:16,alignItems:'center',marginTop:20 }}>
        <input className="form-input" placeholder="🔍 Rechercher..." value={search}
          onChange={e=>{ setSearch(e.target.value); setPage(1) }} style={{ flex:1,minWidth:220,padding:'9px 14px',fontSize:'.85rem' }}/>
        <select className="form-input form-select" value={filterStatus} onChange={e=>{ setFilter(e.target.value); setPage(1) }} style={{ width:150,padding:'9px 12px',fontSize:'.85rem' }}>
          <option value="ALL">Tous statuts</option>
          {STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-input form-select" value={filterFiliere} onChange={e=>{ setFilterFiliere(e.target.value); setPage(1) }} style={{ width:200,padding:'9px 12px',fontSize:'.85rem' }}>
          {filiereList.map(f=><option key={f} value={f}>{f==='ALL'?'Toutes filières':f}</option>)}
        </select>
      </div>

      {/* Table Origine */}
      <div className="card" style={{ marginBottom:16 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Étudiant</th><th>Matricule</th><th>Filière</th><th>Année</th><th>Statut</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((s,i)=>(
                <tr key={i}>
                  <td>
                    <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                      <div style={{ width:36,height:36,borderRadius:'50%',overflow:'hidden',background:'var(--mist)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,border:'1px solid #e8edf4' }}>
                        {s.photo ? <img src={s.photo} style={{width:'100%',height:'100%',objectFit:'cover'}}/> : '👤'}
                      </div>
                      <div>
                        <div style={{ fontWeight:600,color:'var(--ink)',fontSize:'.9rem' }}>{s.prenom} {s.nom}</div>
                        <div style={{ fontSize:'.72rem',color:'var(--slate)' }}>{s.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontFamily:'monospace',fontSize:'.78rem',color:'var(--gold)',fontWeight:700 }}>{s.id}</td>
                  <td><span className="badge badge-blue" style={{ fontSize:'.72rem' }}>{s.filiere}</span></td>
                  <td style={{ fontSize:'.82rem' }}>{s.annee}</td>
                  <td><span className={`badge ${STATUS_BADGE[s.status]}`}>{s.status}</span></td>
                  <td>
                    <div style={{ display:'flex',gap:6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={()=>openView(s)}>👁</button>
                      <button className="btn btn-sm" style={{ background:'var(--blue-light)',color:'var(--blue)',padding:'5px 8px',fontSize:'.75rem',border:'none',borderRadius:6,cursor:'pointer',fontWeight:600 }}
                        onClick={()=>openEdit(s)}>✏️</button>
                      <button className="btn btn-sm" style={{ background:s.status==='ACTIF'?'var(--amber-light)':'var(--green-light)',color:s.status==='ACTIF'?'var(--amber)':'var(--green)',padding:'5px 8px',fontSize:'.75rem',border:'none',borderRadius:6,cursor:'pointer',fontWeight:600 }}
                        onClick={()=>handleToggleStatus(s)}> {s.status==='ACTIF'?'🔒':'🔓'} </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Origine */}
        {totalPages > 1 && (
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 20px',borderTop:'1px solid #e8edf4' }}>
            <div style={{ fontSize:'.82rem',color:'var(--slate)' }}>Page {page}/{totalPages}</div>
            <div style={{ display:'flex',gap:6 }}>
              <button className="btn btn-secondary btn-sm" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>←</button>
              {Array.from({ length:totalPages },(_,i)=>i+1).map(p=>(
                <button key={p} onClick={()=>setPage(p)} style={{ width:32,height:32,borderRadius:6,border:'none',cursor:'pointer',fontWeight:700,fontSize:'.82rem', background:p===page?'var(--gold)':'var(--mist)',color:p===page?'var(--ink)':'var(--slate)' }}>{p}</button>
              ))}
              <button className="btn btn-secondary btn-sm" onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}>→</button>
            </div>
          </div>
        )}
      </div>

      <button onClick={()=>navigate('/dashboard/uni-admin')} style={{ background:'none',border:'none',color:'var(--slate)',cursor:'pointer',fontFamily:'Syne',fontWeight:600,fontSize:'.85rem' }}>
        ← Retour au tableau de bord
      </button>
    </DashLayout>
  )
}