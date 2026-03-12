import { useState, useEffect } from 'react' // Ajout de useEffect
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Import client Supabase

export default function ScolariteDash() {
  const [dossiers, setDossiers]   = useState([]) // Initialisé à vide
  const [exams, setExams]         = useState([])   // Initialisé à vide
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [salleEdit, setSalleEdit] = useState({})     
  const [toast, setToast]         = useState(null)

  // ── 1. Chargement des données depuis Supabase ──
  useEffect(() => {
    fetchScolariteData()
  }, [])

  const fetchScolariteData = async () => {
    setLoading(true)
    try {
      // Récupération des étudiants (dossiers) et des examens
      const [resStudents, resExamens] = await Promise.all([
        supabase.from('students').select('*').order('id', { ascending: false }),
        supabase.from('examens').select('*').order('date_examen', { ascending: true })
      ])

      if (resStudents.data) {
        // Mapping pour correspondre exactement à ta structure d'objet locale
        const mappedDossiers = resStudents.data.map(s => ({
          id: s.id,
          nom: `${s.prenom} ${s.nom}`,
          filiere: s.filiere,
          date: new Date().toLocaleDateString('fr-FR'), // Fallback date
          status: s.status === 'ACTIF' ? 'VALIDATED' : (s.status === 'REFUSÉ' ? 'REJECTED' : 'PENDING'),
          docs: ['Bac', 'CNI', 'Photo'] // Mock docs car non présents en base
        }))
        setDossiers(mappedDossiers)
      }

      if (resExamens.data) {
        const mappedExams = resExamens.data.map(e => ({
          id: e.id,
          date: e.date_examen?.substring(0, 5) || '—',
          name: `${e.filiere} — ${e.matiere}`,
          salle: e.salle || '',
          ok: !!e.salle
        }))
        setExams(mappedExams)
      }
    } catch (err) {
      console.error("Erreur Scolarité Supabase:", err)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (msg, type='success') => {
    setToast({ msg, type })
    setTimeout(()=>setToast(null), 3000)
  }

  // ── 2. CRUD : Validation des dossiers (Table students) ──
  const handleValidate = async (id) => {
    const { error } = await supabase
      .from('students')
      .update({ status: 'ACTIF' })
      .eq('id', id)

    if (!error) {
      setDossiers(prev=>prev.map(d=>d.id===id ? { ...d, status:'VALIDATED' } : d))
      showToast('Dossier validé ✓')
    }
  }

  const handleReject = async (id) => {
    const { error } = await supabase
      .from('students')
      .update({ status: 'REFUSÉ' })
      .eq('id', id)

    if (!error) {
      setDossiers(prev=>prev.map(d=>d.id===id ? { ...d, status:'REJECTED' } : d))
      showToast('Dossier rejeté', 'error')
    }
  }

  const handleValidateAll = async () => {
    const pendingIds = dossiers.filter(d=>d.status==='PENDING').map(d=>d.id)
    if (pendingIds.length === 0) return

    const { error } = await supabase
      .from('students')
      .update({ status: 'ACTIF' })
      .in('id', pendingIds)

    if (!error) {
      setDossiers(prev=>prev.map(d=>d.status==='PENDING' ? { ...d, status:'VALIDATED' } : d))
      showToast('Tous les dossiers validés ✓')
    }
  }

  // ── 3. CRUD : Assignation de salle (Table examens) ──
  const handleAssignSalle = async (id) => {
    const val = (salleEdit[id]||'').trim()
    if (!val) return

    const { error } = await supabase
      .from('examens')
      .update({ salle: val, statut: 'PLANIFIÉ' })
      .eq('id', id)

    if (!error) {
      setExams(prev=>prev.map(e=>e.id===id ? { ...e, salle:val, ok:true } : e))
      setSalleEdit(p=>({ ...p, [id]:'' }))
      showToast(`Salle assignée : ${val}`)
    }
  }

  const filtered = dossiers.filter(d=>!search || d.nom.toLowerCase().includes(search.toLowerCase()) || d.filiere.toLowerCase().includes(search.toLowerCase()))
  const pending  = dossiers.filter(d=>d.status==='PENDING')

  if (loading) return <DashLayout title="Chargement..."><div style={{padding:60, textAlign:'center'}}>Récupération des dossiers et des examens...</div></DashLayout>

  return (
    <DashLayout title="Scolarité — Tableau de bord" >

      {toast && (
        <div className="fade-in" style={{ position:'fixed',top:24,right:24,zIndex:2000,padding:'12px 20px',borderRadius:10,background:toast.type==='error'?'var(--red)':'var(--green)',color:'#fff',fontFamily:'Syne',fontWeight:700,fontSize:'.88rem',boxShadow:'0 4px 20px rgba(0,0,0,.2)' }}>
          {toast.type==='error'?'❌':'✅'} {toast.msg}
        </div>
      )}

      <div className="dash-page-title">Responsable Scolarité</div>
      <div className="dash-page-sub">Gestion des inscriptions, examens et résultats · Base SQL Réelle</div>

      {/* KPIs */}
      <div className="kpi-grid">
        {[
          { label:'Dossiers en attente',    value:pending.length,  sub:`Action requise`, icon:'📝', color:'var(--red)' },
          { label:'Inscriptions validées',  value:dossiers.filter(d=>d.status==='VALIDATED').length, sub:'Total en base', icon:'✅', color:'var(--green)' },
          { label:'Examens à planifier',    value:exams.filter(e=>!e.ok).length, sub:'Salles manquantes', icon:'📋', color:'var(--amber)' },
          { label:'Résultats à publier',    value:'2', sub:'Délibérations SQL', icon:'🏆', color:'var(--blue)' },
        ].map((k,i)=>(
          <div className="kpi-card" key={i}>
            <div style={{ display:'flex',justifyContent:'space-between' }}><div className="kpi-label">{k.label}</div><span style={{ fontSize:'1.3rem' }}>{k.icon}</span></div>
            <div className="kpi-value" style={{ color:k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom:24 }}>
        {/* Dossiers Table */}
        <div className="card">
          <div style={{ padding:'16px 24px',borderBottom:'1px solid #e8edf4',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8 }}>
            <div className="section-title">Dossiers en attente ({pending.length})</div>
            <div style={{ display:'flex',gap:8 }}>
              <input className="form-input" placeholder="🔍 Nom / filière" value={search} onChange={e=>setSearch(e.target.value)}
                style={{ width:140,padding:'6px 10px',fontSize:'.8rem' }}/>
              {pending.length>0 && <button className="btn btn-primary btn-sm" onClick={handleValidateAll}>✓ Valider tout</button>}
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nom</th><th>Filière</th><th>Date</th><th>Docs</th><th>Action</th></tr></thead>
              <tbody>
                {filtered.map((d,i)=>(
                  <tr key={i} style={{ opacity: d.status!=='PENDING'?0.55:1 }}>
                    <td><strong style={{ color:'var(--ink)' }}>{d.nom}</strong></td>
                    <td style={{ fontSize:'.8rem' }}>{d.filiere}</td>
                    <td style={{ fontSize:'.78rem',color:'var(--slate)' }}>{d.date}</td>
                    <td><div style={{ display:'flex',gap:3,flexWrap:'wrap' }}>
                      {d.docs.map(doc=><span key={doc} className="badge badge-slate" style={{ fontSize:'.65rem',padding:'2px 6px' }}>{doc}</span>)}
                    </div></td>
                    <td>
                      {d.status==='PENDING'
                        ? <div style={{ display:'flex',gap:5 }}>
                            <button className="btn btn-sm" style={{ background:'var(--green-light)',color:'var(--green)',padding:'5px 9px',border:'none',borderRadius:5,cursor:'pointer',fontWeight:700 }} onClick={()=>handleValidate(d.id)}>✓</button>
                            <button className="btn btn-sm" style={{ background:'var(--red-light)',color:'var(--red)',padding:'5px 9px',border:'none',borderRadius:5,cursor:'pointer',fontWeight:700 }} onClick={()=>handleReject(d.id)}>✕</button>
                          </div>
                        : <span className={`badge ${d.status==='VALIDATED'?'badge-green':'badge-red'}`} style={{ fontSize:'.72rem' }}>
                            {d.status==='VALIDATED'?'Validé':'Rejeté'}
                          </span>
                      }
                    </td>
                  </tr>
                ))}
                {filtered.length===0 && <tr><td colSpan={5} style={{ textAlign:'center',padding:20,color:'var(--slate)' }}>Aucun dossier en base SQL</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Examens List */}
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom:16 }}>📅 Planification des Salles (SQL)</div>
          <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
            {exams.map((e,i)=>(
              <div key={i} style={{ padding:'10px 13px',background:'var(--mist)',borderRadius:9 }}>
                <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom: e.ok?0:8 }}>
                  <div style={{ fontFamily:'Syne',fontWeight:800,fontSize:'.85rem',color:'var(--gold)',width:46,flexShrink:0 }}>{e.date}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:'.85rem',fontWeight:600,color:'var(--ink)' }}>{e.name}</div>
                    <div style={{ fontSize:'.73rem',color:'var(--slate)' }}>{e.salle||'Salle non assignée'}</div>
                  </div>
                  <span className={`badge ${e.ok?'badge-green':'badge-red'}`}>{e.ok?'Planifié':'À faire'}</span>
                </div>
                {!e.ok && (
                  <div style={{ display:'flex',gap:7,marginTop:6 }}>
                    <input className="form-input" placeholder="N° salle ou amphi" value={salleEdit[e.id]||''} onChange={ev=>setSalleEdit(p=>({...p,[e.id]:ev.target.value}))}
                      style={{ flex:1,padding:'6px 10px',fontSize:'.8rem' }}/>
                    <button className="btn btn-primary btn-sm" onClick={()=>handleAssignSalle(e.id)}>Assigner</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Résultats Section (Statique comme demandé, mais structure préservée) */}
      <div className="card">
        <div style={{ padding:'16px 24px',borderBottom:'1px solid #e8edf4' }}>
          <div className="section-title">Résultats en attente de publication</div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Session</th><th>Filière</th><th>Étudiants</th><th>Délibération</th><th>Carte étudiant</th><th>Action</th></tr></thead>
            <tbody>
              {[
                ['S1 2025-2026','L3 Informatique',87,'01/03/2026'],
                ['S1 2025-2026','M1 Gestion',54,'28/02/2026'],
              ].map(([s,f,n,d],i)=>(
                <tr key={i}>
                  <td>{s}</td>
                  <td><strong style={{ color:'var(--ink)' }}>{f}</strong></td>
                  <td style={{ fontFamily:'Syne',fontWeight:700 }}>{n}</td>
                  <td><span className="badge badge-green">{d}</span></td>
                  <td><button className="btn btn-sm" style={{ background:'var(--teal-light)',color:'var(--teal)',border:'none',borderRadius:6,padding:'5px 10px',fontWeight:600,cursor:'pointer',fontSize:'.78rem' }}>🪪 Générer cartes</button></td>
                  <td><button className="btn btn-primary btn-sm">📢 Publier</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}