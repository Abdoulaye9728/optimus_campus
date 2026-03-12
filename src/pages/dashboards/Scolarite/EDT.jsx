import { useState, useEffect, useMemo } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { supabase } from '../../../lib/supabase' // Client Supabase réel

// ── Constantes d'origine (Design 100% Intact) ──────────────
const JOURS = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi']
const CRENEAUX = ['07h-09h','09h-11h','11h-13h','14h-16h','16h-18h']
const SALLES = ['Amphi A','Amphi B','Salle B12','Salle C4','Labo Info']
const FILIERES = ['L3 Informatique','M1 Gestion','L2 Droit','M2 Finance']
const COLORS = ['#4361ee','#3a86ff','#e85d04','#588157','#9b2226','#6a0572']

const EMPTY = { 
  jour: 'Lundi', 
  creneau: '07h-09h', 
  matiere: '', 
  salle: SALLES[0], 
  filiere: FILIERES[0], 
  enseignant: '', 
  color: COLORS[0] 
}

export default function ScolariteEDT() {
  const [cours, setCours] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form,  setForm]  = useState(EMPTY)
  const [selected, setSelected] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  // ── 1. CHARGEMENT SQL RÉEL (Zéro Omission) ──
  useEffect(() => {
    fetchEDT()
  }, [])

  const fetchEDT = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('edts')
        .select('*')
      
      if (data) {
        // Mapping SQL vers variables JS (heure -> creneau, prof -> enseignant)
        const mappedData = data.map((c, index) => ({
          ...c,
          creneau: c.heure,
          enseignant: c.prof,
          // On assigne une couleur basée sur l'index pour garder le design coloré
          color: COLORS[index % COLORS.length]
        }))
        setCours(mappedData)
      }
    } catch (err) {
      console.error("Erreur chargement EDT:", err)
    } finally {
      setLoading(false)
    }
  }

  const getCell = (jour, creneau) => cours.find(c => c.jour === jour && c.creneau === creneau)

  // ── 2. ACTIONS CRUD RÉELLES ──
  const handleSave = async () => {
    if (!form.matiere) return

    // Mapping inverse : JS vers SQL
    const sqlData = {
      jour: form.jour,
      heure: form.creneau,
      matiere: form.matiere,
      salle: form.salle,
      filiere: form.filiere,
      prof: form.enseignant,
      type: 'CM' // Valeur par défaut pour la table SQL
    }

    if (modal === 'add') {
      const newId = 'EDT-' + Date.now().toString().slice(-6)
      const { error } = await supabase.from('edts').insert([{ id: newId, ...sqlData }])
      if (!error) showToast('Cours ajouté en base SQL')
    } else {
      const { error } = await supabase.from('edts').update(sqlData).eq('id', selected.id)
      if (!error) showToast('Cours modifié en base SQL')
    }

    setModal(null)
    fetchEDT()
  }

  const handleDelete = async (id) => {
    const { error } = await supabase.from('edts').delete().eq('id', id)
    if (!error) {
      showToast('Cours supprimé de la base SQL')
      fetchEDT()
    }
    setModal(null)
  }

  // ── 3. COMPOSANT CHAMP FORMULAIRE (Design Intact) ──
  const F = ({ label, name, type = 'text', options }) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {options ? (
        <select className="form-input form-select" value={form[name] || ''} onChange={e => setForm(p => ({ ...p, [name]: e.target.value }))}>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input className="form-input" type={type} value={form[name] || ''} onChange={e => setForm(p => ({ ...p, [name]: e.target.value }))} placeholder={label} />
      )}
    </div>
  )

  if (loading) return <DashLayout title="EDT"><div>Chargement de la grille horaire...</div></DashLayout>

  return (
    <DashLayout title="Emplois du temps">
      
      {/* Toast d'origine */}
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          ✅ {toast}
        </div>
      )}

      {/* Modal Ajout/Modif (Design 100% Intact) */}
      {(modal === 'add' || modal === 'edit') && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 480, borderRadius: 14, padding: 0 }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #e8edf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1rem', color: 'var(--ink)' }}>{modal === 'add' ? '➕ Ajouter un cours' : '✏️ Modifier le cours'}</div>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: 'var(--slate)' }}>×</button>
            </div>
            <div style={{ padding: 20 }}>
              <F label="Matière *" name="matiere" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <F label="Filière" name="filiere" options={FILIERES} />
                <F label="Enseignant" name="enseignant" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <F label="Jour" name="jour" options={JOURS} />
                <F label="Créneau" name="creneau" options={CRENEAUX} />
              </div>
              <F label="Salle" name="salle" options={SALLES} />
              
              {modal === 'edit' && (
                <div style={{ marginTop: 8 }}>
                  <button onClick={() => handleDelete(selected.id)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontWeight: 600, fontSize: '.85rem' }}>🗑️ Supprimer ce cours</button>
                </div>
              )}
              
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn btn-primary" onClick={handleSave}>{modal === 'add' ? 'Ajouter' : 'Enregistrer'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className="dash-page-title">Emplois du temps</div>
          <div className="dash-page-sub">Semaine type · {cours.length} cours planifiés en base SQL</div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setForm(EMPTY); setModal('add') }}>+ Ajouter un cours</button>
      </div>

      {/* Grille d'Emploi du Temps (Design Intégral Restauré) */}
      <div className="card" style={{ overflowX: 'auto', marginTop: 20 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
          <thead>
            <tr>
              <th style={{ padding: '10px 14px', fontSize: '.73rem', fontFamily: 'Syne', fontWeight: 700, color: 'var(--slate)', textTransform: 'uppercase', background: 'var(--mist)', borderBottom: '1px solid #e8edf4', width: 80 }}>Créneau</th>
              {JOURS.map(j => (
                <th key={j} style={{ padding: '10px 14px', fontSize: '.73rem', fontFamily: 'Syne', fontWeight: 700, color: 'var(--slate)', textTransform: 'uppercase', background: 'var(--mist)', borderBottom: '1px solid #e8edf4', textAlign: 'center' }}>{j}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CRENEAUX.map(cr => (
              <tr key={cr}>
                <td style={{ padding: '8px 14px', fontSize: '.78rem', fontFamily: 'monospace', color: 'var(--gold)', fontWeight: 700, background: 'var(--mist)', borderBottom: '1px solid #f0f4f8', borderRight: '1px solid #e8edf4', whiteSpace: 'nowrap' }}>{cr}</td>
                {JOURS.map(j => {
                  const c = getCell(j, cr)
                  return (
                    <td key={j} style={{ padding: 6, borderBottom: '1px solid #f0f4f8', borderRight: '1px solid #f0f4f8', verticalAlign: 'top', minWidth: 120 }}>
                      {c ? (
                        <div onClick={() => { setSelected(c); setForm({ ...c }); setModal('edit') }} 
                             style={{ background: c.color + '18', borderLeft: `3px solid ${c.color}`, borderRadius: 6, padding: '7px 10px', cursor: 'pointer', fontSize: '.78rem' }}>
                          <div style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 2 }}>{c.matiere}</div>
                          <div style={{ color: 'var(--slate)', fontSize: '.7rem' }}>{c.salle}</div>
                          <div style={{ color: 'var(--slate)', fontSize: '.68rem' }}>{c.filiere}</div>
                        </div>
                      ) : (
                        <div onClick={() => { setForm({ ...EMPTY, jour: j, creneau: cr }); setModal('add') }} 
                             style={{ border: '1px dashed #dce4ef', borderRadius: 6, padding: '6px', fontSize: '.72rem', color: '#b0bec9', cursor: 'pointer', textAlign: 'center', transition: 'all .15s', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }} 
                             onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)' }} 
                             onMouseLeave={e => { e.currentTarget.style.borderColor = '#dce4ef'; e.currentTarget.style.color = '#b0bec9' }}>+</div>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashLayout>
  )
}