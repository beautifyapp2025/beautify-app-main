"use client"

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Loader2, AlertCircle, Eye, EyeOff, Building, Shield, User, Users, Settings } from 'lucide-react'

export default function AdminLoginPage() {
  const params = useParams()
  const router = useRouter()
  const tenantSlug = params.tenant as string
  
  const [tenant, setTenant] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loginLoading, setLoginLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [debugInfo, setDebugInfo] = useState('')
  
  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
    role: '' // admin, secretary, professional
  })

  useEffect(() => {
    loadTenant()
  }, [tenantSlug])

  const loadTenant = async () => {
    try {
      console.log('🔍 === DEBUG TENANT LOADING ===')
      console.log('🔍 Parâmetro tenant recebido:', tenantSlug)
      
      setDebugInfo(`Buscando salão: ${tenantSlug}`)

      if (!tenantSlug) {
        console.error('❌ Parâmetro tenant está vazio')
        setError('Parâmetro de salão não encontrado na URL')
        return
      }
      
      const cleanSlug = tenantSlug.toLowerCase().trim()
      console.log('🔍 Slug limpo:', cleanSlug)
      
      console.log('🔍 Fazendo query no Supabase...')
      const { data, error, count } = await supabase
        .from('tenants')
        .select('*', { count: 'exact' })
        .eq('subdomain', cleanSlug)

      console.log('🔍 Resultado da query:')
      console.log('- Data:', data)
      console.log('- Error:', error)
      console.log('- Count:', count)

      if (error) {
        console.error('❌ Erro na query:', error)
        setError(`Erro ao buscar salão: ${error.message}`)
        setDebugInfo(`Erro: ${error.message}`)
        return
      }

      if (!data || data.length === 0) {
        console.error('❌ Nenhum salão encontrado com subdomain:', cleanSlug)
        
        const { data: allTenants } = await supabase
          .from('tenants')
          .select('subdomain, name, active')
          .limit(10)
        
        console.log('📋 Tenants disponíveis:', allTenants)
        setError(`Salão "${cleanSlug}" não encontrado`)
        setDebugInfo(`Salão não encontrado. Tenants disponíveis: ${allTenants?.map(t => `${t.subdomain} (${t.active ? 'ativo' : 'inativo'})`).join(', ')}`)
        return
      }

      const tenantData = data[0]
      
      if (!tenantData.active) {
        console.error('❌ Salão está inativo:', tenantData.name)
        setError(`O salão "${tenantData.name}" está temporariamente inativo`)
        setDebugInfo(`Salão encontrado mas está inativo`)
        return
      }
      
      console.log('✅ Salão encontrado:', tenantData.name, 'ID:', tenantData.id)
      setTenant(tenantData)
      setDebugInfo(`Salão carregado: ${tenantData.name}`)
      
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar salão:', error)
      setError('Erro inesperado: ' + (error as Error).message)
      setDebugInfo(`Erro inesperado: ${(error as Error).message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginLoading(true)
    setError('')

    console.log('🔐 === LOGIN ADMINISTRATIVO ===')
    console.log('🏢 Salão:', tenant?.name)
    console.log('📧 Email:', loginData.email)
    console.log('👤 Role:', loginData.role)

    try {
      if (!loginData.email || !loginData.password || !loginData.role) {
        setError('Preencha todos os campos')
        return
      }

      if (!tenant) {
        setError('Salão não carregado')
        return
      }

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

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user!.id)
        .eq('clinic_id', tenant.id)
        .eq('role', loginData.role)
        .eq('is_active', true)
        .single()

      if (profileError || !profile) {
        console.error('❌ Perfil não encontrado:', profileError)
        setError(`Você não tem permissão como ${getRoleText(loginData.role)} neste salão`)
        await supabase.auth.signOut()
        return
      }

      console.log('✅ Perfil encontrado:', profile.name, profile.role)

      const dashboardUrl = getDashboardUrl(profile.role)
      console.log('🎯 Redirecionando para:', dashboardUrl)
      
      toast.success(`Bem-vindo, ${profile.name}!`)
      router.push(dashboardUrl)
      
    } catch (error) {
      console.error('❌ Erro inesperado no login:', error)
      setError('Erro inesperado: ' + (error as Error).message)
    } finally {
      setLoginLoading(false)
    }
  }

  const getDashboardUrl = (role: string) => {
    switch (role) {
      case 'admin':
        return `/admin/dashboard?salon=${tenantSlug}`
      case 'secretary':
        return `/secretary/dashboard?salon=${tenantSlug}`
      case 'professional':
        return `/professional/dashboard?salon=${tenantSlug}`
      default:
        return `/admin-login/${tenantSlug}`
    }
  }

  const getRoleText = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador'
      case 'secretary': return 'Secretária'
      case 'professional': return 'Profissional'
      default: return role
    }
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Settings className="h-5 w-5" />
      case 'secretary': return <Users className="h-5 w-5" />
      case 'professional': return <User className="h-5 w-5" />
      default: return <Shield className="h-5 w-5" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
          <p>Carregando salão...</p>
          {debugInfo && <p className="text-sm text-gray-300 mt-2">{debugInfo}</p>}
        </div>
      </div>
    )
  }

  if (error && !tenant) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-white">
          <CardHeader className="text-center">
            <CardTitle className="text-red-600">Erro</CardTitle>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            
            {debugInfo && (
              <div className="mt-4 p-3 bg-gray-100 rounded text-sm">
                <strong>Debug:</strong> {debugInfo}
              </div>
            )}
            
            <div className="mt-4 space-y-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => router.push('/')}
              >
                Voltar ao Início
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.location.reload()}
              >
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-white">Salão não encontrado</div>
      </div>
    )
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
              <p className="text-sm text-gray-600">Painel Administrativo</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center text-gray-600 mb-4">
            <Shield className="h-5 w-5 mr-2" />
            <span className="text-sm">Acesso para Funcionários</span>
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
              <Label htmlFor="role">Tipo de Usuário</Label>
              <Select value={loginData.role} onValueChange={(value) => setLoginData({...loginData, role: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione seu tipo de acesso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">
                    <div className="flex items-center">
                      <Settings className="h-4 w-4 mr-2" />
                      Administrador
                    </div>
                  </SelectItem>
                  <SelectItem value="secretary">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      Secretária
                    </div>
                  </SelectItem>
                  <SelectItem value="professional">
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-2" />
                      Profissional
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={loginData.email}
                onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                placeholder="seu@email.com"
                required
                disabled={loginLoading}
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
                  disabled={loginLoading}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loginLoading}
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
              disabled={loginLoading || !loginData.role}
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Entrando...
                </>
              ) : (
                <div className="flex items-center">
                  {loginData.role && getRoleIcon(loginData.role)}
                  <span className="ml-2">
                    Entrar como {loginData.role ? getRoleText(loginData.role) : 'Funcionário'}
                  </span>
                </div>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              Use as credenciais fornecidas pelo administrador do salão
            </p>
            
            <div className="mt-4 pt-4 border-t">
              <Button
                variant="link"
                size="sm"
                onClick={() => router.push(`/tenant/${tenantSlug}`)}
                className="text-gray-500 hover:text-gray-700"
              >
                ← Voltar para agendamento de clientes
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}