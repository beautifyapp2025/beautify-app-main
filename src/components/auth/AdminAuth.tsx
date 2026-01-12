"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Loader2, AlertCircle, Eye, EyeOff, Shield, Building } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { AdminAuth } from '@/lib/auth-admin'

interface AdminAuthProps {
  tenant: any
  onSuccess: (profile: any) => void
  requiredRole?: string[]
}

export function AdminAuthComponent({ tenant, onSuccess, requiredRole }: AdminAuthProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  })

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('🔐 === LOGIN ADMINISTRATIVO ===')
    console.log('🏢 Salão:', tenant.name)
    console.log('📧 Email:', loginData.email)

    try {
      // Validações básicas
      if (!loginData.email || !loginData.password) {
        setError('Preencha todos os campos')
        return
      }

      // 1. Fazer login no Supabase Auth
      console.log('🔑 Fazendo login...')
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: loginData.email,
        password: loginData.password
      })

      if (authError) {
        console.error('❌ Erro no login:', authError.message)
        if (authError.message.includes('Invalid login credentials')) {
          setError('Email ou senha incorretos')
        } else {
          setError('Erro ao fazer login: ' + authError.message)
        }
        return
      }

      console.log('✅ Login realizado! Usuário ID:', authData.user?.id)

      // 2. Verificar acesso administrativo
      const profile = await AdminAuth.checkAdminAccess(tenant.subdomain, requiredRole)
      
      if (!profile) {
        setError('Você não tem permissão para acessar este painel administrativo')
        await supabase.auth.signOut()
        return
      }

      console.log('🎉 Acesso administrativo autorizado!')
      toast.success(`Bem-vindo ao painel ${profile.role}, ${profile.name}!`)
      onSuccess(profile)
      
    } catch (error) {
      console.error('❌ Erro inesperado no login:', error)
      setError('Erro inesperado: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getRoleText = () => {
    if (!requiredRole || requiredRole.length === 0) return 'Administrativo'
    if (requiredRole.includes('admin')) return 'Administrador'
    if (requiredRole.includes('secretary')) return 'Secretária'
    if (requiredRole.includes('professional')) return 'Profissional'
    return 'Administrativo'
  }

  const primaryColor = tenant.primary_color || '#ec4899'

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mr-4"
              style={{ backgroundColor: primaryColor }}
            >
              <Building className="h-8 w-8 text-white" />
            </div>
            <div className="text-left">
              <CardTitle className="text-xl">{tenant.name}</CardTitle>
              <p className="text-sm text-gray-600">Painel {getRoleText()}</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center text-gray-600 mb-4">
            <Shield className="h-5 w-5 mr-2" />
            <span className="text-sm">Acesso Restrito</span>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                value={loginData.email}
                onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                placeholder="seu@email.com"
                required
                disabled={loading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="admin-password">Senha</Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={loginData.password}
                  onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                  placeholder="Sua senha"
                  required
                  disabled={loading}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full hover:opacity-90" 
              style={{ backgroundColor: primaryColor }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Entrando...
                </>
              ) : (
                `Entrar no Painel ${getRoleText()}`
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              Apenas funcionários autorizados podem acessar este painel
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}