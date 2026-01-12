"use client"

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/components/layout/TenantProvider'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Clock, 
  Settings,
  Plus,
  Eye,
  Edit,
  Trash2,
  LogOut,
  Sparkles,
  BarChart3,
  UserPlus,
  Building
} from 'lucide-react'
import { format, startOfMonth, endOfMonth, startOfDay, endOfDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface DashboardStats {
  totalAppointments: number
  todayAppointments: number
  monthlyRevenue: number
  totalPatients: number
  totalProfessionals: number
  newPatientsToday: number
}

interface RecentAppointment {
  id: string
  date: string
  status: string
  patient: { name: string }
  professional: { name: string }
  service: string | null
  price: number | null
  clinic: { name: string }
}

interface NewPatient {
  id: string
  name: string
  email: string | null
  created_at: string
}

export default function SecretaryDashboard() {
  const { profile, signOut } = useAuth()
  const { tenant } = useTenant()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    todayAppointments: 0,
    monthlyRevenue: 0,
    totalPatients: 0,
    totalProfessionals: 0,
    newPatientsToday: 0
  })
  const [recentAppointments, setRecentAppointments] = useState<RecentAppointment[]>([])
  const [newPatients, setNewPatients] = useState<NewPatient[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile && tenant) {
      loadDashboardData()
    }
  }, [profile, tenant])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        loadStats(),
        loadRecentAppointments(),
        loadNewPatients()
      ])
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    if (!profile) return

    const today = new Date()
    const startOfToday = startOfDay(today)
    const endOfToday = endOfDay(today)
    const startMonth = startOfMonth(today)
    const endMonth = endOfMonth(today)

    // Total de agendamentos
    const { count: totalAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('clinic_id', profile.clinic_id)

    // Agendamentos de hoje
    const { count: todayAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('clinic_id', profile.clinic_id)
      .gte('date', startOfToday.toISOString())
      .lte('date', endOfToday.toISOString())

    // Receita do mês
    const { data: monthlyData } = await supabase
      .from('appointments')
      .select('price')
      .eq('clinic_id', profile.clinic_id)
      .eq('status', 'completed')
      .gte('date', startMonth.toISOString())
      .lte('date', endMonth.toISOString())

    const monthlyRevenue = monthlyData?.reduce((total, apt) => {
      return total + (apt.price || 0)
    }, 0) || 0

    // Total de pacientes
    const { count: totalPatients } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true })
      .eq('clinic_id', profile.clinic_id)

    // Total de profissionais
    const { count: totalProfessionals } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'professional')
      .eq('clinic_id', profile.clinic_id)

    // Novos pacientes hoje
    const { count: newPatientsToday } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true })
      .eq('clinic_id', profile.clinic_id)
      .gte('created_at', startOfToday.toISOString())
      .lte('created_at', endOfToday.toISOString())

    setStats({
      totalAppointments: totalAppointments || 0,
      todayAppointments: todayAppointments || 0,
      monthlyRevenue,
      totalPatients: totalPatients || 0,
      totalProfessionals: totalProfessionals || 0,
      newPatientsToday: newPatientsToday || 0
    })
  }

  const loadRecentAppointments = async () => {
    if (!profile) return

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        date,
        status,
        service,
        price,
        patient:patient_id(name),
        professional:professional_id(name),
        clinic:clinic_id(name)
      `)
      .eq('clinic_id', profile.clinic_id)
      .order('created_at', { ascending: false })
      .limit(5)

    if (!error && data) {
      setRecentAppointments(data as any)
    }
  }

  const loadNewPatients = async () => {
    if (!profile) return

    const today = new Date()
    const startOfToday = startOfDay(today)

    const { data, error } = await supabase
      .from('patients')
      .select('id, name, email, created_at')
      .eq('clinic_id', profile.clinic_id)
      .gte('created_at', startOfToday.toISOString())
      .order('created_at', { ascending: false })
      .limit(5)

    if (!error && data) {
      setNewPatients(data)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-blue-100 text-blue-800'
      case 'confirmed': return 'bg-green-100 text-green-800'
      case 'completed': return 'bg-gray-100 text-gray-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pendente'
      case 'confirmed': return 'Confirmado'
      case 'completed': return 'Concluído'
      case 'cancelled': return 'Cancelado'
      default: return status
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-pink-600 p-2 rounded-lg mr-3">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{tenant?.name || 'Beautify App'}</h1>
                <p className="text-xs text-gray-500">Painel Administrativo</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <NotificationBell />
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{profile?.name}</p>
                <p className="text-xs text-gray-500">Secretária</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="flex items-center"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Welcome Section */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Dashboard Administrativo</h2>
            <p className="text-gray-600 mt-1">Gerencie agendamentos, pacientes e relatórios</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Calendar className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Hoje</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.todayAppointments}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Receita Mensal</p>
                    <p className="text-2xl font-bold text-gray-900">
                      R$ {stats.monthlyRevenue.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Pacientes</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalPatients}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <UserPlus className="h-8 w-8 text-pink-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Novos Hoje</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.newPatientsToday}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Agendamentos Recentes */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Agendamentos Recentes</CardTitle>
                <Link href="/secretary/appointments">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Ver Todos
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentAppointments.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">Nenhum agendamento recente</p>
                  ) : (
                    recentAppointments.map((appointment) => (
                      <div key={appointment.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="font-medium">{appointment.service || 'Consulta'}</h3>
                            <p className="text-sm text-gray-600">
                              {(appointment.patient as any)?.name}
                            </p>
                          </div>
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                            {getStatusText(appointment.status)}
                          </span>
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(new Date(appointment.date), "dd/MM 'às' HH:mm", { locale: ptBR })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Novos Pacientes */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Novos Pacientes Hoje</CardTitle>
                <Link href="/secretary/patients">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Ver Todos
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {newPatients.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">Nenhum paciente novo hoje</p>
                  ) : (
                    newPatients.map((patient) => (
                      <div key={patient.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-pink-600 rounded-full flex items-center justify-center text-white font-semibold mr-3">
                              {patient.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h3 className="font-medium">{patient.name}</h3>
                              <p className="text-sm text-gray-600">{patient.email}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500">
                              {format(new Date(patient.created_at), "HH:mm", { locale: ptBR })}
                            </p>
                            <Link href="/secretary/appointments/new">
                              <Button size="sm" className="mt-1 bg-pink-600 hover:bg-pink-700">
                                Agendar
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Link href="/secretary/appointments/new">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Plus className="h-12 w-12 text-pink-600 mx-auto mb-4" />
                  <h3 className="font-medium mb-2">Novo Agendamento</h3>
                  <p className="text-sm text-gray-600">Criar agendamento para paciente</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/secretary/patients">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Users className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                  <h3 className="font-medium mb-2">Gerenciar Pacientes</h3>
                  <p className="text-sm text-gray-600">Ver e editar pacientes</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/secretary/services">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <Settings className="h-12 w-12 text-green-600 mx-auto mb-4" />
                  <h3 className="font-medium mb-2">Gerenciar Serviços</h3>
                  <p className="text-sm text-gray-600">Adicionar e editar serviços</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/secretary/reports">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center">
                  <BarChart3 className="h-12 w-12 text-purple-600 mx-auto mb-4" />
                  <h3 className="font-medium mb-2">Relatórios</h3>
                  <p className="text-sm text-gray-600">Ver relatórios e estatísticas</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}