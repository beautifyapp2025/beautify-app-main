import { supabase } from '@/lib/supabase'

export interface CreateNotificationParams {
  userId: string
  title: string
  message: string
  appointmentId?: string
}

export async function createNotification({
  userId,
  title,
  message,
  appointmentId
}: CreateNotificationParams) {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        appointment_id: appointmentId || null
      })

    if (error) {
      console.error('Erro ao criar notificação:', error)
      return { success: false, error }
    }

    return { success: true }
  } catch (error) {
    console.error('Erro ao criar notificação:', error)
    return { success: false, error }
  }
}

export async function notifyAppointmentCreated(
  professionalId: string,
  clientName: string,
  serviceName: string,
  appointmentDate: Date,
  createdBySecretary: boolean = false
) {
  const dateStr = appointmentDate.toLocaleDateString('pt-BR')
  const timeStr = appointmentDate.toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })

  const title = createdBySecretary ? 'Novo Agendamento (Secretária)' : 'Novo Agendamento'
  const message = `${createdBySecretary ? 'A secretária agendou' : 'Novo agendamento de'} ${serviceName} com ${clientName} para ${dateStr} às ${timeStr}.`

  return createNotification({
    userId: professionalId,
    title,
    message
  })
}

export async function notifyAppointmentStatusChanged(
  userId: string,
  serviceName: string,
  newStatus: string,
  appointmentDate: Date
) {
  const dateStr = appointmentDate.toLocaleDateString('pt-BR')
  const timeStr = appointmentDate.toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })

  const statusText = {
    'confirmed': 'confirmado',
    'cancelled': 'cancelado',
    'completed': 'concluído'
  }[newStatus] || newStatus

  return createNotification({
    userId,
    title: 'Status do Agendamento Alterado',
    message: `Seu agendamento de ${serviceName} para ${dateStr} às ${timeStr} foi ${statusText}.`
  })
}