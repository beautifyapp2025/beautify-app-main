"use client"

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Navbar } from '@/components/layout/Navbar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Calendar, Clock, MapPin, User, Scissors, Bell, ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { format, addDays, startOfDay, addHours, isBefore, isAfter, setHours, setMinutes } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { formatCurrency, formatDuration } from '@/lib/utils'

interface Service {
  id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  unit_id: string | null
}

interface Professional {
  id: string
  full_name: string
  email: string
}

interface Unit {
  id: string
  name: string
  address: string
  phone: string | null
}

interface Client {
  id: string
  full_name: string
  email: string
  phone: string | null
}

interface TimeSlot {
  time: string
  available: boolean
}

export default function SecretaryBookAppointment() {
  const { profile } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  
  // Dados para seleção
  const [services, setServices] = useState<Service[]>([])
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])
  
  // Busca de cliente
  const [clientSearch, setClientSearch] = useState<string>('')
  const [filteredClients, setFilteredClients] = useState<Client[]>([])
  
  // Formulário
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedProfessional, setProfessional] = useState<Professional | null>(null)
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [reminderMinutes, setReminderMinutes] = useState<number>(60)
  const [notes, setNotes] = useState<string>('')

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedProfessional && selectedDate) {
      generateTimeSlots()
    }
  }, [selectedProfessional, selectedDate])

  useEffect(() => {
    if (clientSearch.length >= 2) {
      const filtered = clients.filter(client =>
        client.full_name.toLowerCase().includes(clientSearch.toLowerCase()) ||
        client.email.toLowerCase().includes(clientSearch.toLowerCase())
      )
      setFilteredClients(filtered)
    } else {
      setFilteredClients([])
    }
  }, [clientSearch, clients])

  const fetchInitialData = async () => {
    try {
      // Buscar serviços
      const { data: servicesData } = await supabase
        .from('services')
        .select('*')
        .order('name')

      // Buscar profissionais
      const { data: professionalsData } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('user_type', 'professional')
        .order('full_name')

      // Buscar unidades
      const { data: unitsData } = await supabase
        .from('units')
        .select('*')
        .order('name')

      // Buscar clientes
      const { data: clientsData } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone')
        .eq('user_type', 'client')
        .order('full_name')

      setServices(servicesData || [])
      setProfessionals(professionalsData || [])
      setUnits(unitsData || [])
      setClients(clientsData || [])
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      toast.error('Erro ao carregar dados')
    }
  }

  const generateTimeSlots = async () => {
    if (!selectedProfessional || !selectedDate) return

    setLoading(true)
    try {
      // Buscar agendamentos existentes do profissional na data selecionada
      const startOfSelectedDay = startOfDay(selectedDate)
      const endOfSelectedDay = addDays(startOfSelectedDay, 1)

      const { data: existingAppointments } = await supabase
        .from('appointments')
        .select('appointment_date, services:service_id(duration_minutes)')
        .eq('professional_id', selectedProfessional.id)
        .gte('appointment_date', startOfSelectedDay.toISOString())
        .lt('appointment_date', endOfSelectedDay.toISOString())
        .neq('status', 'cancelled')

      // Gerar horários de 8h às 18h (intervalos de 30 min)
      const slots: TimeSlot[] = []
      const startHour = 8
      const endHour = 18
      
      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
          const slotTime = setMinutes(setHours(selectedDate, hour), minute)
          const timeString = format(slotTime, 'HH:mm')
          
          // Verificar se o horário já passou (para hoje)
          const now = new Date()
          const isPast = isBefore(slotTime, now)
          
          // Verificar se há conflito com agendamentos existentes
          const hasConflict = existingAppointments?.some(apt => {
            const aptDate = new Date(apt.appointment_date)
            const aptDuration = (apt.services as any)?.duration_minutes || 60
            const aptEndTime = addHours(aptDate, aptDuration / 60)
            
            return (
              (isAfter(slotTime, aptDate) || slotTime.getTime() === aptDate.getTime()) &&
              isBefore(slotTime, aptEndTime)
            )
          })
          
          slots.push({
            time: timeString,
            available: !isPast && !hasConflict
          })
        }
      }
      
      setTimeSlots(slots)
    } catch (error) {
      console.error('Erro ao gerar horários:', error)
      toast.error('Erro ao carregar horários disponíveis')
    } finally {
      setLoading(false)
    }
  }

  const createNotification = async (userId: string, title: string, message: string, appointmentId?: string) => {
    try {
      await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title,
          message,
          appointment_id: appointmentId || null
        })
    } catch (error) {
      console.error('Erro ao criar notificação:', error)
    }
  }

  const handleSubmit = async () => {
    if (!profile || !selectedClient || !selectedService || !selectedProfessional || !selectedUnit || !selectedDate || !selectedTime) {
      toast.error('Por favor, preencha todos os campos obrigatórios')
      return
    }

    setLoading(true)
    try {
      const [hours, minutes] = selectedTime.split(':').map(Number)
      const appointmentDate = setMinutes(setHours(selectedDate, hours), minutes)

      const { error } = await supabase
        .from('appointments')
        .insert({
          client_id: selectedClient.id,
          professional_id: selectedProfessional.id,
          service_id: selectedService.id,
          unit_id: selectedUnit.id,
          appointment_date: appointmentDate.toISOString(),
          reminder_minutes: reminderMinutes,
          notes: notes || null,
          status: 'scheduled',
          created_by: profile.id // Indica que foi criado pela secretária
        })

      if (error) {
        console.error('Erro ao criar agendamento:', error)
        toast.error('Erro ao criar agendamento')
      } else {
        // Enviar notificação para o profissional
        const dateStr = appointmentDate.toLocaleDateString('pt-BR')
        const timeStr = appointmentDate.toLocaleTimeString('pt-BR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })

        await createNotification(
          selectedProfessional.id,
          'Novo Agendamento (Secretária)',
          `A secretária agendou ${selectedService.name} com ${selectedClient.full_name} para ${dateStr} às ${timeStr}.`
        )

        toast.success('Agendamento criado com sucesso!')
        router.push('/secretary/appointments')
      }
    } catch (error) {
      console.error('Erro ao criar agendamento:', error)
      toast.error('Erro ao criar agendamento')
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (step < 4) setStep(step + 1)
  }

  const prevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  const canProceed = () => {
    switch (step) {
      case 1: return selectedClient !== null
      case 2: return selectedService !== null
      case 3: return selectedProfessional !== null && selectedUnit !== null
      case 4: return selectedDate !== null && selectedTime !== ''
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Novo Agendamento</h1>
            <p className="text-gray-600">Agende um serviço para um cliente</p>
          </div>

          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {[1, 2, 3, 4].map((stepNumber) => (
                <div key={stepNumber} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step >= stepNumber ? 'bg-pink-600 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    {stepNumber}
                  </div>
                  {stepNumber < 4 && (
                    <div className={`w-16 h-1 mx-2 ${
                      step > stepNumber ? 'bg-pink-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-500">
              <span>Cliente</span>
              <span>Serviço</span>
              <span>Profissional</span>
              <span>Data/Hora</span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>
                {step === 1 && 'Selecione o Cliente'}
                {step === 2 && 'Escolha o Serviço'}
                {step === 3 && 'Escolha o Profissional e Local'}
                {step === 4 && 'Escolha Data e Horário'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Step 1: Selecionar Cliente */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="clientSearch">Buscar Cliente</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="clientSearch"
                        placeholder="Digite o nome ou email do cliente..."
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {filteredClients.length > 0 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {filteredClients.map((client) => (
                        <div
                          key={client.id}
                          className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                            selectedClient?.id === client.id
                              ? 'border-pink-600 bg-pink-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedClient(client)}
                        >
                          <div className="flex items-center">
                            <User className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <h3 className="font-medium">{client.full_name}</h3>
                              <p className="text-sm text-gray-500">{client.email}</p>
                              {client.phone && (
                                <p className="text-sm text-gray-500">{client.phone}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedClient && (
                    <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-medium text-green-800">Cliente Selecionado:</h4>
                      <p className="text-green-700">{selectedClient.full_name}</p>
                      <p className="text-sm text-green-600">{selectedClient.email}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Escolher Serviço */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {services.map((service) => (
                      <div
                        key={service.id}
                        className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                          selectedService?.id === service.id
                            ? 'border-pink-600 bg-pink-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => setSelectedService(service)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold">{service.name}</h3>
                          <span className="text-lg font-bold text-pink-600">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                        {service.description && (
                          <p className="text-sm text-gray-600 mb-2">{service.description}</p>
                        )}
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="h-4 w-4 mr-1" />
                          {formatDuration(service.duration_minutes)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Escolher Profissional e Unidade */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium mb-3 block">Escolha o Profissional</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {professionals.map((professional) => (
                        <div
                          key={professional.id}
                          className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                            selectedProfessional?.id === professional.id
                              ? 'border-pink-600 bg-pink-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setProfessional(professional)}
                        >
                          <div className="flex items-center">
                            <User className="h-8 w-8 text-gray-400 mr-3" />
                            <div>
                              <h3 className="font-medium">{professional.full_name}</h3>
                              <p className="text-sm text-gray-500">{professional.email}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label className="text-base font-medium mb-3 block">Escolha a Unidade</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {units.map((unit) => (
                        <div
                          key={unit.id}
                          className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                            selectedUnit?.id === unit.id
                              ? 'border-pink-600 bg-pink-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedUnit(unit)}
                        >
                          <div className="flex items-start">
                            <MapPin className="h-5 w-5 text-gray-400 mr-3 mt-1" />
                            <div>
                              <h3 className="font-medium">{unit.name}</h3>
                              <p className="text-sm text-gray-500">{unit.address}</p>
                              {unit.phone && (
                                <p className="text-sm text-gray-500">{unit.phone}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Escolher Data e Horário */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium mb-3 block">Escolha a Data</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
                      {getAvailableDates().slice(0, 14).map((date) => (
                        <button
                          key={date.toISOString()}
                          className={`p-3 text-center border rounded-lg transition-colors ${
                            selectedDate?.toDateString() === date.toDateString()
                              ? 'border-pink-600 bg-pink-50 text-pink-600'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedDate(date)}
                        >
                          <div className="text-xs text-gray-500">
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
                        <div className="text-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-600 mx-auto"></div>
                          <p className="text-sm text-gray-500 mt-2">Carregando horários...</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-2">
                          {timeSlots.map((slot) => (
                            <button
                              key={slot.time}
                              disabled={!slot.available}
                              className={`p-2 text-sm border rounded transition-colors ${
                                selectedTime === slot.time
                                  ? 'border-pink-600 bg-pink-50 text-pink-600'
                                  : slot.available
                                  ? 'border-gray-200 hover:border-gray-300'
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
                      placeholder="Alguma observação especial..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-2"
                      rows={3}
                    />
                  </div>

                  {/* Resumo */}
                  {selectedClient && selectedService && selectedProfessional && selectedUnit && selectedDate && selectedTime && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium mb-3">Resumo do Agendamento:</h4>
                      <div className="space-y-2 text-sm">
                        <p><strong>Cliente:</strong> {selectedClient.full_name}</p>
                        <p><strong>Serviço:</strong> {selectedService.name} - {formatCurrency(selectedService.price)}</p>
                        <p><strong>Profissional:</strong> {selectedProfessional.full_name}</p>
                        <p><strong>Local:</strong> {selectedUnit.name}</p>
                        <p><strong>Data/Hora:</strong> {format(selectedDate, "dd 'de' MMMM 'às' ", { locale: ptBR })}{selectedTime}</p>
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

                {step < 4 ? (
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
                    disabled={loading || !canProceed()}
                    className="bg-pink-600 hover:bg-pink-700"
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