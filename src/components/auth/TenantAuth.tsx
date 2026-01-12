"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Loader2, AlertCircle, Eye, EyeOff, X, UserCheck, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface TenantAuthProps {
  salon: any
  onSuccess: (user: any) => void
  onClose: () => void
}

export function TenantAuth({ salon, onSuccess, onClose }: TenantAuthProps) {
  const [activeTab, setActiveTab] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [emailExists, setEmailExists] = useState(false)
  const [checkingEmail, setCheckingEmail] = useState(false)

  // 🔑 NOVOS ESTADOS PARA RESET DE SENHA
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  // Estados do formulário de login
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  })

  // Estados do formulário de cadastro
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  })

  // 🔍 FUNÇÃO: Verificar email usando função SQL
  const checkEmailExists = async (email: string) => {
    if (!email || !email.includes('@')) {
      console.log('❌ Email inválido para verificação:', email)
      return false
    }
    
    try {
      setCheckingEmail(true)
      const cleanEmail = email.trim().toLowerCase()
      console.log('🔍 === VERIFICANDO EMAIL ===')
      console.log('📧 Email original:', email)
      console.log('🧹 Email limpo:', cleanEmail)
      
      // Chamar função SQL
      console.log('🔄 Chamando função SQL check_email_exists...')
      const { data, error } = await supabase.rpc('check_email_exists', {
        email_to_check: cleanEmail
      })

      console.log('📊 Resposta da função SQL:')
      console.log('  - Data:', data)
      console.log('  - Error:', error)
      console.log('  - Tipo do data:', typeof data)

      if (error) {
        console.error('❌ Erro na função SQL:', error)
        console.error('  - Message:', error.message)
        console.error('  - Code:', error.code)
        return false
      }

      const exists = data === true
      console.log('✅ Resultado final:', exists ? 'EMAIL EXISTE' : 'EMAIL DISPONÍVEL')
      return exists
      
    } catch (error) {
      console.error('❌ Erro inesperado ao verificar email:', error)
      return false
    } finally {
      setCheckingEmail(false)
    }
  }

  // 🔍 FUNÇÃO: Validar email no campo de cadastro COM LOGS
  const handleEmailChange = async (email: string) => {
    console.log('📝 === MUDANÇA NO EMAIL ===')
    console.log('📧 Novo email:', email)
    
    setRegisterData({...registerData, email})
    setEmailExists(false)
    setError('')
    
    // Só verificar se email estiver completo e válido
    if (email && email.includes('@') && email.includes('.') && email.length > 5) {
      console.log('✅ Email válido para verificação, chamando checkEmailExists...')
      const exists = await checkEmailExists(email)
      console.log('📊 Resultado da verificação:', exists)
      
      if (exists) {
        console.log('⚠️ Email já existe! Mostrando alerta...')
        setEmailExists(true)
        setError('Este email já possui uma conta. Que tal fazer login?')
      } else {
        console.log('✅ Email disponível!')
      }
    } else {
      console.log('⏭️ Email ainda não está completo, pulando verificação')
    }
  }

  // 🔑 NOVA FUNÇÃO: Reset de senha
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setResetLoading(true)

    try {
      if (!resetEmail) {
        toast.error('Digite seu email')
        return
      }

      console.log('🔑 Enviando reset de senha para:', resetEmail)
      
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) {
        console.error('❌ Erro no reset:', error)
        toast.error('Erro ao enviar email: ' + error.message)
        return
      }

      console.log('✅ Email de reset enviado!')
      setResetSent(true)
      toast.success('Email de recuperação enviado! Verifique sua caixa de entrada.')
      
    } catch (error) {
      console.error('❌ Erro inesperado no reset:', error)
      toast.error('Erro inesperado')
    } finally {
      setResetLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('🔐 === INICIANDO LOGIN ===')
    console.log('🏢 Salão:', salon.name, 'ID:', salon.id)
    console.log('📧 Email:', loginData.email)

    try {
      // Validações básicas
      if (!loginData.email || !loginData.password) {
        setError('Preencha todos os campos')
        return
      }

      // 1. Fazer login no Supabase Auth
      console.log('🔑 Fazendo login no Supabase Auth...')
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: loginData.email,
        password: loginData.password
      })

      if (authError) {
        console.error('❌ Erro no login Auth:', authError.message)
        if (authError.message.includes('Invalid login credentials')) {
          setError('Email ou senha incorretos')
        } else {
          setError('Erro ao fazer login: ' + authError.message)
        }
        return
      }

      console.log('✅ Login Auth realizado! Usuário ID:', authData.user?.id)

      // 2. Verificar se o usuário tem perfil neste salão
      console.log('👤 Verificando perfil no salão...')
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user!.id)
        .eq('clinic_id', salon.id)

      if (profileError) {
        console.error('❌ Erro ao buscar perfil:', profileError)
        setError('Erro ao verificar perfil: ' + profileError.message)
        await supabase.auth.signOut()
        return
      }

      console.log('🔍 Perfis encontrados:', profiles?.length || 0)

      if (!profiles || profiles.length === 0) {
        console.log('⚠️ Usuário não tem perfil neste salão')
        setError('Você não tem acesso a este salão. Cadastre-se primeiro.')
        await supabase.auth.signOut()
        return
      }

      const userProfile = profiles[0]
      console.log('✅ Perfil encontrado:', userProfile.name, '- Role:', userProfile.role)

      // 3. Verificar se o perfil está ativo
      if (!userProfile.is_active) {
        console.log('⚠️ Perfil inativo')
        setError('Sua conta está inativa. Entre em contato com o salão.')
        await supabase.auth.signOut()
        return
      }

      console.log('🎉 Login realizado com sucesso!')
      toast.success(`Bem-vindo ao ${salon.name}, ${userProfile.name}!`)
      onSuccess(authData.user)
      
    } catch (error) {
      console.error('❌ Erro inesperado no login:', error)
      setError('Erro inesperado: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    console.log('📝 === INICIANDO CADASTRO ===')
    console.log('🏢 Salão:', salon.name, 'ID:', salon.id)
    console.log('📧 Email:', registerData.email)

    try {
      // Validações
      if (!registerData.name || !registerData.email || !registerData.phone || !registerData.password) {
        setError('Preencha todos os campos obrigatórios')
        return
      }

      if (registerData.password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres')
        return
      }

      if (registerData.password !== registerData.confirmPassword) {
        setError('As senhas não coincidem')
        return
      }

      // Validar formato do email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(registerData.email)) {
        setError('Email inválido')
        return
      }

      // 🔍 VALIDAÇÃO FINAL REAL COM LOGS: Verificar se email já existe
      console.log('🔍 === VERIFICAÇÃO FINAL DE EMAIL ===')
      const emailAlreadyExists = await checkEmailExists(registerData.email)
      console.log('📊 Email já existe?', emailAlreadyExists)
      
      if (emailAlreadyExists) {
        console.log('❌ BLOQUEANDO CADASTRO - Email já existe!')
        setError('Este email já possui uma conta. Faça login ou use outro email.')
        setActiveTab('login')
        setLoginData({ email: registerData.email, password: '' })
        return
      }

      console.log('✅ Email disponível, prosseguindo com cadastro...')

      // 1. Criar usuário no Supabase Auth
      console.log('🔑 Criando usuário no Supabase Auth...')
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: registerData.email,
        password: registerData.password,
        options: {
          data: {
            name: registerData.name,
            phone: registerData.phone,
            salon_id: salon.id,
            salon_name: salon.name
          }
        }
      })

      if (authError) {
        console.error('❌ Erro no cadastro Auth:', authError.message)
        if (authError.message.includes('already registered') || authError.message.includes('User already registered')) {
          console.log('❌ Supabase detectou email duplicado!')
          setError('Este email já está cadastrado. Tente fazer login.')
          setActiveTab('login')
          setLoginData({ email: registerData.email, password: '' })
        } else if (authError.message.includes('Password should be at least')) {
          setError('A senha deve ter pelo menos 6 caracteres')
        } else {
          setError('Erro no cadastro: ' + authError.message)
        }
        return
      }

      console.log('✅ Usuário criado no Auth! ID:', authData.user?.id)
      console.log('📧 Email salvo no auth.users:', authData.user?.email)

      if (!authData.user) {
        setError('Erro na criação do usuário')
        return
      }

      // 2. Usar função segura para criar perfil
      console.log('📝 Criando perfil usando função segura...')
      
      const { data: profileResult, error: functionError } = await supabase.rpc('create_user_profile', {
        user_id: authData.user.id,
        user_name: registerData.name.trim(),
        clinic_id: salon.id,
        user_role: 'client'
      })

      if (functionError) {
        console.error('❌ Erro na função de criar perfil:', functionError)
        await supabase.auth.signOut()
        setError('Erro ao criar perfil: ' + functionError.message)
        return
      }

      console.log('✅ Perfil criado com sucesso:', profileResult)
      console.log('🎉 Cadastro realizado com sucesso!')
      
      toast.success(`Conta criada no ${salon.name}!`)
      onSuccess(authData.user)
      
    } catch (error) {
      console.error('❌ Erro inesperado no cadastro:', error)
      setError('Erro inesperado: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setLoginData({ email: '', password: '' })
    setRegisterData({ name: '', email: '', phone: '', password: '', confirmPassword: '' })
    setError('')
    setEmailExists(false)
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const primaryColor = salon.primary_color || '#ec4899'

  return (
    <>
      <Dialog open={true} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg mr-3"
                  style={{ backgroundColor: primaryColor }}
                >
                  {salon.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <DialogTitle className="text-lg">{salon.name}</DialogTitle>
                  <p className="text-sm text-gray-500">Sistema de Agendamento</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="mt-4">
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* 🔍 ALERTA QUANDO EMAIL JÁ EXISTE */}
            {emailExists && (
              <Alert className="mb-4 border-blue-200 bg-blue-50">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  Este email já possui uma conta. 
                  <Button 
                    variant="link" 
                    className="p-0 h-auto text-blue-600 underline ml-1"
                    onClick={() => {
                      setActiveTab('login')
                      setLoginData({ email: registerData.email, password: '' })
                    }}
                  >
                    Clique aqui para fazer login
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            <Tabs value={activeTab} onValueChange={(value) => {
              setActiveTab(value)
              setError('')
              setEmailExists(false)
            }}>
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
                      value={loginData.email}
                      onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                      placeholder="seu@email.com"
                      required
                      disabled={loading}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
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
                      'Entrar'
                    )}
                  </Button>

                  {/* 🔑 NOVO: Link para reset de senha */}
                  <div className="text-center">
                    <Button
                      type="button"
                      variant="link"
                      className="text-sm text-gray-600 hover:text-gray-800"
                      onClick={() => {
                        setShowResetModal(true)
                        setResetEmail(loginData.email)
                      }}
                    >
                      Esqueci minha senha
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nome Completo *</Label>
                    <Input
                      id="register-name"
                      value={registerData.name}
                      onChange={(e) => setRegisterData({...registerData, name: e.target.value})}
                      placeholder="Seu nome completo"
                      required
                      disabled={loading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email *</Label>
                    <div className="relative">
                      <Input
                        id="register-email"
                        type="email"
                        value={registerData.email}
                        onChange={(e) => handleEmailChange(e.target.value)}
                        placeholder="seu@email.com"
                        required
                        disabled={loading || checkingEmail}
                        className={emailExists ? 'border-blue-300 bg-blue-50' : ''}
                      />
                      {checkingEmail && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-phone">Telefone *</Label>
                    <Input
                      id="register-phone"
                      value={registerData.phone}
                      onChange={(e) => setRegisterData({...registerData, phone: e.target.value})}
                      placeholder="(11) 99999-9999"
                      required
                      disabled={loading}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Senha *</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        value={registerData.password}
                        onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                        placeholder="Crie uma senha (mín. 6 caracteres)"
                        required
                        minLength={6}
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

                  <div className="space-y-2">
                    <Label htmlFor="register-confirm-password">Confirmar Senha *</Label>
                    <div className="relative">
                      <Input
                        id="register-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={registerData.confirmPassword}
                        onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                        placeholder="Confirme sua senha"
                        required
                        minLength={6}
                        disabled={loading}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        disabled={loading}
                      >
                        {showConfirmPassword ? (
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
                    disabled={loading || emailExists || checkingEmail}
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

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500">
                Ao criar uma conta, você concorda com nossos termos de uso
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 🔑 NOVO: Modal de Reset de Senha */}
      <Dialog open={showResetModal} onOpenChange={setShowResetModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Mail className="h-5 w-5 mr-2" />
              Recuperar Senha
            </DialogTitle>
          </DialogHeader>

          {!resetSent ? (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Digite seu email"
                  required
                  disabled={resetLoading}
                />
              </div>

              <div className="flex space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowResetModal(false)}
                  disabled={resetLoading}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  style={{ backgroundColor: primaryColor }}
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    'Enviar Email'
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <Mail className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium">Email enviado!</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Verifique sua caixa de entrada e clique no link para redefinir sua senha.
                </p>
              </div>
              <Button
                onClick={() => {
                  setShowResetModal(false)
                  setResetSent(false)
                  setResetEmail('')
                }}
                className="w-full"
                style={{ backgroundColor: primaryColor }}
              >
                Fechar
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}