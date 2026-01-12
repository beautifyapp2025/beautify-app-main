"use client"

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Shield, 
  User, 
  Mail, 
  Lock, 
  CheckCircle, 
  ArrowRight,
  Crown,
  Settings
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'

export default function AdminSetupPage() {
  const [email, setEmail] = useState('admin@beautify.app')
  const [password, setPassword] = useState('admin123456')
  const [fullName, setFullName] = useState('Administrador Sistema')
  const [loading, setLoading] = useState(false)
  const { signUp, user, profile } = useAuth()

  const createAdminAccount = async () => {
    setLoading(true)

    try {
      const { error } = await signUp(email, password, fullName, 'secretary')

      if (error) {
        toast.error('Erro ao criar conta: ' + error.message)
      } else {
        toast.success('Conta de administrador criada com sucesso!')
      }
    } catch (error) {
      toast.error('Erro inesperado ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  // Se já está logado como admin, mostrar dashboard
  if (user && profile?.role === 'secretary') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-green-100 rounded-full w-fit">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-green-900">Admin Logado!</CardTitle>
            <CardDescription>
              Você já está logado como administrador
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                <strong>Nome:</strong> {profile.name}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Email:</strong> {user.email}
              </p>
              <Badge variant="default" className="bg-pink-600">
                <Crown className="h-3 w-3 mr-1" />
                Administrador
              </Badge>
            </div>
            
            <Link href="/secretary/dashboard">
              <Button className="w-full bg-pink-600 hover:bg-pink-700">
                <Settings className="h-4 w-4 mr-2" />
                Ir para Painel Admin
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-pink-600 p-2 rounded-lg mr-3">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Setup Administrador
                </h1>
                <p className="text-xs text-gray-500">Criar conta de admin</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="outline">Voltar ao Início</Button>
              </Link>
              <Link href="/auth">
                <Button variant="outline">Login Normal</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 p-4 bg-pink-100 rounded-full w-fit">
            <Crown className="h-12 w-12 text-pink-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Criar Conta de Administrador
          </h2>
          <p className="text-lg text-gray-600">
            Use os dados pré-preenchidos ou personalize conforme necessário
          </p>
        </div>

        {/* Admin Setup Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="h-5 w-5 mr-2 text-pink-600" />
              Dados do Administrador
            </CardTitle>
            <CardDescription>
              Preencha os dados para criar sua conta de administrador
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="flex items-center">
                <User className="h-4 w-4 mr-2" />
                Nome Completo
              </Label>
              <Input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nome do administrador"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@beautify.app"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center">
                <Lock className="h-4 w-4 mr-2" />
                Senha
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <p className="text-xs text-gray-500">
                Mínimo 6 caracteres. Você pode alterar depois.
              </p>
            </div>

            <Button 
              onClick={createAdminAccount}
              disabled={loading || !email || !password || !fullName}
              className="w-full bg-pink-600 hover:bg-pink-700"
            >
              {loading ? (
                'Criando conta...'
              ) : (
                <>
                  <Crown className="h-4 w-4 mr-2" />
                  Criar Conta de Administrador
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dados Pré-configurados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center text-sm">
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                <span>Tenant "demo" criado</span>
              </div>
              <div className="flex items-center text-sm">
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                <span>Unidade "Centro" criada</span>
              </div>
              <div className="flex items-center text-sm">
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                <span>7 serviços de exemplo</span>
              </div>
              <div className="flex items-center text-sm">
                <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                <span>Políticas RLS configuradas</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Próximos Passos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center text-sm">
                <ArrowRight className="h-4 w-4 mr-2 text-pink-600" />
                <span>Criar conta de admin</span>
              </div>
              <div className="flex items-center text-sm">
                <ArrowRight className="h-4 w-4 mr-2 text-pink-600" />
                <span>Acessar painel administrativo</span>
              </div>
              <div className="flex items-center text-sm">
                <ArrowRight className="h-4 w-4 mr-2 text-pink-600" />
                <span>Criar contas de profissionais</span>
              </div>
              <div className="flex items-center text-sm">
                <ArrowRight className="h-4 w-4 mr-2 text-pink-600" />
                <span>Testar agendamentos</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Access */}
        <Card className="bg-gradient-to-r from-pink-50 to-purple-50 border-pink-200">
          <CardHeader>
            <CardTitle className="text-pink-900">Acesso Rápido</CardTitle>
            <CardDescription className="text-pink-700">
              Links úteis para testar o sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link href="/demo">
                <Button variant="outline" className="w-full">
                  Ver Demonstração
                </Button>
              </Link>
              <Link href="/auth">
                <Button variant="outline" className="w-full">
                  Login Normal
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}