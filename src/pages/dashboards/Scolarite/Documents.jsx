import { useState, useEffect, useMemo } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Client Supabase réel

export default function ScolariteDocuments() {
  const [demandes, setDemandes] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const showToast = msg => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  // ── 1. CHARGEMENT SQL RÉEL (Zéro Omission) ──
  useEffect(() => {
    fetchDemandes()
  }, [])

  const fetchDemandes = async () => {
    setLoading(true)
    try {
      // On récupère les demandes avec les infos de l'étudiant lié
      const { data, error } = await supabase
        .from('document_requests')
        .select('*, students(nom, prenom, id)')
        .order('created_at', { ascending: false })

      if (data) {
        // Mapping SQL -> Variables JS d'origine pour conserver la logique UI
        const mapped = data.map(d => ({
          id: d.id,
          type: d.type,
          etudiant: d.students ? `${d.students.prenom} ${d.students.nom}` : 'Inconnu',
          mat: d.student_id,
          date: new Date(d.created_at).toLocaleDateString('fr-FR'),
          statut: d.status === 'TREATED' ? 'TRAITÉ' : 'EN ATTENTE'
        }))
        setDemandes(mapped)
      }
    } catch (err) {
      console.error("Erreur chargement documents SQL:", err)
    } finally {
      setLoading(false)
    }
  }

  // ── 2. ACTIONS CRUD RÉELLES ──
  const treat = async (id) => {
    const { error } = await supabase
      .from('document_requests')
      .update({ status: 'TREATED' })
      .eq('id', id)

    if (!error) {
      const d = demandes.find(x => x.id === id)
      showToast(`"${d.type}" généré pour ${d.etudiant}`)
      fetchDemandes()
    }
  }

  const treatAll = async () => {
    const pendingIds = demandes.filter(d => d.statut === 'EN ATTENTE').map(d => d.id)
    if (pendingIds.length === 0) return

    const { error } = await supabase
      .from('document_requests')
      .update({ status: 'TREATED' })
      .in('id', pendingIds)

    if (!error) {
      showToast('Tous les documents ont été générés ✓')
      fetchDemandes()
    }
  }

  // ── 3. CALCULS KPIs (Design Intact) ──
  const pending = useMemo(() => demandes.filter(d => d.statut === 'EN ATTENTE'), [demandes])
  const treatedCount = useMemo(() => demandes.filter(d => d.statut === 'TRAITÉ').length, [demandes])
  const attestationCount = useMemo(() => demandes.filter(d => d.type.includes('Attestation')).length, [demandes])
  const releveCount = useMemo(() => demandes.filter(d => d.type.includes('Relevé')).length, [demandes])

  if (loading) return <DashLayout title="Documents">
    <div style={{ padding: 60, textAlign: 'center', fontFamily: 'Syne', fontWeight: 700 }}>
      Synchronisation du registre des documents...
    </div>
  </DashLayout>

  return (
    <DashLayout title="Documents" >
      {/* Toast - Design 100% Intact */}
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          ✅ {toast}
        </div>
      )}

      <div className="dash-page-title">Documents officiels</div>
      <div className="dash-page-sub">Traitement des demandes de documents administratifs (Live SQL)</div>

      {/* KPI Grid - Design 100% Intact */}
      <div className="kpi-grid">
        {[
          { label: 'Demandes en attente', value: pending.length, sub: 'À traiter', icon: '📝', color: 'var(--amber)' },
          { label: 'Traités ce mois', value: treatedCount, sub: 'Documents émis', icon: '✅', color: 'var(--green)' },
          { label: 'Attestations', value: attestationCount, sub: 'Type le plus demandé', icon: '📄', color: 'var(--blue)' },
          { label: 'Relevés de notes', value: releveCount, sub: 'Demandes en cours', icon: '🏆', color: 'var(--teal)' },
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

      <div className="card">
        {/* Header de carte - Design Intact */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="section-title">Demandes de documents ({demandes.length})</div>
          {pending.length > 0 && (
            <button className="btn btn-primary btn-sm" onClick={treatAll}>
              ⚡ Traiter tout en attente
            </button>
          )}
        </div>

        {/* Tableau - Design Intact */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type de document</th>
                <th>Étudiant</th>
                <th>Matricule</th>
                <th>Date demande</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {demandes.map((d, i) => (
                <tr key={d.id} style={{ opacity: d.statut === 'TRAITÉ' ? .7 : 1 }}>
                  <td style={{ fontWeight: 600, color: 'var(--ink)', fontSize: '.9rem' }}>{d.type}</td>
                  <td>{d.etudiant}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '.75rem', color: 'var(--gold)', fontWeight: 700 }}>{d.mat}</td>
                  <td style={{ fontSize: '.8rem', color: 'var(--slate)' }}>{d.date}</td>
                  <td>
                    <span className={`badge ${d.statut === 'TRAITÉ' ? 'badge-green' : 'badge-gold'}`}>
                      {d.statut}
                    </span>
                  </td>
                  <td>
                    {d.statut === 'EN ATTENTE' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => treat(d.id)}>📄 Générer</button>
                    ) : (
                      <button className="btn btn-secondary btn-sm" onClick={() => showToast(`Téléchargement de "${d.type}"`)}>⬇️ Télécharger</button>
                    )}
                  </td>
                </tr>
              ))}
              {demandes.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--slate)' }}>Aucune demande en base de données SQL.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashLayout>
  )
}