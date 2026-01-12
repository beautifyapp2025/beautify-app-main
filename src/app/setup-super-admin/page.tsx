"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Shield, Loader2, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'

export default function SetupSuperAdminPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: 'contato.bernardovt@gmail.com',
    password: 'bCM.rzn@33841220Resend1@',
    name: 'Bernardo - Super Admin'
  })
  const [userId, setUserId] = useState<string | null>(null)

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      console.log('🔐 Criando usuário super admin...')

      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            role: 'client' // Temporário, vamos atualizar depois
          }
        }
      })

      if (error) {
        console.error('❌ Erro ao criar usuário:', error)
        
        // Se o usuário já existe, tentar fazer login
        if (error.message.includes('already registered')) {
          toast.info('Usuário já existe, fazendo login...')
          
          const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
            email: formData.email,
            password: formData.password
          })

          if (loginError) {
            toast.error('Erro no login: ' + loginError.message)
            return
          }

          if (loginData.user) {
            setUserId(loginData.user.id)
            toast.success('Login realizado com sucesso!')
            setStep(2)
          }
          return
        }
        
        toast.error('Erro ao criar usuário: ' + error.message)
        return
      }

      if (data.user) {
        console.log('✅ Usuário criado:', data.user.id)
        setUserId(data.user.id)
        toast.success('Usuário criado com sucesso!')
        
        // Aguardar um pouco para o trigger criar o profile
        setTimeout(() => {
          setStep(2)
        }, 2000)
      }
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpgradeToSuperAdmin = async () => {
    if (!userId) return

    setIsLoading(true)

    try {
      console.log('🔧 Atualizando para super admin...')

      // Aguardar um pouco mais para garantir que o profile foi criado
      await new Promise(resolve => setTimeout(resolve, 1000))

      const { error } = await supabase
        .from('profiles')
        .update({ 
          role: 'super_admin',
          name: formData.name
        })
        .eq('id', userId)

      if (error) {
        console.error('❌ Erro ao atualizar role:', error)
        toast.error('Erro ao atualizar permissões: ' + error.message)
        return
      }

      console.log('✅ Super admin configurado com sucesso!')
      toast.success('Super admin configurado! Redirecionando...')
      
      // Aguardar um pouco e redirecionar automaticamente
      setTimeout(() => {
        router.push('/super-admin')
      }, 2000)
      
      setStep(3)
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLoginAndRedirect = async () => {
    setIsLoading(true)
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      })

      if (error) {
        toast.error('Erro no login: ' + error.message)
        return
      }

      if (data.user) {
        toast.success('Login realizado! Redirecionando...')
        setTimeout(() => {
          router.push('/super-admin')
        }, 1000)
      }
    } catch (error) {
      toast.error('Erro inesperado')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-gray-700 bg-gray-800">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-red-600 p-3 rounded-lg">
                <Shield className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-white">
              Setup Super Admin
            </CardTitle>
            <p className="text-gray-400">
              Configuração inicial do super administrador
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {step === 1 && (
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-300">Nome</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-300">Senha</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="bg-gray-700 border-gray-600 text-white"
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-red-600 hover:bg-red-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Criando usuário...
                    </>
                  ) : (
                    'Criar Usuário Super Admin'
                  )}
                </Button>
              </form>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Usuário Criado!
                  </h3>
                  <p className="text-gray-400 mb-4">
                    Agora vamos configurar as permissões de super admin
                  </p>
                </div>

                <Button 
                  onClick={handleUpgradeToSuperAdmin}
                  className="w-full bg-red-600 hover:bg-red-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Configurando permissões...
                    </>
                  ) : (
                    'Configurar Super Admin'
                  )}
                </Button>
              </div>
            )}

            {step === 3 && (
              <div className="text-center space-y-4">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                <h3 className="text-xl font-bold text-white">
                  Setup Concluído!
                </h3>
                <p className="text-gray-400">
                  Redirecionando para o painel...
                </p>
                <div className="bg-gray-700 p-4 rounded-lg mb-4">
                  <p className="text-sm text-gray-400 mb-2">Suas credenciais:</p>
                  <p className="text-white font-mono text-sm">
                    Email: {formData.email}
                  </p>
                  <p className="text-white font-mono text-sm">
                    Senha: {formData.password}
                  </p>
                </div>
                <Button 
                  onClick={handleLoginAndRedirect}
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Fazendo login...
                    </>
                  ) : (
                    'Fazer Login e Acessar Painel'
                  )}
                </Button>
              </div>
            )}

            <div className="text-center">
              <p className="text-xs text-gray-500">
                ⚠️ Esta página deve ser usada apenas uma vez para setup inicial
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}