import { useState, useEffect, useMemo } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'

// ── Données statiques (Design préservé) ──────────────────────
const admissionData = [
  { m: 'Oct', taux: 91 }, { m: 'Nov', taux: 88 }, { m: 'Déc', taux: 85 },
  { m: 'Jan', taux: 89 }, { m: 'Fév', taux: 92 }, { m: 'Mar', taux: 90 }
]

const RAPPORTS = [
  { titre: 'Rapport effectifs S2 2025-2026', type: 'PDF', date: '01/03/2026', taille: '2.4 MB' },
  { titre: 'Bilan financier Janvier 2026', type: 'XLSX', date: '05/02/2026', taille: '1.1 MB' },
  { titre: 'Résultats S1 2025-2026', type: 'PDF', date: '15/01/2026', taille: '5.2 MB' },
  { titre: 'Rapport de présence — Décembre', type: 'XLSX', date: '03/01/2026', taille: '0.8 MB' },
  { titre: 'Statistiques admissions 2025', type: 'PDF', date: '20/12/2025', taille: '3.7 MB' },
]

export default function UniAdminReports() {
  const { user } = useAuth()
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(true)
  
  // États pour les données dynamiques Supabase
  const [stats, setStats] = useState({
    students: [],
    paiements: []
  })

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  // ── 1. CHARGEMENT DES DONNÉES RÉELLES ──
  useEffect(() => {
    fetchAnalyticsData()
  }, [])

  const fetchAnalyticsData = async () => {
    setLoading(true)
    try {
      const [resStudents, resPaiements] = await Promise.all([
        supabase.from('students').select('filiere, status'),
        supabase.from('paiements').select('montant, statut')
      ])

      setStats({
        students: resStudents.data || [],
        paiements: resPaiements.data || []
      })
    } catch (err) {
      console.error("Erreur Analytics:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. CALCULS DYNAMIQUES (Mapping vers variables UI) ──
  
  // Calcul Effectifs par filière
  const effectifsData = useMemo(() => {
    const counts = stats.students.reduce((acc, s) => {
      acc[s.filiere] = (acc[s.filiere] || 0) + 1
      return acc
    }, {})
    return Object.entries(counts).map(([filiere, n]) => ({ filiere, n })).slice(0, 6)
  }, [stats.students])

  // Calcul Répartition Paiements (Pie Chart)
  const pieData = useMemo(() => {
    const total = stats.paiements.length || 1
    const paye = stats.paiements.filter(p => p.statut === 'PAYÉ').length
    const retard = stats.paiements.filter(p => p.statut === 'EN RETARD').length
    const attente = stats.paiements.filter(p => p.statut === 'EN ATTENTE').length

    return [
      { name: 'Payé', value: Math.round((paye / total) * 100), color: 'var(--green)' },
      { name: 'Retard', value: Math.round((retard / total) * 100), color: 'var(--red)' },
      { name: 'Attente', value: Math.round((attente / total) * 100), color: 'var(--amber)' },
    ]
  }, [stats.paiements])

  const totalEtudiants = stats.students.length
  const tauxPaiement = pieData.find(d => d.name === 'Payé')?.value || 0

  if (loading) return <DashLayout title="Rapports"><div style={{padding:60, textAlign:'center'}}>Génération des analyses SQL en cours...</div></DashLayout>

  return (
    <DashLayout title="Rapports & Statistiques" requiredRole="admin_universite">
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          ✅ {toast}
        </div>
      )}

      <div className="dash-page-title">Rapports & Statistiques</div>
      <div className="dash-page-sub">Tableaux de bord analytiques · {user?.tenant || 'Université'} · Live SQL</div>

      {/* KPI Grid - Design 100% Intact */}
      <div className="kpi-grid">
        {[
          { label: 'Total étudiants', value: totalEtudiants.toLocaleString('fr'), sub: 'Inscrits en base', icon: '🎓', color: 'var(--blue)' },
          { label: 'Taux de réussite', value: '87%', sub: 'S1 2025-2026', icon: '🏆', color: 'var(--green)' },
          { label: 'Taux de présence', value: '82%', sub: 'Moyenne générale', icon: '✅', color: 'var(--teal)' },
          { label: 'Taux de paiement', value: `${tauxPaiement}%`, sub: 'Frais de scolarité', icon: '💳', color: 'var(--gold)' },
        ].map((k, i) => (
          <div className="kpi-card" key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div className="kpi-label">{k.label}</div>
              <span style={{ fontSize: '1.3rem' }}>{k.icon}</span>
            </div>
            <div className="kpi-value" style={{ color: k.color }}>{k.value}</div>
            <div className="kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Section 1 */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 16 }}>Effectifs par filière (SQL)</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={effectifsData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" />
              <XAxis type="number" fontSize={11} />
              <YAxis dataKey="filiere" type="category" fontSize={10} width={80} />
              <Tooltip />
              <Bar dataKey="n" fill="var(--blue)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 16 }}>Taux d'admission mensuel (%)</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={admissionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" />
              <XAxis dataKey="m" fontSize={12} />
              <YAxis domain={[80, 100]} fontSize={12} />
              <Tooltip formatter={v => [`${v}%`]} />
              <Line type="monotone" dataKey="taux" stroke="var(--green)" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Section 2 */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 16 }}>Répartition paiements (Temps réel)</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={65} dataKey="value" label={({ name, value }) => `${name} ${value}%`} fontSize={11}>
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={v => [`${v}%`]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 12 }}>Générer un rapport personnalisé</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Rapport d\'effectifs', icon: '👥' },
              { label: 'Bilan financier mensuel', icon: '💰' },
              { label: 'Résultats d\'examens', icon: '🏆' },
              { label: 'Statistiques de présence', icon: '📋' },
              { label: 'Rapport d\'activité accès', icon: '🚪' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', background: 'var(--mist)', borderRadius: 8 }}>
                <span style={{ fontSize: '.85rem', color: 'var(--ink)' }}>{r.icon} {r.label}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-sm" style={{ background: 'var(--blue-light)', color: 'var(--blue)', border: 'none', borderRadius: 6, padding: '4px 10px', fontWeight: 600, cursor: 'pointer', fontSize: '.73rem' }} onClick={() => showToast(`Rapport PDF généré`)}>PDF</button>
                  <button className="btn btn-sm" style={{ background: 'var(--green-light)', color: 'var(--green)', border: 'none', borderRadius: 6, padding: '4px 10px', fontWeight: 600, cursor: 'pointer', fontSize: '.73rem' }} onClick={() => showToast(`Export Excel prêt`)}>XLSX</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Table Section - Design 100% Intact */}
      <div className="card">
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="section-title">Rapports générés récemment</div>
          <button className="btn btn-secondary btn-sm" onClick={() => showToast('Génération de la liasse en cours…')}>⚙️ Générer tout</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rapport</th>
                <th>Type</th>
                <th>Date de génération</th>
                <th>Taille</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {RAPPORTS.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600, color: 'var(--ink)', fontSize: '.9rem' }}>{r.titre}</td>
                  <td><span className={`badge ${r.type === 'PDF' ? 'badge-red' : 'badge-green'}`}>{r.type}</span></td>
                  <td style={{ fontSize: '.82rem', color: 'var(--slate)' }}>{r.date}</td>
                  <td style={{ fontSize: '.82rem', color: 'var(--slate)' }}>{r.taille}</td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => showToast(`Téléchargement de "${r.titre}"`)}>⬇️ Télécharger</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}