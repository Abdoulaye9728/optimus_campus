import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function AdminLogin() {
  const { login, logout } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tempUser, setTempUser] = useState(null)

  const handleStep1 = async (e) => {
    setError('')
    setLoading(true)
    await new Promise(r => setTimeout(r, 700))
    const result = login(email, password)
    setLoading(false)
    if (result.success && result.user.role === 'super_admin') {
      setTempUser(result.user)
      setStep(2)
    } else if (result.success) {
      // Non-super_admin: logout immediately since login() persisted session
      logout()
      setError('Cet espace est réservé aux Super Administrateurs système.')
    } else {
      setError(result.error)
    }
  }

  const handleStep2 = async (e) => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 500))
    // Demo: accept any 6-digit code or "000000"
    if (otp.length === 6) {
      navigate('/dashboard/super-admin')
    } else {
      setError('Code invalide — saisissez 6 chiffres. Code démo : 000000')
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#070c1a 0%,#0d1628 100%)' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 44, width: '100%', maxWidth: 420, boxShadow: '0 8px 48px rgba(0,0,0,.3)' }} className="fade-in">

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Syne', fontWeight: 800, fontSize: '.9rem', color: 'var(--ink)' }}>OC</div>
          <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1rem', color: 'var(--ink)' }}>Optimus Campus — Admin</span>
        </div>

        {/* Progress */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
          {[1, 2].map(n => (
            <div key={n} style={{ flex: 1, height: 3, borderRadius: 2, background: step >= n ? 'var(--gold)' : '#e0e8f0', transition: 'background .3s' }} />
          ))}
        </div>

        <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.3rem', color: 'var(--ink)', marginBottom: 4 }}>
          {step === 1 ? 'Espace Administrateur' : 'Authentification 2FA'}
        </div>
        <div style={{ fontSize: '.85rem', color: 'var(--slate)', marginBottom: 24 }}>
          {step === 1
            ? 'Accès réservé aux Super Administrateurs Optimus Campus.'
            : "Saisissez le code reçu sur votre application d'authentification."}
        </div>

        {/* Error */}
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>⚠️ {error}</div>
        )}

        {step === 1 ? (
          <div>
            <div className="form-group">
              <label className="form-label">Email administrateur</label>
              <input className="form-input" type="email" placeholder="superadmin@optimuscampus.com" value={email} onChange={e => { setEmail(e.target.value); setError('') }} required />
            </div>
            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <input className="form-input" type="password" placeholder="••••••••" value={password} onChange={e => { setPassword(e.target.value); setError('') }} onKeyDown={e => { if (e.key === 'Enter') handleStep1() }} required />
            </div>
            <div className="alert alert-info" style={{ marginBottom: 16, fontSize: '.8rem' }}>
              💡 Démo : superadmin@optimuscampus.com / Admin@2026!
            </div>
            <button onClick={handleStep1} className="btn btn-primary btn-full" style={{ padding: 13 }} disabled={loading}>
              {loading ? 'Vérification...' : 'Continuer →'}
            </button>
          </div>
        ) : (
          <div>
            <div className="form-group">
              <label className="form-label">Code 2FA (6 chiffres)</label>
              <input
                className="form-input"
                type="text"
                placeholder="0 0 0 0 0 0"
                maxLength={6}
                value={otp}
                onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setError('') }}
                onKeyDown={e => { if (e.key === 'Enter' && otp.length === 6) handleStep2() }}
                style={{ letterSpacing: '0.3em', textAlign: 'center', fontSize: '1.5rem', fontFamily: 'monospace' }}
                required
                autoFocus
              />
              <div style={{ fontSize: '.75rem', color: 'var(--slate)', marginTop: 6 }}>
                💡 Démo : saisissez n'importe quel code à 6 chiffres (ex: <strong>000000</strong>)
              </div>
            </div>
            <button onClick={handleStep2} className="btn btn-primary btn-full" style={{ padding: 13 }} disabled={loading || otp.length < 6}>
              {loading ? '...' : 'Accéder au panel →'}
            </button>
          </div>
        )}

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <Link to="/login" style={{ fontSize: '.78rem', color: 'var(--slate)' }}>
            ← Connexion standard
          </Link>
        </div>
      </div>
    </div>
  )
}
