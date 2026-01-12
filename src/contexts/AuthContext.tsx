"use client"

import { createContext, useContext, useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'

interface Profile {
  id: string
  name: string
  role: string
  clinic_id: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const initializeAuth = async () => {
      try {
        console.log('🔐 ===== INICIALIZANDO AUTH =====')

        // Importar Supabase dinamicamente para capturar erros
        const { supabase } = await import('@/lib/supabase')

        // Verificar sessão atual
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError) {
          console.error('❌ Erro ao obter sessão:', sessionError)
          setLoading(false)
          return
        }
        
        console.log('🔐 Sessão inicial:', !!session?.user)
        setUser(session?.user ?? null)
        
        if (session?.user) {
          await loadProfile(session.user.id)
        } else {
          setLoading(false)
        }

        // Escutar mudanças de autenticação
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('🔐 Auth event:', event, !!session?.user)
            setUser(session?.user ?? null)
            
            if (session?.user) {
              await loadProfile(session.user.id)
            } else {
              setProfile(null)
              setLoading(false)
            }
          }
        )

        return () => subscription.unsubscribe()

      } catch (error) {
        console.error('❌ Erro ao inicializar auth:', error)
        setLoading(false)
      }
    }

    initializeAuth()
  }, [mounted])

  const loadProfile = async (userId: string) => {
    try {
      console.log('👤 Carregando perfil para:', userId)
      
      const { supabase } = await import('@/lib/supabase')
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar perfil:', error)
        
        // Se o perfil não existe, pode ser um usuário novo
        if (error.code === 'PGRST116') {
          console.log('⚠️ Perfil não encontrado - usuário novo?')
        }
        setProfile(null)
      } else {
        console.log('✅ Perfil carregado:', data.name, data.role)
        setProfile(data)
      }
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar perfil:', error)
      setProfile(null)
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      console.log('🚪 Fazendo logout...')
      
      const { supabase } = await import('@/lib/supabase')
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        throw error
      }
      
      console.log('✅ Logout realizado com sucesso')
    } catch (error) {
      console.error('❌ Erro no logout:', error)
      throw error
    }
  }

  // Renderizar estado consistente durante hidratação
  if (!mounted) {
    return (
      <AuthContext.Provider value={{ user: null, profile: null, loading: true, signOut }}>
        <div suppressHydrationWarning>
          {children}
        </div>
      </AuthContext.Provider>
    )
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}