import React from 'react'
import { AlertTriangle, Calendar, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Appointment {
  id: string
  date: string
  duration: number
  status: string
  service: string
  price: number
  professional_name?: string
}

interface CancelAppointmentModalProps {
  appointment: Appointment
  onCancel: () => void
  onClose: () => void
  formatAppointmentDate: (date: string) => string
  formatAppointmentTime: (date: string, duration: number) => string
}

export function CancelAppointmentModal({
  appointment,
  onCancel,
  onClose,
  formatAppointmentDate,
  formatAppointmentTime
}: CancelAppointmentModalProps) {
  return (
    <div className="text-center">
      <div className="mb-6">
        <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-white mb-2">
          Cancelar Agendamento
        </h2>
        <p className="text-gray-400">
          Tem certeza que deseja cancelar este agendamento?
        </p>
      </div>

      {/* Appointment Details */}
      <div className="bg-slate-700 rounded-lg p-4 mb-6 text-left">
        <h3 className="font-medium text-white mb-2">{appointment.service}</h3>
        <div className="space-y-2 text-sm text-gray-300">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2 text-pink-400" />
            <span>{formatAppointmentDate(appointment.date)}</span>
          </div>
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-2 text-pink-400" />
            <span>{formatAppointmentTime(appointment.date, appointment.duration)}</span>
          </div>
          {appointment.professional_name && (
            <div className="flex items-center">
              <span className="text-pink-400 mr-2">👤</span>
              <span>{appointment.professional_name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex space-x-3">
        <Button
          onClick={onClose}
          variant="outline"
          className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
        >
          Manter agendamento
        </Button>
        <Button
          onClick={onCancel}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white"
        >
          Sim, cancelar
        </Button>
      </div>
    </div>
  )
}