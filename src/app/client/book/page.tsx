"use client"

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/components/layout/TenantProvider'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Calendar, Clock, MapPin, User, Scissors, Bell, ArrowLeft, ArrowRight, Sparkles, LogOut, RefreshCw } from 'lucide-react'
import { format, addDays, startOfDay, addMinutes, isBefore, isAfter, setHours, setMinutes, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

interface Professional {
  id: string
  name: string
  role: string
  specialty?: string
  email?: string
}

interface TimeSlot {
  time: string
  available: boolean
  reason?: string
}

export default function BookAppointment() {
  const { profile, signOut } = useAuth()
  const { tenant } = useTenant()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  
  // Dados para seleção
  const [services, setServices] = useState<Service[]>([])
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])
  
  // Formulário
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedProfessional, setProfessional] = useState<Professional | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [reminderMinutes, setReminderMinutes] = useState<number>(60)
  const [notes, setNotes] = useState<string>('')

  useEffect(() => {
    if (tenant) {
      loadServices()
      loadProfessionals()
    }
  }, [tenant])

  useEffect(() => {
    if (selectedProfessional && selectedDate && selectedService) {
      generateTimeSlots()
    }
  }, [selectedProfessional, selectedDate, selectedService])

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth')
  }

  const loadServices = () => {
    if (!tenant?.settings?.services) {
      console.log('❌ Nenhum serviço encontrado no tenant')
      setServices([])
      return
    }
    
    console.log('📋 Carregando serviços do tenant:', tenant.settings.services)
    setServices(tenant.settings.services)
  }

  const loadProfessionals = async () => {
    try {
      console.log('🔍 ===== INICIANDO BUSCA DE PROFISSIONAIS =====')
      console.log('🏢 Tenant atual:', tenant?.name)
      console.log('🆔 Tenant ID:', tenant?.id)
      console.log('⚙️ Tenant settings completo:', tenant?.settings)
      
      if (!tenant) {
        console.log('❌ Tenant não encontrado')
        setProfessionals([])
        return
      }

      // MÉTODO 1: BUSCAR NO TENANT.SETTINGS.EMPLOYEES
      console.log('🔍 MÉTODO 1: Verificando tenant.settings.employees...')
      if (tenant.settings?.employees) {
        console.log('👥 Employees encontrados:', tenant.settings.employees)
        
        const professionalsFromSettings = tenant.settings.employees.filter((emp: any) => {
          console.log(`👤 Verificando employee: ${emp.name} - Role: ${emp.role}`)
          return emp.role === 'professional'
        })
        
        console.log('✅ Profissionais filtrados do settings:', professionalsFromSettings)
        
        if (professionalsFromSettings.length > 0) {
          console.log('🎉 SUCESSO! Profissionais encontrados no tenant.settings')
          setProfessionals(professionalsFromSettings)
          return
        } else {
          console.log('⚠️ Nenhum profissional com role "professional" encontrado no settings')
        }
      } else {
        console.log('⚠️ tenant.settings.employees não existe ou está vazio')
      }

      // MÉTODO 2: BUSCAR NA TABELA PROFILES USANDO TENANT.ID
      console.log('🔍 MÉTODO 2: Buscando na tabela profiles com tenant.id...')
      const { data: profilesByTenantId, error: profilesByTenantIdError } = await supabase
        .from('profiles')
        .select('*')
        .eq('clinic_id', tenant.id)
        .eq('role', 'professional')
        .eq('is_active', true)

      if (profilesByTenantIdError) {
        console.error('❌ Erro ao buscar por tenant.id:', profilesByTenantIdError)
      } else {
        console.log('✅ Profissionais encontrados por tenant.id:', profilesByTenantId)
        if (profilesByTenantId && profilesByTenantId.length > 0) {
          setProfessionals(profilesByTenantId)
          return
        }
      }

      // MÉTODO 3: BUSCAR TODOS OS PROFISSIONAIS E FILTRAR
      console.log('🔍 MÉTODO 3: Buscando TODOS os profissionais para debug...')
      const { data: allProfessionals, error: allProfessionalsError } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'professional')

      if (allProfessionalsError) {
        console.error('❌ Erro ao buscar todos os profissionais:', allProfessionalsError)
      } else {
        console.log('🔍 TODOS os profissionais no sistema:', allProfessionals)
        
        // Verificar se algum tem clinic_id que bate com tenant
        const matchingProfessionals = allProfessionals?.filter(prof => 
          prof.clinic_id === tenant.id || prof.clinic_id === tenant.name
        )
        console.log('🔍 Profissionais que batem com tenant:', matchingProfessionals)
        
        if (matchingProfessionals && matchingProfessionals.length > 0) {
          setProfessionals(matchingProfessionals)
          return
        }
      }

      // MÉTODO 4: BUSCAR TODAS AS CLÍNICAS PARA DEBUG
      console.log('🔍 MÉTODO 4: Verificando todas as clínicas...')
      const { data: allClinics, error: allClinicsError } = await supabase
        .from('clinics')
        .select('*')

      if (!allClinicsError && allClinics) {
        console.log('🏥 TODAS as clínicas no sistema:', allClinics)
        
        // Tentar encontrar clínica por nome
        const clinicByName = allClinics.find(clinic => clinic.name === tenant.name)
        if (clinicByName) {
          console.log('✅ Clínica encontrada por nome:', clinicByName)
          
          const { data: profsByClinic, error: profsByClinicError } = await supabase
            .from('profiles')
            .select('*')
            .eq('clinic_id', clinicByName.id)
            .eq('role', 'professional')
            .eq('is_active', true)

          if (!profsByClinicError && profsByClinic && profsByClinic.length > 0) {
            console.log('✅ Profissionais encontrados por clínica:', profsByClinic)
            setProfessionals(profsByClinic)
            return
          }
        }
      }

      // SE CHEGOU ATÉ AQUI, NÃO ENCONTROU NADA
      console.log('❌ ===== NENHUM PROFISSIONAL ENCONTRADO =====')
      console.log('📊 RESUMO DO DEBUG:')
      console.log('- Tenant ID:', tenant.id)
      console.log('- Tenant name:', tenant.name)
      console.log('- Tenant settings:', tenant.settings)
      console.log('- Employees no settings:', tenant.settings?.employees)
      console.log('- Profissionais no settings:', tenant.settings?.employees?.filter((emp: any) => emp.role === 'professional'))
      
      setProfessionals([])

    } catch (error) {
      console.error('❌ Erro inesperado ao carregar profissionais:', error)
      setProfessionals([])
    }
  }

  const generateTimeSlots = async () => {
    if (!selectedProfessional || !selectedDate || !selectedService) return

    setLoading(true)
    try {
      // Buscar agendamentos existentes do profissional na data selecionada
      const startOfSelectedDay = startOfDay(selectedDate)
      const endOfSelectedDay = addDays(startOfSelectedDay, 1)

      const { data: existingAppointments, error } = await supabase
        .from('appointments')
        .select('date, duration')
        .eq('professional_id', selectedProfessional.id)
        .gte('date', startOfSelectedDay.toISOString())
        .lt('date', endOfSelectedDay.toISOString())
        .neq('status', 'cancelled')

      if (error) {
        console.error('Erro ao buscar agendamentos:', error)
        toast.error('Erro ao verificar disponibilidade')
        return
      }

      console.log('Agendamentos existentes:', existingAppointments)

      // Gerar horários de 8h às 18h (intervalos de 30 min)
      const slots: TimeSlot[] = []
      const startHour = 8
      const endHour = 18
      const serviceDuration = selectedService.duration
      
      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
          const slotTime = setMinutes(setHours(selectedDate, hour), minute)
          const timeString = format(slotTime, 'HH:mm')
          
          // Verificar se o horário já passou (para hoje)
          const now = new Date()
          const isPast = isBefore(slotTime, now)
          
          // Verificar se há tempo suficiente para o serviço antes do fim do expediente
          const serviceEndTime = addMinutes(slotTime, serviceDuration)
          const endOfWorkDay = setHours(selectedDate, endHour)
          const exceedsWorkDay = isAfter(serviceEndTime, endOfWorkDay)
          
          // Verificar se há conflito com agendamentos existentes
          let hasConflict = false
          let conflictReason = ''
          
          if (existingAppointments && existingAppointments.length > 0) {
            for (const apt of existingAppointments) {
              const aptDate = parseISO(apt.date)
              const aptDuration = apt.duration || 60
              const aptEndTime = addMinutes(aptDate, aptDuration)
              
              // Verificar se o novo agendamento conflita com o existente
              const newEndTime = addMinutes(slotTime, serviceDuration)
              
              const conflictExists = (
                // Novo agendamento começa durante um existente
                (slotTime >= aptDate && slotTime < aptEndTime) ||
                // Novo agendamento termina durante um existente
                (newEndTime > aptDate && newEndTime <= aptEndTime) ||
                // Novo agendamento engloba um existente
                (slotTime <= aptDate && newEndTime >= aptEndTime)
              )
              
              if (conflictExists) {
                hasConflict = true
                conflictReason = `Conflito com agendamento às ${format(aptDate, 'HH:mm')}`
                break
              }
            }
          }
          
          let available = true
          let reason = ''
          
          if (isPast) {
            available = false
            reason = 'Horário já passou'
          } else if (exceedsWorkDay) {
            available = false
            reason = 'Serviço excede horário de funcionamento'
          } else if (hasConflict) {
            available = false
            reason = conflictReason
          }
          
          slots.push({
            time: timeString,
            available,
            reason
          })
        }
      }
      
      console.log('Horários gerados:', slots)
      setTimeSlots(slots)
    } catch (error) {
      console.error('Erro ao gerar horários:', error)
      toast.error('Erro ao carregar horários disponíveis')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!profile || !selectedService || !selectedProfessional || !selectedDate || !selectedTime) {
      toast.error('Por favor, preencha todos os campos obrigatórios')
      return
    }

    setLoading(true)
    try {
      const [hours, minutes] = selectedTime.split(':').map(Number)
      const appointmentDate = setMinutes(setHours(selectedDate, hours), minutes)

      // USAR TENANT ID DIRETAMENTE COMO CLINIC ID
      const { error } = await supabase
        .from('appointments')
        .insert({
          patient_id: profile.id,
          professional_id: selectedProfessional.id,
          clinic_id: tenant?.id, // USAR TENANT ID DIRETO
          date: appointmentDate.toISOString(),
          duration: selectedService.duration,
          service: selectedService.name,
          price: selectedService.price,
          status: 'pending',
          notes: notes || null
        })

      if (error) {
        console.error('Erro ao criar agendamento:', error)
        toast.error('Erro ao criar agendamento: ' + error.message)
      } else {
        toast.success('Agendamento criado com sucesso!')
        router.push('/client/dashboard')
      }
    } catch (error) {
      console.error('Erro ao criar agendamento:', error)
      toast.error('Erro ao criar agendamento')
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (step < 3) setStep(step + 1)
  }

  const prevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  const canProceed = () => {
    switch (step) {
      case 1: return selectedService !== null
      case 2: return selectedProfessional !== null
      case 3: return selectedDate !== null && selectedTime !== ''
      default: return false
    }
  }

  const getAvailableDates = () => {
    const dates = []
    const today = new Date()
    
    for (let i = 0; i < 30; i++) {
      const date = addDays(today, i)
      // Pular domingos (0 = domingo)
      if (date.getDay() !== 0) {
        dates.push(date)
      }
    }
    
    return dates
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} min`
    }
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    if (remainingMinutes === 0)  {
      return `${hours}h`
    }
    return `${hours}h ${remainingMinutes}min`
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
                <h1 className="text-xl font-bold text-gray-900">Agendar Serviço</h1>
                <p className="text-xs text-gray-500">Cliente - {tenant?.name}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/client/dashboard')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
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
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[1, 2, 3].map((stepNumber) => (
                <div key={stepNumber} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                    step >= stepNumber ? 'bg-pink-600 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    {stepNumber}
                  </div>
                  {stepNumber < 3 && (
                    <div className={`w-20 h-1 mx-2 ${
                      step > stepNumber ? 'bg-pink-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-3 text-sm text-gray-600">
              <span>Serviço</span>
              <span>Profissional</span>
              <span>Data/Hora</span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>
                {step === 1 && 'Escolha o Serviço'}
                {step === 2 && 'Escolha o Profissional'}
                {step === 3 && 'Escolha Data e Horário'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Step 1: Escolher Serviço */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {services.map((service, index) => (
                      <div
                        key={index}
                        className={`border rounded-lg p-6 cursor-pointer transition-all hover:shadow-md ${
                          selectedService?.name === service.name
                            ? 'border-pink-600 bg-pink-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => setSelectedService(service)}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-start">
                            <Scissors className="h-6 w-6 text-pink-600 mr-3 mt-1" />
                            <div>
                              <h3 className="font-semibold text-lg">{service.name}</h3>
                              {service.description && (
                                <p className="text-gray-600 mt-1 text-sm">{service.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xl font-bold text-pink-600">
                              {formatCurrency(service.price)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-2" />
                          {formatDuration(service.duration)}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {services.length === 0 && (
                    <div className="text-center py-8">
                      <Scissors className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhum serviço disponível</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Os serviços devem ser cadastrados no painel administrativo
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Escolher Profissional */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Profissionais Disponíveis</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadProfessionals}
                      className="flex items-center"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Recarregar
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {professionals.map((professional) => (
                      <div
                        key={professional.id}
                        className={`border rounded-lg p-6 cursor-pointer transition-all hover:shadow-md ${
                          selectedProfessional?.id === professional.id
                            ? 'border-pink-600 bg-pink-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => setProfessional(professional)}
                      >
                        <div className="flex items-center">
                          <User className="h-8 w-8 text-pink-600 mr-4" />
                          <div>
                            <h3 className="font-semibold text-lg">{professional.name}</h3>
                            {professional.specialty && (
                              <p className="text-gray-600">{professional.specialty}</p>
                            )}
                            <p className="text-xs text-gray-500">ID: {professional.id}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {professionals.length === 0 && (
                    <div className="text-center py-8">
                      <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhum profissional disponível</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Os profissionais devem ser cadastrados no super admin
                      </p>
                      <div className="mt-4 p-4 bg-yellow-50 rounded-lg text-left">
                        <p className="text-sm text-yellow-800">
                          <strong>Debug Info:</strong>
                        </p>
                        <p className="text-sm text-yellow-800">
                          • Tenant: {tenant?.name} (ID: {tenant?.id})
                        </p>
                        <p className="text-sm text-yellow-800">
                          • Settings: {tenant?.settings ? 'Existe' : 'Não existe'}
                        </p>
                        <p className="text-sm text-yellow-800">
                          • Employees: {tenant?.settings?.employees ? `${tenant.settings.employees.length} encontrados` : 'Nenhum'}
                        </p>
                        <p className="text-sm text-yellow-800 mt-2">
                          Abra o console (F12) para ver logs detalhados
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Escolher Data e Horário */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium mb-3 block">Escolha a Data</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                      {getAvailableDates().slice(0, 14).map((date) => (
                        <button
                          key={date.toISOString()}
                          className={`p-4 text-center border rounded-lg transition-all hover:shadow-md ${
                            selectedDate?.toDateString() === date.toDateString()
                              ? 'border-pink-600 bg-pink-50 text-pink-600 shadow-md'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedDate(date)}
                        >
                          <div className="text-xs text-gray-500 mb-1">
                            {format(date, 'EEE', { locale: ptBR })}
                          </div>
                          <div className="font-medium">
                            {format(date, 'dd/MM')}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedDate && (
                    <div>
                      <Label className="text-base font-medium mb-3 block">Escolha o Horário</Label>
                      {loading ? (
                        <div className="text-center py-8">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
                          <p className="text-sm text-gray-500 mt-2">Verificando disponibilidade...</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-3">
                          {timeSlots.map((slot) => (
                            <button
                              key={slot.time}
                              disabled={!slot.available}
                              title={slot.reason}
                              className={`p-3 text-sm border rounded-lg transition-all ${
                                selectedTime === slot.time
                                  ? 'border-pink-600 bg-pink-50 text-pink-600 shadow-md'
                                  : slot.available
                                  ? 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                                  : 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed'
                              }`}
                              onClick={() => slot.available && setSelectedTime(slot.time)}
                            >
                              {slot.time}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {selectedTime && (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="reminder" className="text-base font-medium">Lembrete</Label>
                        <Select value={reminderMinutes.toString()} onValueChange={(value) => setReminderMinutes(Number(value))}>
                          <SelectTrigger className="mt-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="15">15 minutos antes</SelectItem>
                            <SelectItem value="30">30 minutos antes</SelectItem>
                            <SelectItem value="60">1 hora antes</SelectItem>
                            <SelectItem value="120">2 horas antes</SelectItem>
                            <SelectItem value="1440">1 dia antes</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="notes" className="text-base font-medium">Observações (opcional)</Label>
                        <Textarea
                          id="notes"
                          placeholder="Alguma observação especial para o profissional..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="mt-2"
                          rows={3}
                        />
                      </div>

                      {/* Resumo do agendamento */}
                      <div className="bg-pink-50 rounded-lg p-6 border border-pink-200">
                        <h3 className="font-semibold text-lg mb-4 text-pink-900">Resumo do Agendamento</h3>
                        
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <Scissors className="h-5 w-5 text-pink-600 mr-3" />
                              <div>
                                <span className="font-medium">{selectedService?.name}</span>
                                <span className="text-gray-600 ml-2">
                                  ({formatDuration(selectedService?.duration || 0)})
                                </span>
                              </div>
                            </div>
                            <span className="text-xl font-bold text-pink-600">
                              {formatCurrency(selectedService?.price || 0)}
                            </span>
                          </div>
                          
                          <div className="flex items-center">
                            <User className="h-5 w-5 text-pink-600 mr-3" />
                            <span className="font-medium">{selectedProfessional?.name}</span>
                          </div>
                          
                          <div className="flex items-center">
                            <Calendar className="h-5 w-5 text-pink-600 mr-3" />
                            <span className="font-medium">
                              {selectedDate && format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                              {' às '}{selectedTime}
                            </span>
                          </div>
                          
                          <div className="flex items-center">
                            <Bell className="h-5 w-5 text-pink-600 mr-3" />
                            <span>
                              Lembrete {reminderMinutes >= 1440 ? `${reminderMinutes / 1440} dia(s)` : 
                                       reminderMinutes >= 60 ? `${reminderMinutes / 60} hora(s)` : 
                                       `${reminderMinutes} minuto(s)`} antes
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8">
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={step === 1}
                  className="flex items-center"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>

                {step < 3 ? (
                  <Button
                    onClick={nextStep}
                    disabled={!canProceed()}
                    className="flex items-center bg-pink-600 hover:bg-pink-700"
                  >
                    Próximo
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={loading || !selectedTime}
                    className="bg-pink-600 hover:bg-pink-700 px-8"
                  >
                    {loading ? 'Agendando...' : 'Confirmar Agendamento'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}