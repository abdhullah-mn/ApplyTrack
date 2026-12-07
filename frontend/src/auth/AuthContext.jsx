import { createContext, useContext, useMemo, useState } from 'react'
import apiClient, { setAccessToken } from '../api/client'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const value = useMemo(() => ({
    user,
    register: async (details) => {
      const { data } = await apiClient.post('/api/auth/register', details)
      setAccessToken(data.accessToken); setUser(data.user)
    },
    login: async (details) => {
      const { data } = await apiClient.post('/api/auth/login', details)
      setAccessToken(data.accessToken); setUser(data.user)
    },
    logout: () => { setAccessToken(null); setUser(null) },
  }), [user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() { return useContext(AuthContext) }
