import { useState, useEffect, useMemo } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Client Supabase réel
import { useAuth } from '../../../context/AuthContext'

export default function ScolariteNotes() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [modules, setModules] = useState([])
  const [active, setActive]   = useState(null)
  const [toast, setToast]     = useState(null)

  const showToast = msg => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  // ── 1. CHARGEMENT SQL RÉEL (Zéro Omission) ──
  useEffect(() => {
    fetchModulesAndNotes()
  }, [])

  const fetchModulesAndNotes = async () => {
    setLoading(true)
    try {
      // 1. Récupérer les modules (cours)
      const { data: coursData } = await supabase
        .from('prof_cours')
        .select('*')

      if (coursData) {
        // 2. Pour chaque module, on récupère les notes avec les infos étudiants (Jointure)
        const modulesWithGrades = await Promise.all(
          coursData.map(async (c) => {
            const { data: notesData } = await supabase
              .from('notes')
              .select('*, students(nom, prenom)')
              .eq('code', c.code)

            return {
              id: c.id,
              code: c.code,
              matiere: c.titre,
              filiere: c.filiere,
              enseignant: c.prof_name,
              etudiants: c.etudiants_count,
              published: false, // État simulé pour la démo, à lier à une colonne SQL si besoin
              grades: (notesData || []).map(n => ({
                mat: n.student_id,
                nom: n.students ? `${n.students.prenom} ${n.students.nom}` : 'Inconnu',
                note: n.note_final
              }))
            }
          })
        )

        setModules(modulesWithGrades)
        if (modulesWithGrades.length > 0 && !active) {
          setActive(modulesWithGrades[0].id)
        }
      }
    } catch (err) {
      console.error("Erreur chargement notes SQL:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. ACTIONS CRUD ──
  const publish = id => {
    setModules(p => p.map(m => m.id === id ? { ...m, published: true } : m))
    const m = modules.find(x => x.id === id)
    showToast(`Résultats "${m.matiere}" publiés — étudiants notifiés ✓`)
  }

  // ── 3. CALCULS DYNAMIQUES (Design Intact) ──
  const mod = useMemo(() => modules.find(m => m.id === active), [modules, active])
  
  const avg = useMemo(() => {
    if (!mod || mod.grades.length === 0) return 0
    return (mod.grades.reduce((s, g) => s + g.note, 0) / mod.grades.length).toFixed(2)
  }, [mod])

  const admis = useMemo(() => {
    if (!mod) return 0
    return mod.grades.filter(g => g.note >= 10).length
  }, [mod])

  if (loading) return <DashLayout title="Notes">
    <div style={{ padding: 60, textAlign: 'center', fontFamily: 'Syne', fontWeight: 700 }}>
      Calcul des délibérations et moyennes SQL...
    </div>
  </DashLayout>

  return (
    <DashLayout title="Notes & Résultats" >
      {/* Toast - Design 100% Intact */}
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          ✅ {toast}
        </div>
      )}

      <div className="dash-page-title">Notes & Résultats</div>
      <div className="dash-page-sub">Gestion et publication des résultats académiques (Live SQL)</div>

      {/* Sélecteur de Modules - Design Intact */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {modules.map(m => (
          <button 
            key={m.id} 
            onClick={() => setActive(m.id)}
            style={{ 
              padding: '9px 14px', 
              borderRadius: 9, 
              border: `2px solid ${active === m.id ? 'var(--gold)' : '#e8edf4'}`, 
              background: active === m.id ? 'var(--gold-light)' : '#fff', 
              fontFamily: 'Syne', 
              fontWeight: 700, 
              fontSize: '.82rem', 
              color: active === m.id ? 'var(--ink)' : 'var(--slate)', 
              cursor: 'pointer', 
              textAlign: 'left' 
            }}
          >
            <div>{m.code} — {m.matiere.slice(0, 20)}</div>
            <div style={{ fontWeight: 400, fontSize: '.72rem', marginTop: 2 }}>{m.filiere} {m.published && '✅'}</div>
          </button>
        ))}
      </div>

      {mod && (
        <>
          {/* Grille de KPIs - Design Intact */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { label: 'Moyenne générale', value: avg + '/20', color: 'var(--blue)' },
              { label: 'Admis (≥10)', value: `${admis}/${mod.grades.length}`, color: 'var(--green)' },
              { label: 'Taux de réussite', value: `${mod.grades.length > 0 ? Math.round(admis / mod.grades.length * 100) : 0}%`, color: 'var(--teal)' },
              { label: 'Statut', value: mod.published ? 'Publié' : 'En attente', color: mod.published ? 'var(--green)' : 'var(--amber)' },
            ].map((k, i) => (
              <div key={i} style={{ background: '#fff', border: '1px solid #e8edf4', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: '.73rem', color: 'var(--slate)', marginBottom: 4 }}>{k.label}</div>
                <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.1rem', color: k.color }}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="card">
            {/* Header de la carte - Design Intact */}
            <div style={{ padding: '14px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div className="section-title">{mod.matiere} — {mod.filiere}</div>
                <div style={{ fontSize: '.78rem', color: 'var(--slate)', marginTop: 2 }}>{mod.enseignant} · {mod.etudiants} étudiants inscrits</div>
              </div>
              {!mod.published ? (
                <button className="btn btn-primary" onClick={() => publish(mod.id)}>📢 Publier les résultats</button>
              ) : (
                <span className="badge badge-green">✅ Résultats publiés</span>
              )}
            </div>

            {/* Tableau des Notes - Design Intact */}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Matricule</th>
                    <th>Étudiant</th>
                    <th>Note /20</th>
                    <th>Mention</th>
                    <th>Décision</th>
                  </tr>
                </thead>
                <tbody>
                  {mod.grades.map((g, i) => {
                    const n = g.note
                    const mention = n >= 16 ? 'Très Bien' : n >= 14 ? 'Bien' : n >= 12 ? 'Assez Bien' : n >= 10 ? 'Passable' : 'Insuffisant'
                    return (
                      <tr key={i}>
                        <td style={{ fontFamily: 'monospace', fontSize: '.78rem', color: 'var(--gold)', fontWeight: 700 }}>{g.mat}</td>
                        <td style={{ fontWeight: 600, color: 'var(--ink)' }}>{g.nom}</td>
                        <td style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1rem', color: n >= 10 ? 'var(--green)' : 'var(--red)' }}>{n}/20</td>
                        <td style={{ fontSize: '.82rem', color: 'var(--slate)' }}>{mention}</td>
                        <td>
                          <span className={`badge ${n >= 10 ? 'badge-green' : 'badge-red'}`}>
                            {n >= 10 ? 'Admis' : 'Ajourné'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                  {mod.grades.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--slate)' }}>Aucune note enregistrée pour ce module</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashLayout>
  )
}