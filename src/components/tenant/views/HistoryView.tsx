import React from 'react'
import { ArrowLeft, RefreshCw, Calendar, Clock, DollarSign, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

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

interface HistoryViewProps {
  appointments: Appointment[]
  isLoading: boolean
  onRefresh: () => void
  onBackToHome: () => void
  onCancelAppointment: (appointment: Appointment) => void
  formatAppointmentDate: (date: string) => string
  formatAppointmentTime: (date: string, duration: number) => string
  getStatusColor: (status: string) => string
  getStatusText: (status: string) => string
  canCancelAppointment: (appointment: Appointment) => boolean
}

export function HistoryView({
  appointments,
  isLoading,
  onRefresh,
  onBackToHome,
  onCancelAppointment,
  formatAppointmentDate,
  formatAppointmentTime,
  getStatusColor,
  getStatusText,
  canCancelAppointment
}: HistoryViewProps) {
  return (
    <div className="min-h-screen bg-slate-900 text-white pb-20">
      {/* Header */}
      <div className="bg-slate-800 p-4 flex items-center justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToHome}
            className="text-white hover:bg-gray-700 mr-3"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-semibold">Meus Agendamentos</h1>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isLoading}
          className="text-white hover:bg-gray-700"
        >
          <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Content */}
      <div className="p-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-400"></div>
            <span className="ml-2">Carregando agendamentos...</span>
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-300 mb-2">
              Nenhum agendamento encontrado
            </h3>
            <p className="text-gray-400 mb-4">
              Você ainda não fez nenhum agendamento
            </p>
            <Button onClick={onBackToHome} className="bg-pink-600 hover:bg-pink-700">
              Fazer primeiro agendamento
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <Card key={appointment.id} className="bg-slate-800 border-gray-600">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-white text-lg">
                        {appointment.service}
                      </h3>
                      <p className="text-gray-300 text-sm">
                        {appointment.clinic_name}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                        {getStatusText(appointment.status)}
                      </span>
                      {canCancelAppointment(appointment) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onCancelAppointment(appointment)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center text-gray-300">
                      <Calendar className="h-4 w-4 mr-2 text-pink-400" />
                      <span>{formatAppointmentDate(appointment.date)}</span>
                    </div>
                    <div className="flex items-center text-gray-300">
                      <Clock className="h-4 w-4 mr-2 text-pink-400" />
                      <span>{formatAppointmentTime(appointment.date, appointment.duration)}</span>
                    </div>
                    <div className="flex items-center text-gray-300">
                      <DollarSign className="h-4 w-4 mr-2 text-pink-400" />
                      <span>R$ {appointment.price.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center text-gray-300">
                      <span className="text-pink-400 mr-2">👤</span>
                      <span>{appointment.professional_name}</span>
                    </div>
                  </div>

                  {appointment.notes && (
                    <div className="mt-3 p-2 bg-slate-700 rounded text-sm text-gray-300">
                      <strong>Observações:</strong> {appointment.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}