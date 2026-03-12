import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setLoading(false)
    setSent(true)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f7fb' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 44, width: '100%', maxWidth: 420, boxShadow: '0 8px 48px rgba(0,0,0,.06)' }} className="fade-in">

        <Link to="/login" style={{ fontSize: '.82rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 24 }}>
          ← Retour à la connexion
        </Link>

        <div style={{ width: 52, height: 52, borderRadius: 12, background: 'var(--gold-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: 20 }}>🔑</div>

        <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.4rem', color: 'var(--ink)', marginBottom: 6 }}>
          Mot de passe oublié
        </div>
        <div style={{ fontSize: '.88rem', color: 'var(--slate)', marginBottom: 24 }}>
          Saisissez votre email pour recevoir un lien de réinitialisation.
        </div>

        {!sent ? (
          <div>
            <div className="form-group">
              <label className="form-label">Adresse email</label>
              <input
                className="form-input"
                type="email"
                placeholder="vous@etablissement.edu"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button onClick={handleSubmit} className="btn btn-primary btn-full" style={{ padding: 13 }} disabled={loading}>
              {loading ? 'Envoi en cours...' : 'Envoyer le lien →'}
            </button>
          </div>
        ) : (
          <div>
            <div className="alert alert-success" style={{ marginBottom: 20, lineHeight: 1.6 }}>
              ✅ Un lien de réinitialisation a été envoyé à <strong>{email}</strong>.<br />
              Vérifiez votre boîte de réception et vos spams.
            </div>
            <Link to="/login" className="btn btn-secondary btn-full" style={{ padding: 13, justifyContent: 'center', display: 'flex' }}>
              ← Retour à la connexion
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
