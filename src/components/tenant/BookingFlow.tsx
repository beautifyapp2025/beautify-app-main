"use client"

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { 
  Building2, 
  User, 
  Scissors, 
  Calendar, 
  Clock,
  ChevronRight,
  Check,
  ArrowLeft,
  LogOut
} from 'lucide-react'

interface BookingFlowProps {
  tenant: any
  user: any
  onLogout: () => void
}

interface Professional {
  id: string
  name: string
  role: string
  specialty?: string
}

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

export function BookingFlow({ tenant, user, onLogout }: BookingFlowProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [loading, setLoading] = useState(false)
  const [clinic, setClinic] = useState<any>(null)

  // Booking state
  const [booking, setBooking] = useState({
    unit: null as number | null,
    professional: null as Professional | null,
    service: null as Service | null,
    date: '',
    time: ''
  })

  useEffect(() => {
    loadProfessionals()
  }, [tenant])

  const loadProfessionals = async () => {
    try {
      console.log('🔍 Buscando profissionais para tenant:', tenant.name)
      
      // Primeiro, buscar TODOS os profissionais ativos
      const { data: allProfessionals, error: allProfError } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'professional')
        .eq('is_active', true)

      console.log('👥 Todos os profissionais encontrados:', allProfessionals)

      if (allProfError) {
        console.error('❌ Erro ao buscar profissionais:', allProfError)
        setProfessionals([])
        return
      }

      // Se encontrou profissionais, usar eles
      if (allProfessionals && allProfessionals.length > 0) {
        setProfessionals(allProfessionals)
        console.log('✅ Profissionais carregados:', allProfessionals.length)
        return
      }

      // Se não encontrou nenhum profissional
      console.log('⚠️ Nenhum profissional encontrado')
      setProfessionals([])

    } catch (error) {
      console.error('❌ Erro inesperado ao carregar profissionais:', error)
      setProfessionals([])
    }
  }

  const handleUnitSelect = (unit: number) => {
    setBooking({...booking, unit})
    setCurrentStep(2)
  }

  const handleProfessionalSelect = (professional: Professional) => {
    setBooking({...booking, professional})
    setCurrentStep(3)
  }

  const handleServiceSelect = (service: Service) => {
    setBooking({...booking, service})
    setCurrentStep(4)
  }

  const handleDateTimeSelect = (date: string, time: string) => {
    setBooking({...booking, date, time})
  }

  const handleBookingConfirm = async () => {
    if (!booking.unit || !booking.professional || !booking.service || !booking.date || !booking.time) {
      toast.error('Preencha todas as informações do agendamento')
      return
    }

    setLoading(true)
    try {
      // Buscar ou criar clínica para o agendamento
      let clinicId = null
      
      const { data: existingClinic } = await supabase
        .from('clinics')
        .select('id')
        .eq('name', tenant.name)
        .single()

      if (existingClinic) {
        clinicId = existingClinic.id
      } else {
        // Criar clínica se não existir
        const { data: newClinic, error: clinicError } = await supabase
          .from('clinics')
          .insert([{
            name: tenant.name,
            phone: tenant.contact_phone || '',
            email: tenant.contact_email || '',
            address: tenant.address ? { full: tenant.address } : null
          }])
          .select('id')
          .single()

        if (clinicError) {
          console.error('❌ Erro ao criar clínica:', clinicError)
          toast.error('Erro ao processar agendamento')
          return
        }
        
        clinicId = newClinic.id
      }

      // Criar agendamento
      const appointmentData = {
        patient_id: user.id,
        professional_id: booking.professional.id,
        clinic_id: clinicId,
        date: `${booking.date}T${booking.time}:00`,
        duration: booking.service.duration,
        service: booking.service.name,
        price: booking.service.price,
        status: 'pending',
        notes: `Unidade: ${booking.unit}`
      }

      const { error } = await supabase
        .from('appointments')
        .insert([appointmentData])

      if (error) {
        console.error('❌ Erro ao criar agendamento:', error)
        toast.error('Erro ao criar agendamento: ' + error.message)
        return
      }

      toast.success('Agendamento criado com sucesso!')
      
      // Reset booking
      setBooking({
        unit: null,
        professional: null,
        service: null,
        date: '',
        time: ''
      })
      setCurrentStep(1)

    } catch (error) {
      console.error('❌ Erro inesperado ao criar agendamento:', error)
      toast.error('Erro inesperado ao criar agendamento')
    } finally {
      setLoading(false)
    }
  }

  const generateTimeSlots = () => {
    const slots = []
    for (let hour = 8; hour <= 18; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
        slots.push(timeString)
      }
    }
    return slots
  }

  const generateDateOptions = () => {
    const dates = []
    const today = new Date()
    
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      dates.push(date.toISOString().split('T')[0])
    }
    
    return dates
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Building2 className="h-12 w-12 mx-auto mb-3" style={{ color: tenant.primary_color }} />
              <h3 className="text-lg font-semibold text-white">Selecionar unidade</h3>
              <p className="text-gray-300 text-sm">Escolha a unidade para seu atendimento</p>
            </div>

            {Array.from({ length: tenant.settings?.structure?.units || 1 }, (_, i) => (
              <Card 
                key={i}
                className="bg-white/10 backdrop-blur-md border-white/20 cursor-pointer hover:bg-white/20 transition-all"
                onClick={() => handleUnitSelect(i + 1)}
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center">
                    <Building2 className="h-5 w-5 mr-3 text-white" />
                    <span className="text-white font-medium">Unidade {i + 1}</span>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-300" />
                </CardContent>
              </Card>
            ))}
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <User className="h-12 w-12 mx-auto mb-3" style={{ color: tenant.primary_color }} />
              <h3 className="text-lg font-semibold text-white">Selecionar profissional</h3>
              <p className="text-gray-300 text-sm">Escolha o profissional de sua preferência</p>
            </div>

            {professionals.length > 0 ? (
              professionals.map((professional) => (
                <Card 
                  key={professional.id}
                  className="bg-white/10 backdrop-blur-md border-white/20 cursor-pointer hover:bg-white/20 transition-all"
                  onClick={() => handleProfessionalSelect(professional)}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center">
                      <User className="h-5 w-5 mr-3 text-white" />
                      <div>
                        <span className="text-white font-medium block">{professional.name}</span>
                        {professional.specialty && (
                          <span className="text-gray-300 text-sm">{professional.specialty}</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-300" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-8">
                <User className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-medium text-white mb-2">Nenhum profissional disponível</h3>
                <p className="text-gray-300 text-sm mb-4">
                  Os profissionais serão listados aqui quando estiverem cadastrados
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => loadProfessionals()}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  Recarregar
                </Button>
              </div>
            )}
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Scissors className="h-12 w-12 mx-auto mb-3" style={{ color: tenant.primary_color }} />
              <h3 className="text-lg font-semibold text-white">Selecionar serviço</h3>
              <p className="text-gray-300 text-sm">Escolha o serviço desejado</p>
            </div>

            {tenant.settings?.services?.map((service: Service, index: number) => (
              <Card 
                key={index}
                className="bg-white/10 backdrop-blur-md border-white/20 cursor-pointer hover:bg-white/20 transition-all"
                onClick={() => handleServiceSelect(service)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white font-medium">{service.name}</span>
                    <span className="text-white font-bold">R$ {service.price.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 text-sm">{service.description}</span>
                    <div className="flex items-center text-gray-300 text-sm">
                      <Clock className="h-4 w-4 mr-1" />
                      {service.duration}min
                    </div>
                  </div>
                </CardContent>
              </Card>
            )) || (
              <div className="text-center py-8">
                <p className="text-gray-300">Nenhum serviço disponível</p>
              </div>
            )}
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Calendar className="h-12 w-12 mx-auto mb-3" style={{ color: tenant.primary_color }} />
              <h3 className="text-lg font-semibold text-white">Selecionar data e hora</h3>
              <p className="text-gray-300 text-sm">Escolha quando deseja ser atendido</p>
            </div>

            {/* Date Selection */}
            <div className="mb-6">
              <h4 className="text-white font-medium mb-3">Data</h4>
              <div className="grid grid-cols-3 gap-2">
                {generateDateOptions().slice(0, 9).map((date) => (
                  <Button
                    key={date}
                    variant={booking.date === date ? "default" : "outline"}
                    className={`text-xs ${booking.date === date ? '' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
                    style={booking.date === date ? { backgroundColor: tenant.primary_color } : {}}
                    onClick={() => handleDateTimeSelect(date, booking.time)}
                  >
                    {new Date(date).toLocaleDateString('pt-BR', { 
                      day: '2-digit', 
                      month: '2-digit' 
                    })}
                  </Button>
                ))}
              </div>
            </div>

            {/* Time Selection */}
            {booking.date && (
              <div>
                <h4 className="text-white font-medium mb-3">Horário</h4>
                <div className="grid grid-cols-4 gap-2">
                  {generateTimeSlots().slice(0, 16).map((time) => (
                    <Button
                      key={time}
                      variant={booking.time === time ? "default" : "outline"}
                      className={`text-xs ${booking.time === time ? '' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
                      style={booking.time === time ? { backgroundColor: tenant.primary_color } : {}}
                      onClick={() => handleDateTimeSelect(booking.date, time)}
                    >
                      {time}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Booking Summary */}
            {booking.date && booking.time && (
              <Card className="bg-white/10 backdrop-blur-md border-white/20 mt-6">
                <CardContent className="p-4">
                  <h4 className="text-white font-medium mb-3">Resumo do Agendamento</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Unidade:</span>
                      <span className="text-white">{booking.unit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Profissional:</span>
                      <span className="text-white">{booking.professional?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Serviço:</span>
                      <span className="text-white">{booking.service?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Data:</span>
                      <span className="text-white">
                        {new Date(booking.date).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Horário:</span>
                      <span className="text-white">{booking.time}</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span className="text-gray-300">Total:</span>
                      <span className="text-white">R$ {booking.service?.price.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center">
            {currentStep > 1 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="text-white hover:bg-white/10 mr-3"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            
            {tenant.logo ? (
              <img 
                src={tenant.logo} 
                alt={tenant.name}
                className="w-8 h-8 rounded-lg object-cover mr-3"
              />
            ) : (
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold mr-3"
                style={{ backgroundColor: tenant.primary_color }}
              >
                {tenant.name.charAt(0).toUpperCase()}
              </div>
            )}
            
            <div>
              <h1 className="text-white font-semibold">{tenant.name}</h1>
              <p className="text-gray-300 text-xs">Agende seu horário</p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="text-white hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Progress */}
      <div className="p-4">
        <div className="flex items-center justify-center space-x-2 mb-6">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step <= currentStep
                  ? 'text-white'
                  : 'bg-white/10 text-gray-400'
              }`}
              style={step <= currentStep ? { backgroundColor: tenant.primary_color } : {}}
            >
              {step < currentStep ? <Check className="h-4 w-4" /> : step}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pb-20">
        {renderStepContent()}
      </div>

      {/* Bottom Action */}
      {currentStep === 4 && booking.date && booking.time && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/20 backdrop-blur-md border-t border-white/10">
          <Button
            className="w-full py-3 text-lg font-semibold"
            style={{ backgroundColor: tenant.primary_color }}
            onClick={handleBookingConfirm}
            disabled={loading}
          >
            {loading ? 'Agendando...' : 'Agendar'}
          </Button>
        </div>
      )}
    </div>
  )
}