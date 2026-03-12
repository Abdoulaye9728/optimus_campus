import { createContext, useContext, useState, useEffect } from 'react'
import seedData from '../data/seed.json' // On garde seedData uniquement pour les routes de redirection
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // 1. Persistance de la session au rafraîchissement
  useEffect(() => {
    const stored = localStorage.getItem('oc_user')
    if (stored) {
      setUser(JSON.parse(stored))
    }
    setLoading(false)
  }, [])

  // 2. Login RÉEL avec Supabase
  const login = async (email, password) => {
    try {
      // On cherche l'utilisateur dans la table 'users' de Supabase
      const { data, error } = await await supabase
        .from('users')
        .select('*')
        .eq('email', email.toLowerCase())
        .eq('password', password) // On vérifie le mot de passe en clair (comme dans ton seed)
        .single();

      if (error || !data) {
        return { success: false, error: 'Email ou mot de passe incorrect.' }
      }

      // Si trouvé, on prépare l'objet utilisateur sans le mot de passe
      const { password: _p, ...safeUser } = data
      
      // On sauvegarde dans localStorage et le State
      localStorage.setItem('oc_user', JSON.stringify(safeUser))
      setUser(safeUser)

      // On récupère la route de redirection depuis seedData (ou on peut la coder en dur)
      const redirectPath = seedData.loginRoutes[safeUser.role]

      return { success: true, user: safeUser, redirect: redirectPath }
    } catch (err) {
      return { success: false, error: 'Erreur de connexion au serveur.' }
    }
  }

  const logout = () => {
    localStorage.removeItem('oc_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)