"use client"

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/components/layout/TenantProvider'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  Clock, 
  DollarSign, 
  User, 
  CheckCircle,
  XCircle,
  AlertCircle,
  LogOut,
  Sparkles,
  MapPin,
  Phone
} from 'lucide-react'
import { format, startOfDay, endOfDay, addDays, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useRouter } from 'next/navigation'

interface ProfessionalStats {
  todayAppointments: number
  weekAppointments: number
  monthlyRevenue: number
  completedAppointments: number
}

interface TodayAppointment {
  id: string
  date: string
  status: string
  notes: string | null
  patient: {
    name: string
    phone: string | null
    email: string | null
  }
  service: string | null
  price: number | null
  duration: number
  clinic: {
    name: string
    address: any
  }
}

export default function ProfessionalDashboard() {
  const { profile, signOut } = useAuth()
  const { tenant } = useTenant()
  const router = useRouter()
  const [stats, setStats] = useState<ProfessionalStats>({
    todayAppointments: 0,
    weekAppointments: 0,
    monthlyRevenue: 0,
    completedAppointments: 0
  })
  const [todayAppointments, setTodayAppointments] = useState<TodayAppointment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile && tenant) {
      loadDashboardData()
    }
  }, [profile, tenant])

  const loadDashboardData = async () => {
    if (!profile) return

    setLoading(true)
    try {
      await Promise.all([
        loadStats(),
        loadTodayAppointments()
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
    const startOfWeek = addDays(startOfToday, -7)
    const startMonth = startOfMonth(today)
    const endMonth = endOfMonth(today)

    // Agendamentos de hoje
    const { count: todayAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', profile.id)
      .gte('date', startOfToday.toISOString())
      .lte('date', endOfToday.toISOString())

    // Agendamentos da semana
    const { count: weekAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', profile.id)
      .gte('date', startOfWeek.toISOString())
      .lte('date', endOfToday.toISOString())

    // Receita do mês
    const { data: monthlyData } = await supabase
      .from('appointments')
      .select('price')
      .eq('professional_id', profile.id)
      .eq('status', 'completed')
      .gte('date', startMonth.toISOString())
      .lte('date', endMonth.toISOString())

    const monthlyRevenue = monthlyData?.reduce((total, apt) => {
      return total + (apt.price || 0)
    }, 0) || 0

    // Agendamentos concluídos
    const { count: completedAppointments } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', profile.id)
      .eq('status', 'completed')

    setStats({
      todayAppointments: todayAppointments || 0,
      weekAppointments: weekAppointments || 0,
      monthlyRevenue,
      completedAppointments: completedAppointments || 0
    })
  }

  const loadTodayAppointments = async () => {
    if (!profile) return

    const today = new Date()
    const startOfToday = startOfDay(today)
    const endOfToday = endOfDay(today)

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        date,
        status,
        notes,
        service,
        price,
        duration,
        patient:patient_id(name, phone, email),
        clinic:clinic_id(name, address)
      `)
      .eq('professional_id', profile.id)
      .gte('date', startOfToday.toISOString())
      .lte('date', endOfToday.toISOString())
      .order('date', { ascending: true })

    if (!error && data) {
      setTodayAppointments(data as any)
    }
  }

  const updateAppointmentStatus = async (appointmentId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', appointmentId)

      if (error) {
        console.error('Erro ao atualizar status:', error)
      } else {
        // Recarregar dados
        await loadDashboardData()
      }
    } catch (error) {
      console.error('Erro ao atualizar status:', error)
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
          <p className="mt-2 text-gray-600">Carregando agenda...</p>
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
                <p className="text-xs text-gray-500">Painel do Profissional</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{profile?.name}</p>
                <p className="text-xs text-gray-500">Profissional</p>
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
            <h2 className="text-3xl font-bold text-gray-900">Minha Agenda</h2>
            <p className="text-gray-600 mt-1">
              {format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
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
                  <Clock className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Esta Semana</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.weekAppointments}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-purple-600" />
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
                  <CheckCircle className="h-8 w-8 text-pink-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Concluídos</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.completedAppointments}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Today's Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Agendamentos de Hoje
              </CardTitle>
            </CardHeader>
            <CardContent>
              {todayAppointments.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum agendamento hoje</h3>
                  <p className="text-gray-500">Aproveite para descansar ou estudar novas técnicas!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {todayAppointments.map((appointment) => (
                    <div key={appointment.id} className="border rounded-lg p-6 bg-white hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <h3 className="font-semibold text-xl text-gray-900 mr-3">
                              {appointment.service || 'Consulta'}
                            </h3>
                            <Badge className={getStatusColor(appointment.status)}>
                              {getStatusText(appointment.status)}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-600">
                            <div className="flex items-center">
                              <User className="h-5 w-5 mr-3 text-pink-600" />
                              <div>
                                <p className="font-medium">{(appointment.patient as any)?.name}</p>
                                <p className="text-sm">{(appointment.patient as any)?.email}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center">
                              <Clock className="h-5 w-5 mr-3 text-pink-600" />
                              <div>
                                <p className="font-medium">
                                  {format(new Date(appointment.date), "HH:mm", { locale: ptBR })}
                                </p>
                                <p className="text-sm">{appointment.duration} minutos</p>
                              </div>
                            </div>
                            
                            {(appointment.patient as any)?.phone && (
                              <div className="flex items-center">
                                <Phone className="h-5 w-5 mr-3 text-pink-600" />
                                <p className="font-medium">{(appointment.patient as any).phone}</p>
                              </div>
                            )}
                            
                            <div className="flex items-center">
                              <MapPin className="h-5 w-5 mr-3 text-pink-600" />
                              <div>
                                <p className="font-medium">{(appointment.clinic as any)?.name}</p>
                                <p className="text-sm">{(appointment.clinic as any)?.address}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right ml-6">
                          <p className="text-2xl font-bold text-pink-600 mb-2">
                            R$ {(appointment.price || 0).toFixed(2)}
                          </p>
                          
                          {appointment.status === 'pending' && (
                            <div className="space-y-2">
                              <Button
                                size="sm"
                                onClick={() => updateAppointmentStatus(appointment.id, 'confirmed')}
                                className="w-full bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Confirmar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateAppointmentStatus(appointment.id, 'cancelled')}
                                className="w-full text-red-600 border-red-600 hover:bg-red-50"
                              >
                                <XCircle className="h-4 w-4 mr-2" />
                                Cancelar
                              </Button>
                            </div>
                          )}
                          
                          {appointment.status === 'confirmed' && (
                            <Button
                              size="sm"
                              onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                              className="w-full bg-blue-600 hover:bg-blue-700"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Concluir
                            </Button>
                          )}
                          
                          {appointment.status === 'completed' && (
                            <div className="flex items-center text-green-600">
                              <CheckCircle className="h-4 w-4 mr-2" />
                              <span className="text-sm font-medium">Concluído</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {appointment.notes && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-start">
                            <AlertCircle className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                            <div>
                              <p className="text-sm font-medium text-gray-900 mb-1">Observações:</p>
                              <p className="text-sm text-gray-700">{appointment.notes}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}