"use client"

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Navbar } from '@/components/layout/Navbar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Calendar, Clock, MapPin, User, Plus, Sparkles, LogOut } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface AppointmentWithDetails {
  id: string
  appointment_date: string
  status: string
  notes: string | null
  service: {
    name: string
    price: number
    duration_minutes: number
  }
  professional: {
    full_name: string
  }
  unit: {
    name: string
    address: string
  }
}

export default function ClientDashboard() {
  const { profile, signOut, user } = useAuth()
  const router = useRouter()
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) {
      fetchAppointments()
    }
  }, [profile])

  const fetchAppointments = async () => {
    if (!profile) return

    setLoading(true)
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        id,
        appointment_date,
        status,
        notes,
        services:service_id (
          name,
          price,
          duration_minutes
        ),
        professional:professional_id (
          full_name
        ),
        units:unit_id (
          name,
          address
        )
      `)
      .eq('client_id', profile.id)
      .order('appointment_date', { ascending: false })

    if (error) {
      console.error('Erro ao buscar agendamentos:', error)
    } else {
      const formattedData = data?.map(appointment => ({
        id: appointment.id,
        appointment_date: appointment.appointment_date,
        status: appointment.status,
        notes: appointment.notes,
        service: appointment.services as any,
        professional: appointment.professional as any,
        unit: appointment.units as any
      })) || []
      
      setAppointments(formattedData)
    }
    setLoading(false)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800'
      case 'confirmed': return 'bg-green-100 text-green-800'
      case 'completed': return 'bg-gray-100 text-gray-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'scheduled': return 'Agendado'
      case 'confirmed': return 'Confirmado'
      case 'completed': return 'Concluído'
      case 'cancelled': return 'Cancelado'
      default: return status
    }
  }

  const upcomingAppointments = appointments.filter(apt => 
    new Date(apt.appointment_date) > new Date() && apt.status !== 'cancelled'
  )

  const pastAppointments = appointments.filter(apt => 
    new Date(apt.appointment_date) <= new Date() || apt.status === 'completed'
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Carregando agendamentos...</p>
          </div>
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
                <h1 className="text-xl font-bold text-gray-900">Beautify App</h1>
                <p className="text-xs text-gray-500">Cliente</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{profile?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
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
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Bem-vindo!</h2>
              <p className="text-gray-600 mt-1">Gerencie seus agendamentos de beleza</p>
            </div>
            
            <Link href="/client/book">
              <Button className="bg-pink-600 hover:bg-pink-700 text-lg px-6 py-3">
                <Plus className="h-5 w-5 mr-2" />
                Agendar Serviço
              </Button>
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Calendar className="h-8 w-8 text-pink-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Próximos</p>
                    <p className="text-2xl font-bold text-gray-900">{upcomingAppointments.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Clock className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Concluídos</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {appointments.filter(apt => apt.status === 'completed').length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Sparkles className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total</p>
                    <p className="text-2xl font-bold text-gray-900">{appointments.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Próximos Agendamentos */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Próximos Agendamentos
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum agendamento futuro</h3>
                  <p className="text-gray-500 mb-6">Que tal agendar um novo serviço?</p>
                  <Link href="/client/book">
                    <Button className="bg-pink-600 hover:bg-pink-700">
                      <Plus className="h-4 w-4 mr-2" />
                      Agendar Agora
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <div key={appointment.id} className="border rounded-lg p-6 bg-white hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-semibold text-xl text-gray-900">{appointment.service?.name}</h3>
                          <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-2 ${getStatusColor(appointment.status)}`}>
                            {getStatusText(appointment.status)}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-pink-600">R$ {appointment.service?.price?.toFixed(2)}</p>
                          <p className="text-sm text-gray-500">{appointment.service?.duration_minutes} minutos</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="h-5 w-5 mr-3 text-pink-600" />
                          <div>
                            <p className="font-medium">
                              {format(new Date(appointment.appointment_date), "dd 'de' MMMM", { locale: ptBR })}
                            </p>
                            <p className="text-sm">
                              {format(new Date(appointment.appointment_date), "HH:mm", { locale: ptBR })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <User className="h-5 w-5 mr-3 text-pink-600" />
                          <div>
                            <p className="font-medium">{appointment.professional?.full_name}</p>
                            <p className="text-sm">Profissional</p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-5 w-5 mr-3 text-pink-600" />
                          <div>
                            <p className="font-medium">{appointment.unit?.name}</p>
                            <p className="text-sm">{appointment.unit?.address}</p>
                          </div>
                        </div>
                      </div>
                      
                      {appointment.notes && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <strong>Observações:</strong> {appointment.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Histórico */}
          {pastAppointments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Histórico de Agendamentos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pastAppointments.slice(0, 5).map((appointment) => (
                    <div key={appointment.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-medium text-gray-900">{appointment.service?.name}</h3>
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${getStatusColor(appointment.status)}`}>
                            {getStatusText(appointment.status)}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">R$ {appointment.service?.price?.toFixed(2)}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(new Date(appointment.appointment_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </div>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-2" />
                          {appointment.professional?.full_name}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2" />
                          {appointment.unit?.name}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {pastAppointments.length > 5 && (
                    <div className="text-center pt-4">
                      <Button variant="outline">
                        Ver todos os {pastAppointments.length} agendamentos
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}