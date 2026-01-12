"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTenant } from '@/components/layout/TenantProvider'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, Calendar, Users, Sparkles, LogIn, UserPlus } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const { tenant, loading: tenantLoading, error: tenantError } = useTenant()
  const { user, profile, loading: authLoading } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Aguardar hidratação
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  // Aguardar carregamento do tenant
  if (tenantLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando salão...</p>
        </div>
      </div>
    )
  }

  // Erro ao carregar tenant
  if (tenantError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Salão não encontrado</h1>
          <p className="text-gray-600 mb-4">{tenantError}</p>
          <div className="space-y-2">
            <Button onClick={() => router.push('/select-tenant')} className="w-full">
              Escolher outro salão
            </Button>
            <Button variant="outline" onClick={() => router.push('/admin-login')} className="w-full">
              Acessar Super Admin
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Tenant não encontrado
  if (!tenant) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Salão não encontrado</h1>
          <p className="text-gray-600 mb-4">Não foi possível carregar os dados do salão</p>
          <Button onClick={() => router.push('/select-tenant')}>
            Escolher salão
          </Button>
        </div>
      </div>
    )
  }

  // Aguardar carregamento da autenticação
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Verificando autenticação...</p>
        </div>
      </div>
    )
  }

  // Usuário autenticado - redirecionar para dashboard apropriado
  if (user && profile) {
    if (profile.role === 'admin') {
      router.push('/admin/dashboard')
      return null
    } else if (profile.role === 'professional') {
      router.push('/professional/dashboard')
      return null
    } else if (profile.role === 'secretary') {
      router.push('/secretary/dashboard')
      return null
    } else {
      router.push('/client/dashboard')
      return null
    }
  }

  // Usuário não autenticado - mostrar página de apresentação
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div 
                className="p-2 rounded-lg mr-3"
                style={{ backgroundColor: tenant.primary_color }}
              >
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{tenant.name}</h1>
                <p className="text-xs text-gray-500">Sistema de Agendamento</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => router.push('/auth')}
                className="border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:text-gray-900"
              >
                <LogIn className="h-4 w-4 mr-2" />
                Entrar
              </Button>
              <Button
                onClick={() => router.push('/auth?mode=signup')}
                className="bg-gray-800 text-white hover:bg-gray-900 border-gray-800"
                style={{ backgroundColor: tenant.primary_color }}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Cadastrar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Bem-vindo ao {tenant.name}
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Agende seus serviços de beleza de forma rápida e fácil
          </p>
          
          <div className="flex justify-center space-x-4">
            <Button
              size="lg"
              onClick={() => router.push('/auth?mode=signup')}
              className="bg-gray-800 text-white hover:bg-gray-900"
              style={{ backgroundColor: tenant.primary_color }}
            >
              <UserPlus className="h-5 w-5 mr-2" />
              Criar Conta
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => router.push('/auth')}
              className="border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:text-gray-900"
            >
              <LogIn className="h-5 w-5 mr-2" />
              Já tenho conta
            </Button>
          </div>
        </div>

        {/* Informações do Salão */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" style={{ color: tenant.primary_color }} />
                Profissionais
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold" style={{ color: tenant.primary_color }}>
                {tenant.settings?.employees?.filter((emp: any) => emp.role === 'professional').length || 0}
              </p>
              <p className="text-gray-600">Especialistas disponíveis</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" style={{ color: tenant.primary_color }} />
                Serviços
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold" style={{ color: tenant.primary_color }}>
                {tenant.settings?.services?.length || 0}
              </p>
              <p className="text-gray-600">Opções disponíveis</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Building2 className="h-5 w-5 mr-2" style={{ color: tenant.primary_color }} />
                Localização
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                {tenant.address || 'Endereço não informado'}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {tenant.contact_phone || 'Telefone não informado'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Serviços */}
        {tenant.settings?.services && tenant.settings.services.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Nossos Serviços
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tenant.settings.services.slice(0, 6).map((service: any, index: number) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="text-lg">{service.name}</CardTitle>
                    <CardDescription>{service.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold" style={{ color: tenant.primary_color }}>
                        R$ {service.price?.toFixed(2)}
                      </span>
                      <span className="text-gray-600">
                        {service.duration} min
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* CTA Final */}
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">
                Pronto para agendar?
              </h3>
              <p className="text-gray-600 mb-6">
                Crie sua conta e comece a agendar seus serviços de beleza hoje mesmo!
              </p>
              <Button
                size="lg"
                onClick={() => router.push('/auth?mode=signup')}
                className="bg-gray-800 text-white hover:bg-gray-900"
                style={{ backgroundColor: tenant.primary_color }}
              >
                <UserPlus className="h-5 w-5 mr-2" />
                Criar Conta Grátis
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}