import { useState, useEffect } from 'react'
import DashLayout from '../../../components/Layout/DashLayout'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'

export default function UniAdminSettings() {
  const { user } = useAuth()
  
  // ── États de l'interface ──
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('general')
  const [toast, setToast] = useState(null)
  const [modal, setModal] = useState(null) // null | 'password' | 'audit'

  // ── États des données ──
  const [general, setGeneral] = useState({
    nom: '', pays: '', ville: '', adresse: '',
    telephone: '', email: '', siteWeb: '',
    anneeAcademique: '', devise: 'XOF'
  })
  
  const [frais, setFrais] = useState({
    inscription: 0, examen: 0, dossier: 0,
    bibliotheque: 0, sport: 0, assurance: 0
  })
  
  const [notifs, setNotifs] = useState({
    emailImpaye: false, emailInscription: false,
    smsExamen: false, emailResultat: false, emailAcces: false
  })

  // ── États Sécurité ──
  const [passwords, setPasswords] = useState({ old: '', new: '', confirm: '' })
  const [twoFactor, setTwoFactor] = useState(false)
  const [auditLogs, setAuditLogs] = useState([])

  const showToast = (msg, type = 'success') => { 
    setToast({ msg, type }); 
    setTimeout(() => setToast(null), 3000) 
  }

  // ── 1. CHARGEMENT INITIAL SQL ──
  useEffect(() => {
    fetchSettings()
    fetchSecurityData()
  }, [user])

  const fetchSettings = async () => {
    if (!user) return
    setLoading(true)
    try {
      const tenantId = user.tenant_id || user.tenant
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', tenantId)
        .maybeSingle()

      if (error) throw error
      if (data) {
        setGeneral({
          nom: data.name || '', pays: data.country || '', ville: data.city || '', adresse: data.address || '',
          telephone: data.phone || '', email: data.official_email || '', siteWeb: data.website || '',
          anneeAcademique: data.academic_year || '', devise: 'XOF'
        })
        if (data.settings) {
          if (data.settings.frais) setFrais(data.settings.frais)
          if (data.settings.notifs) setNotifs(data.settings.notifs)
        }
      }
    } catch (err) {
      console.error("Erreur chargement:", err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchSecurityData = async () => {
    try {
      const { data: userData } = await supabase.from('users').select('two_factor_enabled').eq('id', user.id).single()
      if (userData) setTwoFactor(userData.two_factor_enabled)

      const { data: logs } = await supabase.from('audit_logs')
        .select('*')
        .eq('tenant_id', user.tenant_id || user.tenant)
        .order('created_at', { ascending: false })
        .limit(10)
      if (logs) setAuditLogs(logs)
    } catch (err) {
      console.error("Erreur sécurité:", err.message)
    }
  }

  // ── 2. SAUVEGARDE GÉNÉRALE / FRAIS / NOTIFS ──
  const handleSave = async (section) => {
    try {
      const tenantId = user.tenant_id || user.tenant
      let payload = {}

      if (section === 'general') {
        payload = {
          name: general.nom, country: general.pays, city: general.ville,
          address: general.adresse, phone: general.telephone,
          official_email: general.email, website: general.siteWeb,
          academic_year: general.anneeAcademique
        }
      } else {
        payload = { settings: { frais, notifs } }
      }

      const { error } = await supabase.from('tenants').update(payload).eq('id', tenantId)
      if (error) throw error
      showToast(`Paramètres ${section} enregistrés`)
      
      // Log l'action
      await supabase.from('audit_logs').insert([{ 
        tenant_id: tenantId, 
        user_id: user.id, 
        action: `MAJ_${section.toUpperCase()}`,
        detail: `Modification des paramètres ${section}`
      }])
    } catch (err) {
      showToast(err.message, "error")
    }
  }

  // ── 3. ACTIONS SÉCURITÉ RÉELLES ──
  const handleUpdatePassword = async () => {
    if (passwords.new !== passwords.confirm) return showToast("Les mots de passe ne correspondent pas", "error")
    try {
      const { error } = await supabase.from('users').update({ password: passwords.new }).eq('id', user.id)
      if (error) throw error
      showToast("Mot de passe mis à jour")
      setModal(null)
    } catch (err) {
      showToast(err.message, "error")
    }
  }

  const handleToggle2FA = async () => {
    const next = !twoFactor
    try {
      const { error } = await supabase.from('users').update({ two_factor_enabled: next }).eq('id', user.id)
      if (error) throw error
      setTwoFactor(next)
      showToast(`2FA ${next ? 'activé' : 'désactivé'}`)
    } catch (err) {
      showToast(err.message, "error")
    }
  }

  const tabs = [
    { id: 'general', label: '⚙️ Général' },
    { id: 'frais', label: '💰 Frais de scolarité' },
    { id: 'notifications', label: '🔔 Notifications' },
    { id: 'securite', label: '🔒 Sécurité' }
  ]

  if (loading) return <DashLayout title="Paramètres"><div style={{padding: 50, textAlign: 'center'}}>Chargement SQL...</div></DashLayout>

  return (
    <DashLayout title="Paramètres" requiredRole="admin_universite">
      {toast && (
        <div className="fade-in" style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, padding: '12px 20px', borderRadius: 10, background: toast.type === 'error' ? 'var(--red)' : 'var(--green)', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '.88rem', boxShadow: '0 4px 24px rgba(0,0,0,.2)' }}>
          {toast.type === 'error' ? '❌' : '✅'} {toast.msg}
        </div>
      )}

      {/* MODAL CHANGEMENT MOT DE PASSE (Zéro Omission) */}
      {modal === 'password' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24 }}>
            <div className="section-title" style={{ marginBottom: 20 }}>Modifier le mot de passe</div>
            <div className="form-group">
              <label className="form-label">Nouveau mot de passe</label>
              <input className="form-input" type="password" onChange={e => setPasswords({ ...passwords, new: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirmer le mot de passe</label>
              <input className="form-input" type="password" onChange={e => setPasswords({ ...passwords, confirm: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleUpdatePassword}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AUDIT LOG (Zéro Omission) */}
      {modal === 'audit' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 600, padding: 0 }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
              <div className="section-title">Journal d'audit SQL</div>
              <button onClick={() => setModal(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
            </div>
            <div style={{ padding: 20, maxHeight: 400, overflowY: 'auto' }}>
              <table style={{ width: '100%', fontSize: '.85rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--slate)' }}><th>Date</th><th>Action</th><th>Détails</th></tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid #f8f8f8' }}>
                      <td style={{ padding: '10px 0' }}>{new Date(log.created_at).toLocaleDateString()}</td>
                      <td><span className="badge badge-blue">{log.action}</span></td>
                      <td>{log.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="dash-page-title">Paramètres de l'université</div>
      <div className="dash-page-sub">{general.nom || 'Établissement'} · Système Connecté SQL</div>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--mist)', borderRadius: 10, padding: 4, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: '9px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'Syne', fontWeight: 700, fontSize: '.83rem', background: tab === t.id ? '#fff' : 'transparent', color: tab === t.id ? 'var(--ink)' : 'var(--slate)', boxShadow: tab === t.id ? '0 2px 8px rgba(0,0,0,.07)' : 'none' }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* SECTION: GÉNÉRAL */}
      {tab === 'general' && (
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 20 }}>Informations de l'établissement</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              ['Nom de l\'établissement', 'nom'], ['Pays', 'pays'], ['Ville', 'ville'], ['Adresse', 'adresse'],
              ['Téléphone', 'telephone'], ['Email officiel', 'email'], ['Site web', 'siteWeb'], ['Année académique', 'anneeAcademique']
            ].map(([label, key]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" value={general[key]} onChange={e => setGeneral(p => ({ ...p, [key]: e.target.value }))} placeholder={label} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => handleSave('general')}>💾 Enregistrer les infos</button>
          </div>
        </div>
      )}

      {/* SECTION: FRAIS */}
      {tab === 'frais' && (
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 20 }}>Grille tarifaire (XOF)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              ['Inscription (semestre)', 'inscription'], ['Frais d\'examen', 'examen'], ['Frais de dossier', 'dossier'],
              ['Bibliothèque (annuel)', 'bibliotheque'], ['Sports & activités', 'sport'], ['Assurance étudiante', 'assurance']
            ].map(([label, key]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <div style={{ position: 'relative' }}>
                  <input className="form-input" type="number" value={frais[key]} onChange={e => setFrais(p => ({ ...p, [key]: Number(e.target.value) }))} style={{ paddingRight: 52 }} />
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: '.78rem', color: 'var(--slate)', fontFamily: 'Syne', fontWeight: 700 }}>XOF</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: 'var(--mist)', borderRadius: 10, padding: 14, marginTop: 16 }}>
            <div style={{ fontSize: '.82rem', color: 'var(--slate)', marginBottom: 4 }}>Total annuel estimé par étudiant</div>
            <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.2rem', color: 'var(--ink)' }}>
                {(Object.values(frais).reduce((a, b) => a + b, 0) * 2).toLocaleString('fr')} XOF
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => handleSave('frais')}>💾 Enregistrer les tarifs</button>
          </div>
        </div>
      )}

      {/* SECTION: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="card card-p">
          <div className="section-title" style={{ marginBottom: 20 }}>Préférences de notifications</div>
          {[
            { key: 'emailImpaye', label: 'Email — Alerte impayé (> 30 jours)', desc: 'Notifie l\'étudiant et les parents' },
            { key: 'emailInscription', label: 'Email — Confirmation d\'inscription', desc: 'Envoyé automatiquement après validation du dossier' },
            { key: 'smsExamen', label: 'SMS — Rappel convocation examen', desc: 'J-2 avant chaque examen (coût par SMS)' },
            { key: 'emailResultat', label: 'Email — Publication des résultats', desc: 'Notifie l\'étudiant lors de la mise en ligne' },
            { key: 'emailAcces', label: 'Email — Alerte accès refusé', desc: 'Badge expiré ou tentative d\'accès non autorisé' },
          ].map(item => (
            <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #f0f4f8' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: '.9rem' }}>{item.label}</div>
                <div style={{ fontSize: '.76rem', color: 'var(--slate)', marginTop: 2 }}>{item.desc}</div>
              </div>
              <div onClick={() => setNotifs(p => ({ ...p, [item.key]: !p[item.key] }))}
                style={{ width: 44, height: 24, borderRadius: 12, background: notifs[item.key] ? 'var(--green)' : '#cdd7e2', cursor: 'pointer', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
                <div style={{ position: 'absolute', top: 2, left: notifs[item.key] ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left .2s', boxShadow: '0 1px 4px rgba(0,0,0,.2)' }} />
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-primary" onClick={() => handleSave('notifications')}>💾 Enregistrer les préférences</button>
          </div>
        </div>
      )}

      {/* SECTION: SÉCURITÉ (Actions Réelles) */}
      {tab === 'securite' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[
            { title: '🔐 Mot de passe administrateur', desc: 'Modifiez les accès de votre compte admin université.', btn: 'Modifier', action: () => setModal('password') },
            { title: '🔒 Authentification à deux facteurs (2FA)', desc: 'Sécurisez votre accès avec une double vérification.', btn: twoFactor ? 'Désactiver' : 'Activer', action: handleToggle2FA },
            { title: '📋 Journal d\'audit local', desc: 'Consultez l\'historique des modifications de configuration de votre établissement.', btn: 'Ouvrir', action: () => setModal('audit') },
          ].map((item, i) => (
            <div key={i} className="card card-p" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '.95rem', color: 'var(--ink)', marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: '.83rem', color: 'var(--slate)' }}>{item.desc}</div>
              </div>
              <button 
                className={`btn btn-sm ${item.btn === 'Désactiver' ? 'btn-danger' : 'btn-secondary'}`} 
                onClick={item.action} 
                style={{ border: 'none', borderRadius: 8, padding: '9px 16px', fontWeight: 700 }}
              >
                {item.btn}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashLayout>
  )
}