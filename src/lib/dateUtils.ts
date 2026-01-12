import {
  format,
  parseISO,
  addMinutes,
  isSameDay,
  isToday,
  isTomorrow,
  isAfter,
  isBefore,
  startOfDay,
  addDays,
  setHours,
  setMinutes,
  getDay
} from 'date-fns'
import { ptBR } from 'date-fns/locale'

export const DAYS_MAP: {[key: number]: string} = {
  0: 'sunday',
  1: 'monday', 
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday'
}

// Função para formatar data do agendamento sem problemas de fuso
export function formatAppointmentDate(dateString: string) {
  try {
    // Usar parseISO para interpretar corretamente a data
    const date = parseISO(dateString)
    
    // Usar date-fns para formatação consistente
    return format(date, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })
  } catch (error) {
    console.error('Erro ao formatar data:', error)
    return 'Data inválida'
  }
}

// Função para formatar horário do agendamento
export function formatAppointmentTime(dateString: string, duration: number) {
  try {
    const date = parseISO(dateString)
    
    // Usar date-fns para formatação consistente
    const startTime = format(date, 'HH:mm')
    const endDate = addMinutes(date, duration)
    const endTime = format(endDate, 'HH:mm')
    
    return `${startTime} - ${endTime}`
  } catch (error) {
    console.error('Erro ao formatar horário:', error)
    return 'Horário inválido'
  }
}

export function generateCalendarDays(workingHours: any) {
  const today = new Date()
  const days = []
  
  // Gerar próximos 30 dias
  for (let i = 0; i < 30; i++) {
    const date = addDays(today, i)
    const dayOfWeek = getDay(date)
    const dayKey = DAYS_MAP[dayOfWeek]
    const isWorkingDay = workingHours && workingHours[dayKey]?.enabled || false
    
    // Usar formato ISO local para evitar problemas de fuso
    const dateString = format(date, 'yyyy-MM-dd')
    
    const dayInfo = {
      date,
      dateString,
      dayOfWeek: format(date, 'EEE', { locale: ptBR }),
      dayNumber: format(date, 'dd'),
      month: format(date, 'MMM', { locale: ptBR }),
      isToday: isToday(date),
      isTomorrow: isTomorrow(date),
      isWorkingDay,
      isPast: isBefore(date, startOfDay(today))
    }
    
    days.push(dayInfo)
  }
  
  return days
}

export function generateTimeSlots(selectedDate: Date, workingHours: any, serviceDuration: number = 60) {
  if (!workingHours) return []
  
  const dayOfWeek = getDay(selectedDate)
  const dayKey = DAYS_MAP[dayOfWeek]
  const dayConfig = workingHours[dayKey]

  if (!dayConfig?.enabled) {
    return []
  }

  const slots = []
  const [startHour, startMinute] = dayConfig.start.split(':').map(Number)
  const [endHour, endMinute] = dayConfig.end.split(':').map(Number)
  
  const startTime = setMinutes(setHours(selectedDate, startHour), startMinute)
  const endTime = setMinutes(setHours(selectedDate, endHour), endMinute)
  
  let currentTime = startTime
  
  while (currentTime < endTime) {
    const timeString = format(currentTime, 'HH:mm')
    
    // Verificar se o horário já passou (para hoje)
    const now = new Date()
    const isPast = isToday(selectedDate) && isBefore(currentTime, now)
    
    // Verificar se há tempo suficiente para o serviço
    const serviceEndTime = addMinutes(currentTime, serviceDuration)
    const exceedsWorkDay = isAfter(serviceEndTime, endTime)
    
    slots.push({
      time: timeString,
      available: !isPast && !exceedsWorkDay,
      reason: isPast ? 'Horário já passou' : exceedsWorkDay ? 'Serviço excede horário de funcionamento' : ''
    })
    
    currentTime = addMinutes(currentTime, 30) // Intervalos de 30 minutos
  }
  
  return slots
}