import React from 'react'
import { Calendar, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DateTimeSelectionModalProps {
  calendarDays: any[]
  timeSlots: any[]
  selectedDate: string
  selectedTime: string
  onSelectDate: (date: string) => void
  onSelectDateTime: (date: string, time: string) => void
}

export function DateTimeSelectionModal({
  calendarDays,
  timeSlots,
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectDateTime
}: DateTimeSelectionModalProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-4">Selecionar Data e Hora</h2>
      
      {/* Calendar */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-white mb-3 flex items-center">
          <Calendar className="h-5 w-5 mr-2 text-pink-400" />
          Escolha a data
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {calendarDays.slice(0, 14).map((day, index) => (
            <Button
              key={index}
              onClick={() => onSelectDate(day.dateString)}
              disabled={!day.isWorkingDay || day.isPast}
              variant="outline"
              className={`p-2 h-auto text-center border-gray-600 ${
                selectedDate === day.dateString 
                  ? 'bg-pink-600/20 border-pink-400' 
                  : day.isWorkingDay && !day.isPast
                    ? 'hover:bg-gray-700'
                    : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="text-xs">
                <div className="text-gray-400">{day.dayOfWeek}</div>
                <div className="font-medium text-white">{day.dayNumber}</div>
              </div>
            </Button>
          ))}
        </div>
      </div>

      {/* Time Slots */}
      {selectedDate && (
        <div>
          <h3 className="text-lg font-medium text-white mb-3 flex items-center">
            <Clock className="h-5 w-5 mr-2 text-pink-400" />
            Escolha o horário
          </h3>
          {timeSlots.length === 0 ? (
            <p className="text-gray-400 text-center py-4">
              Nenhum horário disponível para esta data
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {timeSlots.map((slot, index) => (
                <Button
                  key={index}
                  onClick={() => onSelectDateTime(selectedDate, slot.time)}
                  disabled={!slot.available}
                  variant="outline"
                  className={`p-2 border-gray-600 ${
                    selectedTime === slot.time 
                      ? 'bg-pink-600/20 border-pink-400' 
                      : slot.available
                        ? 'hover:bg-gray-700'
                        : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <span className="text-sm">{slot.time}</span>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}