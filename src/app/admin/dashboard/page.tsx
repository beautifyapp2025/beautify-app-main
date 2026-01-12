"use client"

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  Calendar, 
  Building2, 
  Settings, 
  BarChart3,
  Clock,
  DollarSign,
  TrendingUp,
  UserCheck,
  CalendarCheck,
  AlertCircle,
  Plus
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

// Componente que usa useSearchParams envolvido em Suspense
function DashboardContent() {
  const searchParams = useSearchParams()
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalClients: 0,
    totalProfessionals: 0,
    monthlyRevenue: 0,
    pendingAppointments: 0
  })
  const [recentAppointments, setRecentAppointments] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => {
    if (!loading && (!user || profile?.role !== 'admin')) {
      router.push('/auth')
      return
    }

    if (user && profile?.role === 'admin') {
      loadDashboardData()
    }
  }, [user, profile, loading, router])

  const loadDashboardData = async () => {
    try {
      setLoadingStats(true)
      console.log('📊 Carregando dados do dashboard admin...')

      // Buscar estatísticas básicas
      const { data: appointments, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('clinic_id', profile?.clinic_id)

      if (appointmentsError) {
        console.error('❌ Erro ao carregar agendamentos:', appointmentsError)
        toast.error('Erro ao carregar dados do dashboard')
        return
      }

      // Buscar clientes únicos
      const { data: clients, error: clientsError } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'client')
        .eq('clinic_id', profile?.clinic_id)

      // Buscar profissionais
      const { data: professionals, error: professionalsError } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'professional')
        .eq('clinic_id', profile?.clinic_id)

      // Calcular estatísticas
      const today = new Date().toISOString().split('T')[0]
      const thisMonth = new Date().toISOString().slice(0, 7)

      const todayAppointments = appointments?.filter(apt => 
        apt.date?.startsWith(today)
      ).length || 0

      const monthlyRevenue = appointments?.filter(apt => 
        apt.date?.startsWith(thisMonth) && apt.status === 'completed'
      ).reduce((sum, apt) => sum + (apt.price || 0), 0) || 0

      const pendingAppointments = appointments?.filter(apt => 
        apt.status === 'pending'
      ).length || 0

      setStats({
        totalAppointments: appointments?.length || 0,
        todayAppointments,
        totalClients: clients?.length || 0,
        totalProfessionals: professionals?.length || 0,
        monthlyRevenue,
        pendingAppointments
      })

      // Agendamentos recentes (últimos 10)
      const recent = appointments?.slice(0, 10) || []
      setRecentAppointments(recent)

      console.log('✅ Dados do dashboard carregados:', {
        appointments: appointments?.length,
        clients: clients?.length,
        professionals: professionals?.length
      })

    } catch (error) {
      console.error('❌ Erro inesperado ao carregar dashboard:', error)
      toast.error('Erro inesperado ao carregar dados')
    } finally {
      setLoadingStats(false)
    }
  }

  if (loading || loadingStats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user || profile?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Acesso Negado</h1>
          <p className="text-gray-600 mb-4">Você precisa ser um administrador para acessar esta página</p>
          <Button onClick={() => router.push('/auth')}>
            Fazer Login
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard Admin</h1>
              <p className="text-gray-600">Visão geral do seu salão</p>
            </div>
            
            <div className="flex space-x-4">
              <Button
                variant="outline"
                onClick={() => router.push('/admin/appointments')}
                className="flex items-center"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Agendamentos
              </Button>
              
              <Button
                onClick={() => router.push('/admin/settings')}
                className="flex items-center"
              >
                <Settings className="h-4 w-4 mr-2" />
                Configurações
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Agendamentos Hoje
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.todayAppointments}</div>
              <p className="text-xs text-muted-foreground">
                {stats.pendingAppointments} pendentes
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total de Clientes
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClients}</div>
              <p className="text-xs text-muted-foreground">
                Clientes cadastrados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Profissionais
              </CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProfessionals}</div>
              <p className="text-xs text-muted-foreground">
                Equipe ativa
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Receita Mensal
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {stats.monthlyRevenue.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                Este mês
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Appointments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CalendarCheck className="h-5 w-5 mr-2" />
                Agendamentos Recentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentAppointments.length > 0 ? (
                <div className="space-y-4">
                  {recentAppointments.slice(0, 5).map((appointment: any) => (
                    <div key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{appointment.service || 'Serviço não informado'}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(appointment.date).toLocaleDateString('pt-BR')} às {' '}
                          {new Date(appointment.date).toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </p>
                      </div>
                      <Badge variant={
                        appointment.status === 'confirmed' ? 'default' :
                        appointment.status === 'pending' ? 'secondary' :
                        appointment.status === 'completed' ? 'outline' : 'destructive'
                      }>
                        {appointment.status === 'confirmed' && 'Confirmado'}
                        {appointment.status === 'pending' && 'Pendente'}
                        {appointment.status === 'completed' && 'Concluído'}
                        {appointment.status === 'cancelled' && 'Cancelado'}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhum agendamento encontrado</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="h-5 w-5 mr-2" />
                Ações Rápidas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push('/admin/appointments/new')}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Agendamento
                </Button>
                
                <Button 
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push('/admin/clients')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Gerenciar Clientes
                </Button>
                
                <Button 
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push('/admin/professionals')}
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  Gerenciar Profissionais
                </Button>
                
                <Button 
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push('/admin/reports')}
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Relatórios
                </Button>
                
                <Button 
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push('/super-admin')}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Super Admin
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

// Componente principal com Suspense boundary
export default function AdminDashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  )
}