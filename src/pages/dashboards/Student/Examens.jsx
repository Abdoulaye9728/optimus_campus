import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom' // Ajout de l'import manquant
import DashLayout from '../../../components/Layout/DashLayout'
import { generateConvocation, printDocument } from '../../../utils/pdfService'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

const STATUT_B = { 'CONVOQUÉ':'badge-blue','PASSÉ':'badge-green','ABSENT':'badge-red' }

export default function StudentExamens() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  // ── États des données Supabase ──
  const [loading, setLoading] = useState(true)
  const [student, setStudent] = useState(null)
  const [convocs, setConvocs] = useState([])
  const [filter, setFilter] = useState('ALL')

  // On récupère le matricule depuis l'utilisateur connecté (plus de fallback en dur)
  const matricule = user?.matricule

  // ── 1. CHARGEMENT SQL RÉEL (Zéro Omission) ──
  useEffect(() => {
    async function loadExamData() {
      if (!matricule) return;
      setLoading(true)
      try {
        const [resStudent, resConvocs] = await Promise.all([
          supabase.from('students').select('*').eq('id', matricule).single(),
          supabase.from('convocations')
            .select('*, examens(*)') // Jointure SQL pour récupérer les détails
            .eq('student_id', matricule)
        ])

        if (resStudent.data) setStudent(resStudent.data)

        if (resConvocs.data) {
          // Mapping strict pour correspondre à vos variables UI
          const mappedConvocs = resConvocs.data.map(c => ({
            id: c.id,
            examId: c.exam_id,
            matiere: c.examens?.matiere || 'Inconnu',
            code: c.examens?.code || '—',
            // On s'assure que la date est au format DD/MM/YYYY pour votre logique de calcul
            date: c.examens?.date_examen ? new Date(c.examens.date_examen).toLocaleDateString('fr-FR') : '—',
            heure: c.examens?.heure || '—',
            salle: c.salle || '—',
            table: c.numero_table,
            statut: c.statut
          }))
          setConvocs(mappedConvocs)
        }
      } catch (err) {
        console.error("Erreur Supabase:", err)
      } finally {
        setLoading(false)
      }
    }
    loadExamData()
  }, [matricule])

  // ── 2. LOGIQUE DE CALCUL (Zéro Omission) ──
  const filtered = useMemo(() => 
    filter === 'ALL' ? convocs : convocs.filter(c => c.statut === filter)
  , [convocs, filter])

  const nbPassés = useMemo(() => {
    const aujourd_hui = new Date()
    return convocs.filter(c => {
      if (!c.date || c.date === '—') return false;
      const [d, m, y] = c.date.split('/')
      return new Date(`${y}-${m}-${d}`) < aujourd_hui
    }).length
  }, [convocs])

  const prochaineConvoc = useMemo(() => 
    convocs.find(c => c.statut === 'CONVOQUÉ')
  , [convocs])

  // Empêche la page blanche pendant le chargement
  if (loading) return (
    <DashLayout title="Mes examens">
      <div style={{ padding: 60, textAlign: 'center', fontFamily: 'Syne', color: 'var(--slate)' }}>
        Chargement de vos convocations depuis la base SQL...
      </div>
    </DashLayout>
  )

  return (
    <DashLayout title="Mes examens" requiredRole="etudiant">
      <div className="dash-page-title">📋 Mes convocations d'examen</div>
      <div className="dash-page-sub">{student?.filiere || 'Filière non définie'} · Session active 2025-2026</div>

      {/* KPIs - Design 100% Intact */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        {[
          { label: 'Total épreuves', value: convocs.length, icon: '📋', color: 'var(--blue)' },
          { label: 'À venir', value: convocs.length - nbPassés, icon: '⏳', color: 'var(--amber)' },
          { label: 'Passées', value: nbPassés, icon: '✅', color: 'var(--green)' },
          { label: 'Prochaine épreuve', value: prochaineConvoc?.date || '—', icon: '📅', color: 'var(--ink)' },
        ].map((k, i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div className="kpi-label">{k.label}</div>
              <span style={{ fontSize: '1.3rem' }}>{k.icon}</span>
            </div>
            <div className="kpi-value" style={{ color: k.color, fontSize: k.label === 'Prochaine épreuve' ? '1.1rem' : '1.6rem' }}>
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Alerte prochaine épreuve - Design Intact */}
      {prochaineConvoc && (
        <div style={{ background: 'linear-gradient(135deg,var(--blue),#2563eb)', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: '2rem' }}>🔔</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'Syne', fontWeight: 800, color: '#fff', fontSize: '.95rem' }}>
              Prochaine épreuve — {prochaineConvoc.matiere}
            </div>
            <div style={{ fontSize: '.82rem', color: 'rgba(255,255,255,.8)', marginTop: 3 }}>
              {prochaineConvoc.date} · {prochaineConvoc.heure} · {prochaineConvoc.salle} · Table {prochaineConvoc.table || '—'}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        {/* Filtres et Actions - Design Intact */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #e8edf4', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="section-title">Calendrier des épreuves</div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => { 
                const stuData = student || { id: matricule, prenom: '', nom: '', filiere: '' };
                printDocument(generateConvocation(stuData, convocs)); 
            }}>🖨️ Imprimer convocation</button>
            
            {['ALL', 'CONVOQUÉ', 'PASSÉ'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                style={{ 
                  padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'Syne', fontWeight: 700, fontSize: '.75rem',
                  background: filter === f ? 'var(--ink)' : 'var(--mist)',
                  color: filter === f ? '#fff' : 'var(--slate)' 
                }}>
                {f === 'ALL' ? 'Tous' : f}
              </button>
            ))}
          </div>
        </div>

        {/* Tableau - Design Intact */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Matière</th><th>Date</th><th>Horaire</th><th>Salle</th><th>Table</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={i}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: '.88rem' }}>{c.matiere}</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '.7rem', color: 'var(--slate)' }}>{c.code}</div>
                  </td>
                  <td style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem' }}>{c.date}</td>
                  <td style={{ fontSize: '.84rem' }}>{c.heure}</td>
                  <td style={{ fontSize: '.84rem' }}>{c.salle}</td>
                  <td>
                    <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.1rem', color: 'var(--blue)' }}>
                      {c.table || '—'}
                    </span>
                  </td>
                  <td><span className={`badge ${STATUT_B[c.statut] || 'badge-slate'}`}>{c.statut}</span></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--slate)' }}>Aucune convocation trouvée en base de données.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}