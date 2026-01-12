"use client"

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { UnifiedAuth } from '@/components/auth/UnifiedAuth'
import { toast } from 'sonner'
import { format, parseISO, setHours, setMinutes, addMinutes } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Importar componentes modulares
import { HomeView } from '@/components/tenant/views/HomeView'
import { HistoryView } from '@/components/tenant/views/HistoryView'
import { ProfileView } from '@/components/tenant/views/ProfileView'
import { BottomNavigation } from '@/components/tenant/BottomNavigation'
import { TenantModal } from '@/components/tenant/TenantModal'

// Importar utilitários
import { formatAppointmentDate, formatAppointmentTime, generateCalendarDays, generateTimeSlots } from '@/lib/dateUtils'

// Tipos
interface Professional {
  id: string
  name: string
  role: string
  specialty?: string
  image?: string
}

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

interface Unit {
  id: string
  name: string
  address: string
  description: string
}

interface Appointment {
  id: string
  date: string
  duration: number
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  service: string
  price: number
  notes?: string
  professional_name?: string
  clinic_name?: string
  created_at: string
}

export default function TenantHomePage() {
  const params = useParams()
  const tenantSlug = params?.tenant as string || ''
  const { user, profile, loading: authLoading, signOut } = useAuth()
  
  const [tenant, setTenant] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [currentView, setCurrentView] = useState<'home' | 'history' | 'profile'>('home')
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState<'unit' | 'professional' | 'service' | 'datetime' | 'cancel' | 'auth'>('unit')
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [isBooking, setIsBooking] = useState(false)
  
  const [appointments, setAppointments] = useState<Appointment[]>([])
  
  const [booking, setBooking] = useState({
    unit: null as Unit | null,
    professional: null as Professional | null,
    service: null as Service | null,
    date: '',
    time: ''
  })

  const [timeSlots, setTimeSlots] = useState<any[]>([])
  const [calendarDays, setCalendarDays] = useState<any[]>([])

  useEffect(() => {
    if (tenantSlug) {
      loadTenant()
    }
  }, [tenantSlug])

  useEffect(() => {
    if (user && currentView === 'history') {
      fetchUserAppointments()
    }
  }, [user, currentView])

  useEffect(() => {
    if (tenant) {
      try {
        const workingHours = getWorkingHours()
        const days = generateCalendarDays(workingHours)
        setCalendarDays(days)
      } catch (error) {
        console.error('Erro ao gerar dias do calendário:', error)
      }
    }
  }, [tenant])

  useEffect(() => {
    if (booking.date && booking.service) {
      try {
        const workingHours = getWorkingHours()
        const selectedDate = parseISO(booking.date + 'T00:00:00')
        const slots = generateTimeSlots(selectedDate, workingHours, booking.service.duration)
        setTimeSlots(slots)
      } catch (error) {
        console.error('Erro ao gerar slots de horário:', error)
      }
    }
  }, [booking.date, booking.service])

  const loadTenant = async () => {
    try {
      console.log('🔍 Carregando tenant:', tenantSlug)
      
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('subdomain', tenantSlug)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar tenant:', error)
        setError('Erro ao carregar salão')
        return
      }

      if (!data) {
        console.error('❌ Tenant não encontrado')
        setError('Salão não encontrado')
        return
      }

      console.log('✅ Tenant carregado:', data)
      setTenant(data)
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      setError('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  const getWorkingHours = () => {
    return tenant?.settings?.working_hours || {
      monday: { enabled: true, start: '08:00', end: '18:00' },
      tuesday: { enabled: true, start: '08:00', end: '18:00' },
      wednesday: { enabled: true, start: '08:00', end: '18:00' },
      thursday: { enabled: true, start: '08:00', end: '18:00' },
      friday: { enabled: true, start: '08:00', end: '18:00' },
      saturday: { enabled: true, start: '08:00', end: '16:00' },
      sunday: { enabled: false, start: '08:00', end: '16:00' }
    }  
  }

  const fetchUserAppointments = async () => {
    if (!user) return

    setAppointmentsLoading(true)
    try {
      console.log('📋 ===== BUSCANDO AGENDAMENTOS =====')
      console.log('👤 User ID:', user.id)

      // Primeiro, buscar agendamentos básicos
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', user.id)
        .order('date', { ascending: false })

      if (appointmentsError) {
        console.error('❌ Erro ao buscar agendamentos:', appointmentsError)
        toast.error('Erro ao carregar agendamentos: ' + appointmentsError.message)
        return
      }

      console.log('📋 Agendamentos encontrados:', appointmentsData)

      if (!appointmentsData || appointmentsData.length === 0) {
        console.log('📋 Nenhum agendamento encontrado')
        setAppointments([])
        return
      }

      // Buscar informações dos profissionais separadamente
      const professionalIds = [...new Set(appointmentsData.map(apt => apt.professional_id))]
      console.log('👥 IDs dos profissionais:', professionalIds)

      let professionalsData = []
      if (professionalIds.length > 0) {
        const { data: profsData, error: profsError } = await supabase
          .from('profiles')
          .select('id, name')
          .in('id', professionalIds)

        if (profsError) {
          console.error('⚠️ Erro ao buscar profissionais:', profsError)
        } else {
          professionalsData = profsData || []
          console.log('👥 Profissionais encontrados:', professionalsData)
        }
      }

      // Buscar informações das clínicas separadamente
      const clinicIds = [...new Set(appointmentsData.map(apt => apt.clinic_id))]
      console.log('🏥 IDs das clínicas:', clinicIds)

      let clinicsData = []
      if (clinicIds.length > 0) {
        const { data: clinicsDataResult, error: clinicsError } = await supabase
          .from('tenants')
          .select('id, name')
          .in('id', clinicIds)

        if (clinicsError) {
          console.error('⚠️ Erro ao buscar clínicas:', clinicsError)
        } else {
          clinicsData = clinicsDataResult || []
          console.log('🏥 Clínicas encontradas:', clinicsData)
        }
      }

      // Combinar dados
      const formattedAppointments: Appointment[] = appointmentsData.map(apt => {
        const professional = professionalsData.find(prof => prof.id === apt.professional_id)
        const clinic = clinicsData.find(clinic => clinic.id === apt.clinic_id)

        return {
          id: apt.id,
          date: apt.date,
          duration: apt.duration || 60,
          status: apt.status as 'pending' | 'confirmed' | 'completed' | 'cancelled',
          service: apt.service || 'Serviço não informado',
          price: apt.price || 0,
          notes: apt.notes,
          professional_name: professional?.name || 'Profissional não informado',
          clinic_name: clinic?.name || tenant?.name || 'Clínica não informada',
          created_at: apt.created_at
        }
      })

      console.log('✅ Agendamentos formatados:', formattedAppointments)
      setAppointments(formattedAppointments)

    } catch (error) {
      console.error('❌ Erro inesperado ao buscar agendamentos:', error)
      toast.error('Erro inesperado ao carregar histórico')
    } finally {
      setAppointmentsLoading(false)
    }
  }

  const openModal = (type: 'unit' | 'professional' | 'service' | 'datetime' | 'cancel' | 'auth') => {
    setModalType(type)
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setSelectedAppointment(null)
    setShowAuthModal(false)
  }

  const handleUnitSelect = (unit: Unit) => {
    setBooking({...booking, unit})
    closeModal()
  }

  const handleProfessionalSelect = (professional: Professional) => {
    setBooking({...booking, professional})
    closeModal()
  }

  const handleServiceSelect = (service: Service) => {
    setBooking({...booking, service})
    closeModal()
  }

  const handleSelectDate = (date: string) => {
    setBooking({...booking, date, time: ''})
  }

  const handleDateTimeSelect = (date: string, time: string) => {
    setBooking({...booking, date, time})
    closeModal()
  }

  const handleCancelAppointment = async (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    openModal('cancel')
  }

  const confirmCancelAppointment = async () => {
    if (!selectedAppointment || !user) return

    try {
      console.log('🚫 Cancelando agendamento:', selectedAppointment.id)
      
      // Atualizar status no banco de dados
      const { error } = await supabase
        .from('appointments')
        .update({ 
          status: 'cancelled'
        })
        .eq('id', selectedAppointment.id)
        .eq('patient_id', user.id) // Segurança adicional

      if (error) {
        console.error('❌ Erro ao cancelar agendamento:', error)
        toast.error('Erro ao cancelar agendamento: ' + error.message)
        return
      }

      // Atualizar estado local
      setAppointments(prev => 
        prev.map(apt => 
          apt.id === selectedAppointment.id 
            ? { ...apt, status: 'cancelled' as const }
            : apt
        )
      )

      toast.success('Agendamento cancelado com sucesso! O horário foi liberado para outros clientes.')
      closeModal()

      console.log('📧 Notificando salão e profissional sobre cancelamento')
      
    } catch (error) {
      console.error('❌ Erro inesperado ao cancelar agendamento:', error)
      toast.error('Erro inesperado ao cancelar agendamento')
    }
  }

  const canProceedToBooking = () => {
    return booking.unit && booking.professional && booking.service && booking.date && booking.time
  }

  // Função de agendamento
  const handleBookingConfirm = async () => {
    // Já está processando um agendamento, evitar duplos cliques
    if (isBooking) {
      console.log('⚠️ Já existe um processo de agendamento em andamento')
      return
    }

    // Verificar se usuário está logado antes de agendar
    if (!user) {
      console.log('⚠️ Usuário não está logado, mostrando modal de autenticação')
      toast.error('Você precisa estar logado para fazer um agendamento')
      setShowAuthModal(true)
      return
    }

    if (!canProceedToBooking()) {
      console.log('⚠️ Dados incompletos:', booking)
      toast.error('Preencha todas as informações do agendamento')
      return
    }

    if (!tenant) {
      console.log('⚠️ Tenant não encontrado')
      toast.error('Erro: informações do salão não encontradas')
      return
    }

    setIsBooking(true) // Ativar loading

    try {
      console.log('📅 ===== CRIANDO AGENDAMENTO =====')
      console.log('👤 User ID:', user.id)
      console.log('🏢 Tenant ID:', tenant.id)
      console.log('👥 Professional selecionado:', booking.professional)
      console.log('💅 Service:', booking.service)
      console.log('📅 Date string:', booking.date)
      console.log('⏰ Time:', booking.time)
      
      // Criar data usando parseISO para garantir interpretação correta
      const [hours, minutes] = booking.time.split(':').map(Number)
      
      // Usar parseISO para interpretar a data corretamente e depois adicionar horário
      const baseDate = parseISO(booking.date + 'T00:00:00')
      const appointmentDate = setMinutes(setHours(baseDate, hours), minutes)
      
      // Criar string local sem conversão UTC
      const localDateString = format(appointmentDate, "yyyy-MM-dd'T'HH:mm:ss")

      console.log('📅 Data base parseada:', baseDate.toDateString())
      console.log('📅 Data final do agendamento:', appointmentDate.toDateString(), appointmentDate.toTimeString())
      console.log('📅 String local para salvar:', localDateString)

      // Determinar professional_id
      let professionalId: string

      if (!booking.professional) {
        console.error('❌ Nenhum profissional selecionado')
        toast.error('Selecione um profissional')
        return
      }

      if (booking.professional.id === 'any') {
        // Se for "sem preferência", buscar profissionais disponíveis
        console.log('🔄 Usuário escolheu "sem preferência"')
        
        const { data: availableProfessionals, error: profError } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'professional')
          .eq('is_active', true)
          .eq('clinic_id', tenant.id)
          .limit(1)

        if (profError || !availableProfessionals || availableProfessionals.length === 0) {
          console.log('⚠️ Nenhum profissional encontrado no banco, usando ID placeholder temporário')
          // Criar um placeholder temporário de profissional que será atribuído posteriormente
          professionalId = "temp_" + Date.now().toString()
          console.warn('⚠️ Usando ID temporário para profissional:', professionalId)
        } else {
          professionalId = availableProfessionals[0].id
          console.log('✅ Profissional encontrado:', professionalId)
        }
      } else {
        professionalId = booking.professional.id
        console.log('✅ Usando profissional selecionado:', professionalId)
      }

      // Validar IDs antes de inserir
      console.log('🔍 Validando IDs:')
      console.log('  - Patient ID:', user.id, typeof user.id)
      console.log('  - Professional ID:', professionalId, typeof professionalId)
      console.log('  - Clinic ID:', tenant.id, typeof tenant.id)

      if (!professionalId) {
        console.error('❌ Professional ID está undefined')
        toast.error('Erro: ID do profissional não encontrado')
        return
      }

      // Dados do agendamento
      const appointmentData = {
        patient_id: user.id,
        professional_id: professionalId,
        clinic_id: tenant.id,
        date: localDateString, // Usar string local
        duration: booking.service!.duration,
        service: booking.service!.name,
        price: booking.service!.price,
        status: 'pending',
        notes: booking.unit?.name ? `Unidade: ${booking.unit.name}` : null
      }

      console.log('📝 Dados do agendamento a serem inseridos:', appointmentData)
      console.log('🚀 Iniciando inserção no Supabase...')

      // Inserir no banco de dados
      const { data, error } = await supabase
        .from('appointments')
        .insert([appointmentData])
        .select()

      console.log('📊 Resultado da inserção:', { data, error })

      if (error) {
        console.error('❌ Erro ao criar agendamento:', error)
        console.error('❌ Código do erro:', error.code)
        console.error('❌ Mensagem:', error.message)
        console.error('❌ Detalhes:', error.details)
        console.error('❌ Hint:', error.hint)
        throw new Error('Erro ao criar agendamento: ' + error.message)
      }

      // Notificar profissional (criar notificação no banco)
      try {
        console.log('📲 Enviando notificação para o profissional...')
        
        const notificationData = {
          user_id: professionalId,
          title: 'Novo Agendamento',
          message: `Cliente ${profile?.name || user.email} agendou ${booking.service!.name} para ${format(appointmentDate, 'dd/MM/yyyy')} às ${booking.time}`,
          read: false,
          appointment_id: data && data[0] ? data[0].id : null
        }
        
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert([notificationData])

        if (notificationError) {
          console.warn('⚠️ Erro ao criar notificação:', notificationError)
          // Não interromper o fluxo por falha na notificação
        } else {
          console.log('✅ Notificação criada com sucesso')
        }
      } catch (notifyError) {
        console.warn('⚠️ Erro ao notificar profissional:', notifyError)
        // Não interromper o fluxo principal
      }

      console.log('✅ Agendamento criado com sucesso:', data)
      toast.success('Agendamento realizado com sucesso!')
      
      // Reset booking
      setBooking({
        unit: null,
        professional: null,
        service: null,
        date: '',
        time: ''
      })

      // Atualizar histórico se estiver na view de histórico
      if (currentView === 'history') {
        console.log('🔄 Atualizando histórico...')
        fetchUserAppointments()
      }

      setCurrentView('history') // Redirecionar para histórico após agendar com sucesso

    } catch (error) {
      console.error('❌ Erro inesperado ao criar agendamento:', error)
      toast.error('Erro ao criar agendamento: ' + (error as Error).message)
    } finally {
      setIsBooking(false) // Desativar loading
    }
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      toast.success('Logout realizado com sucesso!')
      setCurrentView('home')
      setAppointments([]) // Limpar agendamentos ao fazer logout
    } catch (error) {
      console.error('Erro no logout:', error)
      toast.error('Erro ao fazer logout')
    }
  }

  const handleProfileViewClick = () => {
    if (!user) {
      setShowAuthModal(true)
      return
    }
    setCurrentView('profile')
  }

  const handleHistoryViewClick = () => {
    if (!user) {
      toast.error('Você precisa estar logado para ver o histórico')
      setShowAuthModal(true)
      return
    }
    setCurrentView('history')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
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

  const canCancelAppointment = (appointment: Appointment) => {
    // Pode cancelar se não estiver cancelado e a data for futura
    if (appointment.status === 'cancelled' || appointment.status === 'completed') {
      return false
    }
    
    const appointmentDate = new Date(appointment.date)
    const now = new Date()
    return appointmentDate > now
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white">Carregando...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-red-400">{error}</div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white">Salão não encontrado</div>
      </div>
    )
  }

  // Get data from tenant settings
  const units = tenant.settings?.structure?.units || []
  const professionals = tenant.settings?.employees?.filter((emp: any) => emp.role === 'professional') || []
  const services = tenant.settings?.services || []

  // Get background image from tenant settings or use elegant gradient
  const backgroundImage = tenant.settings?.background_image
  const backgroundStyle = backgroundImage 
    ? {
        backgroundImage: `url("${backgroundImage}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }
    : {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)'
      }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Tentativa de renderizar os componentes com verificação de erros */}
      {currentView === 'home' && tenant && (
        <HomeView
          tenant={tenant}
          user={user}
          profile={profile}
          booking={booking}
          backgroundStyle={backgroundStyle}
          onOpenModal={openModal}
          onBookingConfirm={handleBookingConfirm}
          onShowAuthModal={() => setShowAuthModal(true)}
          isBooking={isBooking}
        />
      )}
      
      {currentView === 'history' && (
        <HistoryView
          appointments={appointments}
          isLoading={appointmentsLoading}
          onRefresh={fetchUserAppointments}
          onBackToHome={() => setCurrentView('home')}
          onCancelAppointment={handleCancelAppointment}
          formatAppointmentDate={formatAppointmentDate}
          formatAppointmentTime={formatAppointmentTime}
          getStatusColor={getStatusColor}
          getStatusText={getStatusText}
          canCancelAppointment={canCancelAppointment}
        />
      )}
      
      {currentView === 'profile' && (
        <ProfileView
          user={user}
          profile={profile}
          onSignOut={handleSignOut}
          onShowAuthModal={() => setShowAuthModal(true)}
        />
      )}
      
      {/* Modal for unit, professional, service, date selection and cancellation */}
      {showModal && (
        <TenantModal
          show={showModal}
          type={modalType}
          onClose={closeModal}
          units={units}
          professionals={professionals}
          services={services}
          booking={booking}
          selectedAppointment={selectedAppointment}
          calendarDays={calendarDays}
          timeSlots={timeSlots}
          onUnitSelect={handleUnitSelect}
          onProfessionalSelect={handleProfessionalSelect}
          onServiceSelect={handleServiceSelect}
          onSelectDate={handleSelectDate}
          onDateTimeSelect={handleDateTimeSelect}
          onCancelAppointment={confirmCancelAppointment}
          formatAppointmentDate={formatAppointmentDate}
          formatAppointmentTime={formatAppointmentTime}
        />
      )}
      
      {/* Auth Modal */}
      {showAuthModal && (
        <UnifiedAuth
          onSuccess={(user) => {
            console.log('✅ Login realizado:', user)
            setShowAuthModal(false)
            toast.success('Login realizado com sucesso!')
          }}
          onClose={() => setShowAuthModal(false)}
          salon={tenant}
        />
      )}
      
      {/* Bottom Navigation */}
      <BottomNavigation
        currentView={currentView}
        onHomeClick={() => setCurrentView('home')}
        onHistoryClick={handleHistoryViewClick}
        onProfileClick={handleProfileViewClick}
      />
    </div>
  )
}