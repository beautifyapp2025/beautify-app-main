"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

import {
  Calendar as CalendarIcon,
  Clock,
  Building2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  XCircle,
  UserPlus,
  Bell,
  Menu,
  LogOut,
  Users,
  BarChart3,
  FileText,
  MessageSquare,
  Settings,
  User,
  CalendarDays,
  Search
} from 'lucide-react'

import { format, parseISO, addMinutes, isSameDay, isToday, isTomorrow, isAfter, addDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Appointment {
  id: string
  patient_id: string
  professional_id: string
  date: string
  service: string
  price: number
  notes?: string
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  patient?: {
    name: string
    email: string
  }
  duration: number
}

interface Notification {
  id: string
  title: string
  message: string
  read: boolean
  appointment_id?: string
  created_at: string
}

export default function AdminDashboard() {
  const params = useParams()
  const router = useRouter()
  const tenantSlug = params.tenant as string
  const { user, profile, loading: authLoading, signOut } = useAuth()
  
  const [tenant, setTenant] = useState<any>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day')
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [showSidebar, setShowSidebar] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!authLoading && !user) {
      router.push(`/admin/${tenantSlug}/login`)
      return
    }

    if (user && profile) {
      loadTenantData()
    }
  }, [user, authLoading, profile, tenantSlug])

  useEffect(() => {
    if (tenant && profile) {
      loadAppointments()
      loadNotifications()
    }
  }, [tenant, profile])

  useEffect(() => {
    filterAppointments()
  }, [appointments, selectedDate, viewMode, statusFilter, searchQuery])

  const loadTenantData = async () => {
    try {
      console.log('🔍 Carregando dados do tenant:', tenantSlug)
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('subdomain', tenantSlug)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar tenant:', error)
        toast.error('Erro ao carregar dados do salão')
        return
      }

      console.log('✅ Tenant carregado:', data.name)
      setTenant(data)

    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  const loadAppointments = async () => {
    if (!tenant || !profile) return
    
    setLoading(true)
    try {
      console.log('📅 Carregando agendamentos...')
      
      // Busca diferente dependendo do papel do usuário
      let query = supabase
        .from('appointments')
        .select(`
          id,
          patient_id,
          professional_id,
          date,
          service,
          price,
          status,
          notes,
          duration
        `)
        .eq('clinic_id', tenant.id)
        .order('date', { ascending: true })
      
      // Se for profissional, mostrar apenas os próprios agendamentos
      if (profile.role === 'professional') {
        console.log('👤 Filtrando agendamentos para o profissional:', profile.id)
        query = query.eq('professional_id', profile.id)
      }
      
      const { data, error } = await query
      
      if (error) {
        console.error('❌ Erro ao carregar agendamentos:', error)
        toast.error('Erro ao carregar agendamentos')
        return
      }

      if (!data || data.length === 0) {
        console.log('📅 Nenhum agendamento encontrado')
        setAppointments([])
        setLoading(false)
        return
      }

      console.log('✅ Agendamentos carregados:', data.length)
      
      // Buscar informações dos pacientes
      const patientIds = [...new Set(data.map(apt => apt.patient_id))]
      let patients: any[] = []
      
      if (patientIds.length > 0) {
        const { data: patientsData, error: patientsError } = await supabase
          .from('profiles')
          .select('id, name, email')
          .in('id', patientIds)
        
        if (!patientsError && patientsData) {
          patients = patientsData
          console.log('✅ Dados dos pacientes carregados:', patients.length)
        } else {
          console.error('❌ Erro ao carregar pacientes:', patientsError)
        }
      }
      
      // Combinar dados
      const enrichedAppointments = data.map(apt => ({
        ...apt,
        patient: patients.find(p => p.id === apt.patient_id)
      }))
      
      setAppointments(enrichedAppointments)
      
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar agendamentos:', error)
      toast.error('Erro ao carregar agendamentos')
    } finally {
      setLoading(false)
    }
  }

  const loadNotifications = async () => {
    if (!user) return
    
    try {
      console.log('🔔 Carregando notificações...')
      
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (error) {
        console.error('❌ Erro ao carregar notificações:', error)
        return
      }

      console.log('✅ Notificações carregadas:', data?.length || 0)
      setNotifications(data || [])
      
      // Marcar como lido
      const unreadIds = data?.filter(n => !n.read).map(n => n.id) || []
      if (unreadIds.length > 0) {
        await supabase
          .from('notifications')
          .update({ read: true })
          .in('id', unreadIds)
      }
      
    } catch (error) {
      console.error('❌ Erro ao carregar notificações:', error)
    }
  }

  const filterAppointments = () => {
    if (!appointments.length) {
      setFilteredAppointments([])
      return
    }

    let filtered = [...appointments]
    
    // Filtrar por status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(apt => apt.status === statusFilter)
    }
    
    // Filtrar por data selecionada
    switch (viewMode) {
      case 'day':
        filtered = filtered.filter(apt => isSameDay(parseISO(apt.date), selectedDate))
        break
      case 'week':
        const startOfWeek = selectedDate
        const endOfWeek = addDays(selectedDate, 6)
        filtered = filtered.filter(apt => {
          const aptDate = parseISO(apt.date)
          return (isAfter(aptDate, startOfWeek) || isSameDay(aptDate, startOfWeek)) && 
                 (isAfter(endOfWeek, aptDate) || isSameDay(aptDate, endOfWeek))
        })
        break
      case 'month':
        // No mês mostramos todos, já que o calendário filtrará visualmente
        break
      default:
        break
    }

    // Filtrar por pesquisa
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(apt => 
        apt.service.toLowerCase().includes(query) ||
        apt.patient?.name?.toLowerCase().includes(query) ||
        apt.patient?.email?.toLowerCase().includes(query)
      )
    }

    setFilteredAppointments(filtered)
  }

  const handleDateChange = (offset: number) => {
    switch (viewMode) {
      case 'day':
        setSelectedDate(addDays(selectedDate, offset))
        break
      case 'week':
        setSelectedDate(addDays(selectedDate, offset * 7))
        break
      case 'month':
        // Implementar mudança de mês se necessário
        break
      default:
        break
    }
  }

  const handleAppointmentClick = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setDetailsOpen(true)
  }

  const handleStatusChange = async (newStatus: 'pending' | 'confirmed' | 'completed' | 'cancelled') => {
    if (!selectedAppointment) return

    setIsUpdating(true)
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', selectedAppointment.id)

      if (error) {
        throw new Error(error.message)
      }

      // Atualizar no estado local
      setAppointments(prev => prev.map(apt => 
        apt.id === selectedAppointment.id ? { ...apt, status: newStatus } : apt
      ))
      
      setSelectedAppointment(prev => prev ? { ...prev, status: newStatus } : null)
      
      toast.success(`Agendamento ${getStatusText(newStatus).toLowerCase()} com sucesso`)

    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error)
      toast.error('Erro ao atualizar status do agendamento')
    } finally {
      setIsUpdating(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-amber-100 text-amber-800'
      case 'confirmed': return 'bg-green-100 text-green-800'
      case 'completed': return 'bg-blue-100 text-blue-800'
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
      default: return 'Desconhecido'
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Salão não encontrado</h1>
        <p className="text-gray-600 mb-6">O salão especificado não existe ou você não tem acesso.</p>
        <Button
          onClick={() => router.push('/admin')}
          className="bg-pink-600 hover:bg-pink-700"
        >
          Voltar para o login
        </Button>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <AlertCircle className="h-16 w-16 text-amber-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Perfil não encontrado</h1>
        <p className="text-gray-600 mb-6">Seu perfil não está configurado corretamente.</p>
        <Button
          onClick={() => signOut().then(() => router.push(`/admin/${tenantSlug}/login`))}
          className="bg-pink-600 hover:bg-pink-700"
        >
          Fazer login novamente
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">Dashboard Administrativo - {tenant.name}</h1>
        <p className="text-gray-600">Painel de controle para gerenciar agendamentos e configurações.</p>
        
        <div className="mt-8">
          <Button onClick={() => signOut()} variant="outline">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>
    </div>
  )
}