"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface SalonAuthProps {
  salonId?: string
  salonName?: string
}

export function SalonAuth({ salonId, salonName }: SalonAuthProps) {
  const [activeTab, setActiveTab] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [salon, setSalon] = useState<any>(null)

  // Estados do formulário
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Carregar dados do salão
  useEffect(() => {
    if (salonId) {
      loadSalon()
    }
  }, [salonId])

  const loadSalon = async () => {
    try {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .eq('id', salonId)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar salão:', error)
        return
      }

      console.log('🏢 Salão carregado:', data.name)
      setSalon(data)
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('🔐 Fazendo login no salão:', salon?.name || salonName)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        console.error('❌ Erro no login:', error)
        setError('Email ou senha incorretos')
        return
      }

      console.log('✅ Login realizado:', data.user?.id)

      // Verificar se o usuário tem acesso a este salão
      if (salonId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user!.id)
          .eq('clinic_id', salonId)
          .single()

        if (!profile) {
          console.log('⚠️ Usuário não tem acesso a este salão')
          setError('Você não tem acesso a este salão')
          await supabase.auth.signOut()
          return
        }

        console.log('✅ Usuário tem acesso ao salão:', profile.role)
      }

      toast.success(`Bem-vindo ao ${salon?.name || salonName || 'salão'}!`)
      
      // Redirecionar para o dashboard do salão
      window.location.href = `/salon/${salonId}/dashboard`
      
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

    console.log('📝 Criando conta no salão:', salon?.name || salonName)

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

      // Criar usuário
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            clinic_id: salonId
          }
        }
      })

      if (error) {
        console.error('❌ Erro no cadastro:', error)
        if (error.message.includes('already registered')) {
          setError('Este email já está cadastrado')
        } else {
          setError(error.message)
        }
        return
      }

      console.log('✅ Conta criada:', data.user?.id)

      // Criar perfil no salão
      if (data.user && salonId) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            name,
            role: 'client',
            clinic_id: salonId,
            is_active: true
          })

        if (profileError) {
          console.error('⚠️ Erro ao criar perfil:', profileError)
        } else {
          console.log('✅ Perfil criado no salão')
        }
      }

      toast.success(`Conta criada no ${salon?.name || salonName || 'salão'}!`)
      
      // Redirecionar para o dashboard do salão
      window.location.href = `/salon/${salonId}/dashboard`
      
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      setError('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  const displayName = salon?.name || salonName || 'Salão'

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-pink-600">
            {displayName}
          </CardTitle>
          <CardDescription>
            Entre ou cadastre-se para acessar o salão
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

                <Button type="submit" className="w-full bg-pink-600 hover:bg-pink-700" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Entrando no salão...
                    </>
                  ) : (
                    `Entrar no ${displayName}`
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

                <Button type="submit" className="w-full bg-pink-600 hover:bg-pink-700" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Criando conta...
                    </>
                  ) : (
                    `Cadastrar no ${displayName}`
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}