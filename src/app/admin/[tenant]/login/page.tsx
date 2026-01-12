"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Loader2, AlertCircle, Eye, EyeOff, Building2, ArrowLeft } from 'lucide-react'

interface TenantData {
  id: string
  name: string
  subdomain: string
  primary_color: string
  secondary_color: string
  logo?: string
}

export default function TenantAdminLogin() {
  const params = useParams()
  const router = useRouter()
  const tenantSlug = params?.tenant as string

  const [loading, setLoading] = useState(false)
  const [loadingTenant, setLoadingTenant] = useState(true)
  const [error, setError] = useState('')
  const [tenant, setTenant] = useState<TenantData | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  })

  useEffect(() => {
    loadTenantData()
    checkIfAlreadyLoggedIn()
  }, [tenantSlug])

  const loadTenantData = async () => {
    try {
      console.log('🏢 Carregando dados do tenant:', tenantSlug)
      
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select('*')
        .eq('subdomain', tenantSlug)
        .single()

      if (tenantError || !tenantData) {
        console.error('❌ Tenant não encontrado:', tenantError)
        setError('Salão não encontrado')
        return
      }

      console.log('✅ Tenant encontrado:', tenantData.name)
      setTenant(tenantData)
      
    } catch (error) {
      console.error('❌ Erro ao carregar tenant:', error)
      setError('Erro ao carregar dados do salão')
    } finally {
      setLoadingTenant(false)
    }
  }

  const checkIfAlreadyLoggedIn = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user && tenant) {
        console.log('✅ Usuário já logado, verificando acesso...')
        // Verificar se tem acesso ao tenant
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .eq('clinic_id', tenant.id)
          .single()

        if (profile && profile.is_active) {
          console.log('✅ Acesso confirmado, redirecionando para dashboard')
          router.push(`/admin/${tenantSlug}`)
        }
      }
    } catch (error) {
      console.log('ℹ️ Usuário não logado ou sem acesso')
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('🔐 === LOGIN ADMIN ===')
    console.log('🏢 Salão:', tenant?.name)
    console.log('📧 Email:', loginData.email)

    try {
      // Validações básicas
      if (!loginData.email || !loginData.password) {
        setError('Preencha todos os campos')
        return
      }

      if (!tenant) {
        setError('Dados do salão não carregados')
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

      // 2. Verificar se o usuário tem perfil neste salão
      console.log('👤 Verificando acesso ao salão...')
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user!.id)
        .eq('clinic_id', tenant.id)

      if (profileError) {
        console.error('❌ Erro ao buscar perfil:', profileError)
        setError('Erro ao verificar acesso: ' + profileError.message)
        await supabase.auth.signOut()
        return
      }

      if (!profiles || profiles.length === 0) {
        console.log('⚠️ Usuário não tem acesso a este salão')
        setError('Você não tem acesso a este salão. Entre em contato com o administrador.')
        await supabase.auth.signOut()
        return
      }

      const userProfile = profiles[0]
      console.log('✅ Perfil encontrado:', userProfile.name, '- Role:', userProfile.role)

      // 3. Verificar se o perfil está ativo
      if (!userProfile.is_active) {
        console.log('⚠️ Perfil inativo')
        setError('Sua conta está inativa. Entre em contato com o administrador.')
        await supabase.auth.signOut()
        return
      }

      // 4. Verificar se tem permissão administrativa
      if (!['admin', 'professional', 'secretary'].includes(userProfile.role)) {
        console.log('⚠️ Usuário não tem permissão administrativa')
        setError('Você não tem permissão para acessar o painel administrativo.')
        await supabase.auth.signOut()
        return
      }

      console.log('🎉 Login administrativo realizado com sucesso!')
      toast.success(`Bem-vindo ao painel do ${tenant.name}, ${userProfile.name}!`)
      
      // Redirecionar para o dashboard
      router.push(`/admin/${tenantSlug}`)
      
    } catch (error) {
      console.error('❌ Erro inesperado no login:', error)
      setError('Erro inesperado: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loadingTenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">Carregando...</h2>
          <p className="text-gray-600">Verificando dados do salão</p>
        </div>
      </div>
    )
  }

  if (error && !tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-600">Salão não encontrado</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button onClick={() => router.push('/')} className="w-full">
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!tenant) return null

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-2xl mr-4"
              style={{ backgroundColor: tenant.primary_color }}
            >
              {tenant.name.charAt(0).toUpperCase()}
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">{tenant.name}</CardTitle>
          <CardDescription>
            Painel Administrativo
          </CardDescription>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={loginData.email}
                onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                placeholder="seu@email.com"
                required
                disabled={loading}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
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
              style={{ backgroundColor: tenant.primary_color }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  <Building2 className="h-4 w-4 mr-2" />
                  Acessar Painel
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Button
              variant="link"
              onClick={() => router.push('/')}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Voltar ao início
            </Button>
          </div>

          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              Acesso restrito a funcionários autorizados
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}