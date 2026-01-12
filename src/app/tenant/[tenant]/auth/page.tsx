"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Loader2, AlertCircle, Sparkles } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function TenantAuthPage() {
  const params = useParams()
  const router = useRouter()
  const tenantSlug = params.tenant as string
  
  const [activeTab, setActiveTab] = useState('login')
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [salon, setSalon] = useState<any>(null)

  // Estados do formulário
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Carregar dados do salão
  useEffect(() => {
    loadSalon()
  }, [tenantSlug])

  const loadSalon = async () => {
    try {
      console.log('🔍 Buscando salão:', tenantSlug)
      
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('subdomain', tenantSlug)
        .single()

      if (error || !data) {
        console.error('❌ Salão não encontrado:', error)
        setError('Salão não encontrado')
        return
      }

      console.log('✅ Salão encontrado:', data.name)
      setSalon(data)
    } catch (error) {
      console.error('❌ Erro ao carregar salão:', error)
      setError('Erro ao carregar salão')
    } finally {
      setPageLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('🔐 Login no salão:', salon?.name)

    try {
      // 1. Fazer login no Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) {
        console.error('❌ Erro no login:', authError)
        setError('Email ou senha incorretos')
        return
      }

      console.log('✅ Login realizado:', authData.user?.id)

      // 2. Verificar se o usuário tem perfil neste salão
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user!.id)
        .eq('clinic_id', salon.id)
        .single()

      if (profileError || !profile) {
        console.error('❌ Usuário não tem acesso a este salão')
        setError('Você não tem acesso a este salão')
        await supabase.auth.signOut()
        return
      }

      console.log('✅ Perfil encontrado:', profile.role)
      toast.success(`Bem-vindo ao ${salon.name}!`)
      
      // 3. Redirecionar para o dashboard do salão
      router.push(`/tenant/${tenantSlug}/dashboard`)
      
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      setError('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('📝 Cadastro no salão:', salon?.name)

    try {
      // Validações
      if (password !== confirmPassword) {
        setError('As senhas não coincidem')
        return
      }

      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres')
        return
      }

      // 1. Criar usuário no Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            phone,
            salon_id: salon.id,
            salon_name: salon.name
          }
        }
      })

      if (authError) {
        console.error('❌ Erro no cadastro:', authError)
        if (authError.message.includes('already registered')) {
          setError('Este email já está cadastrado')
        } else {
          setError(authError.message)
        }
        return
      }

      console.log('✅ Usuário criado:', authData.user?.id)

      // 2. Criar perfil no salão
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            name,
            role: 'client',
            clinic_id: salon.id,
            is_active: true
          })

        if (profileError) {
          console.error('⚠️ Erro ao criar perfil:', profileError)
          setError('Erro ao criar perfil no salão')
          return
        }

        console.log('✅ Perfil criado no salão')
      }

      toast.success(`Conta criada no ${salon.name}!`)
      
      // 3. Redirecionar para o dashboard do salão
      router.push(`/tenant/${tenantSlug}/dashboard`)
      
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      setError('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando salão...</p>
        </div>
      </div>
    )
  }

  if (!salon) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-bold text-red-600 mb-4">Salão não encontrado</h2>
            <p>O salão "{tenantSlug}" não foi encontrado.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const primaryColor = salon.primary_color || '#ec4899'

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header do Salão */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center items-center h-16">
            <div className="flex items-center">
              <div 
                className="p-2 rounded-lg mr-3"
                style={{ backgroundColor: primaryColor }}
              >
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {salon.name}
                </h1>
                <p className="text-xs text-gray-500">Sistema de Agendamento</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold" style={{ color: primaryColor }}>
              Acesse {salon.name}
            </CardTitle>
            <CardDescription>
              Entre ou cadastre-se para agendar seus serviços
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="register">Cadastrar</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <Input
                      id="login-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Sua senha"
                      required
                    />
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
                      'Entrar'
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nome Completo</Label>
                    <Input
                      id="register-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome completo"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-phone">Telefone</Label>
                    <Input
                      id="register-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Senha</Label>
                    <Input
                      id="register-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Crie uma senha (mín. 6 caracteres)"
                      required
                      minLength={6}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-confirm-password">Confirmar Senha</Label>
                    <Input
                      id="register-confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirme sua senha"
                      required
                      minLength={6}
                    />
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
                        Criando conta...
                      </>
                    ) : (
                      'Criar Conta'
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}