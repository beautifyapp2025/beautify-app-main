import React from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UnitSelectionModal } from './modals/UnitSelectionModal'
import { ProfessionalSelectionModal } from './modals/ProfessionalSelectionModal'
import { ServiceSelectionModal } from './modals/ServiceSelectionModal'
import { DateTimeSelectionModal } from './modals/DateTimeSelectionModal'
import { CancelAppointmentModal } from './modals/CancelAppointmentModal'

interface TenantModalProps {
  show: boolean
  type: 'unit' | 'professional' | 'service' | 'datetime' | 'cancel' | 'auth'
  onClose: () => void
  units: any[]
  professionals: any[]
  services: any[]
  booking: any
  selectedAppointment: any
  calendarDays: any[]
  timeSlots: any[]
  onUnitSelect: (unit: any) => void
  onProfessionalSelect: (professional: any) => void
  onServiceSelect: (service: any) => void
  onSelectDate: (date: string) => void
  onDateTimeSelect: (date: string, time: string) => void
  onCancelAppointment: () => void
  formatAppointmentDate: (date: string) => string
  formatAppointmentTime: (date: string, duration: number) => string
}

export function TenantModal({
  show,
  type,
  onClose,
  units,
  professionals,
  services,
  booking,
  selectedAppointment,
  calendarDays,
  timeSlots,
  onUnitSelect,
  onProfessionalSelect,
  onServiceSelect,
  onSelectDate,
  onDateTimeSelect,
  onCancelAppointment,
  formatAppointmentDate,
  formatAppointmentTime
}: TenantModalProps) {
  if (!show) return null

  const renderContent = () => {
    try {
      switch (type) {
        case 'unit':
          return (
            <UnitSelectionModal 
              units={units || []} 
              selectedUnit={booking.unit}
              onSelect={onUnitSelect}
            />
          )
        case 'professional':
          return (
            <ProfessionalSelectionModal 
              professionals={professionals || []}
              selectedProfessional={booking.professional}
              onSelect={onProfessionalSelect}
            />
          )
        case 'service':
          return (
            <ServiceSelectionModal 
              services={services || []}
              onSelect={onServiceSelect}
            />
          )
        case 'datetime':
          return (
            <DateTimeSelectionModal 
              calendarDays={calendarDays || []}
              timeSlots={timeSlots || []}
              selectedDate={booking.date || ''}
              selectedTime={booking.time || ''}
              onSelectDate={onSelectDate}
              onSelectDateTime={onDateTimeSelect}
            />
          )
        case 'cancel':
          return selectedAppointment ? (
            <CancelAppointmentModal 
              appointment={selectedAppointment}
              onCancel={onCancelAppointment}
              onClose={onClose}
              formatAppointmentDate={formatAppointmentDate}
              formatAppointmentTime={formatAppointmentTime}
            />
          ) : <div>Nenhum agendamento selecionado para cancelamento</div>
        default:
          return <div>Tipo de modal não suportado: {type}</div>
      }
    } catch (error) {
      console.error('Erro ao renderizar conteúdo do modal:', error)
      return (
        <div className="text-center p-4">
          <div className="text-red-400 mb-4">Ocorreu um erro ao exibir este conteúdo</div>
          <Button onClick={onClose} className="bg-blue-600">
            Fechar
          </Button>
        </div>
      )
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-600 flex justify-between items-center">
          <div></div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-white hover:bg-gray-700"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="p-4">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}