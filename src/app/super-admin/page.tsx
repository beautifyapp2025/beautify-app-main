"use client"

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { 
  Plus, 
  Building2, 
  Users, 
  Settings, 
  Trash2, 
  Edit,
  Save,
  X,
  User,
  Mail,
  Phone,
  MapPin,
  Palette,
  Globe,
  Calendar,
  RefreshCw,
  Clock,
  CheckCircle
} from 'lucide-react'

interface Tenant {
  id: string
  name: string
  subdomain: string
  contact_email: string
  contact_phone: string
  address: string
  logo?: string
  primary_color: string
  secondary_color: string
  plan: string
  active: boolean
  created_at: string
  settings?: {
    working_hours?: {
      [key: string]: {
        enabled: boolean
        start: string
        end: string
      }
    }
    services?: Array<{
      name: string
      duration: number
      price: number
      description: string
    }>
  }
}

interface Employee {
  id: string
  name: string
  role: string
  clinic_id: string
  is_active: boolean
  created_at: string
}

const DAYS_OF_WEEK = [
  { key: 'monday', label: 'Segunda-feira' },
  { key: 'tuesday', label: 'Terça-feira' },
  { key: 'wednesday', label: 'Quarta-feira' },
  { key: 'thursday', label: 'Quinta-feira' },
  { key: 'friday', label: 'Sexta-feira' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' }
]

export default function SuperAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [currentView, setCurrentView] = useState<'tenants' | 'employees' | 'settings'>('tenants')
  const [showTenantForm, setShowTenantForm] = useState(false)
  const [showEmployeeForm, setShowEmployeeForm] = useState(false)
  const [selectedTenantForSettings, setSelectedTenantForSettings] = useState<string>('')

  // Form states
  const [tenantForm, setTenantForm] = useState({
    name: '',
    subdomain: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    primary_color: '#ec4899',
    secondary_color: '#8b5cf6'
  })

  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    role: 'professional',
    clinic_id: '',
    specialty: ''
  })

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    working_hours: {
      monday: { enabled: true, start: '08:00', end: '18:00' },
      tuesday: { enabled: true, start: '08:00', end: '18:00' },
      wednesday: { enabled: true, start: '08:00', end: '18:00' },
      thursday: { enabled: true, start: '08:00', end: '18:00' },
      friday: { enabled: true, start: '08:00', end: '18:00' },
      saturday: { enabled: true, start: '08:00', end: '16:00' },
      sunday: { enabled: false, start: '08:00', end: '16:00' }
    },
    services: [
      { name: 'Corte Feminino', duration: 60, price: 50, description: 'Corte e finalização' },
      { name: 'Corte Masculino', duration: 30, price: 25, description: 'Corte tradicional' },
      { name: 'Coloração', duration: 120, price: 80, description: 'Coloração completa' },
      { name: 'Escova', duration: 45, price: 35, description: 'Escova e finalização' }
    ]
  })

  useEffect(() => {
    loadTenants()
    loadEmployees()
  }, [])

  const loadTenants = async () => {
    try {
      console.log('🏢 Carregando tenants...')
      
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('❌ Erro ao carregar tenants:', error)
        toast.error('Erro ao carregar salões: ' + error.message)
        return
      }

      console.log('✅ Tenants carregados:', data)
      setTenants(data || [])
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar tenants:', error)
      toast.error('Erro inesperado ao carregar salões')
    }
  }

  const loadEmployees = async () => {
    try {
      console.log('👥 Carregando funcionários...')
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('❌ Erro ao carregar funcionários:', error)
        toast.error('Erro ao carregar funcionários: ' + error.message)
        return
      }

      console.log('✅ Funcionários carregados:', data)
      setEmployees(data || [])
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar funcionários:', error)
      toast.error('Erro inesperado ao carregar funcionários')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTenant = async () => {
    if (!tenantForm.name || !tenantForm.subdomain || !tenantForm.contact_email) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    try {
      console.log('🏢 ===== CRIANDO TENANT =====')
      console.log('📝 Dados:', tenantForm)

      const tenantData = {
        name: tenantForm.name.trim(),
        subdomain: tenantForm.subdomain.toLowerCase().trim(),
        contact_email: tenantForm.contact_email.trim(),
        contact_phone: tenantForm.contact_phone?.trim() || null,
        address: tenantForm.address?.trim() || null,
        primary_color: tenantForm.primary_color,
        secondary_color: tenantForm.secondary_color,
        plan: 'basic',
        active: true,
        settings: {
          working_hours: settingsForm.working_hours,
          services: settingsForm.services
        }
      }

      console.log('📤 Inserindo tenant:', tenantData)

      const { data, error } = await supabase
        .from('tenants')
        .insert([tenantData])
        .select()
        .single()

      if (error) {
        console.error('❌ Erro ao criar tenant:', error)
        toast.error('Erro ao criar salão: ' + error.message)
        return
      }

      console.log('✅ Tenant criado com sucesso:', data)
      toast.success(`Salão "${data.name}" criado com sucesso!`)
      
      // Reset form
      setTenantForm({
        name: '',
        subdomain: '',
        contact_email: '',
        contact_phone: '',
        address: '',
        primary_color: '#ec4899',
        secondary_color: '#8b5cf6'
      })
      
      setShowTenantForm(false)
      loadTenants()

    } catch (error) {
      console.error('❌ Erro inesperado ao criar tenant:', error)
      toast.error('Erro inesperado ao criar salão')
    }
  }

  const handleCreateEmployee = async () => {
    if (!employeeForm.name || !employeeForm.clinic_id) {
      toast.error('Preencha todos os campos obrigatórios (Nome e Salão)')
      return
    }

    try {
      console.log('👥 ===== CRIANDO FUNCIONÁRIO =====')
      console.log('📝 Dados do formulário:', employeeForm)

      // Verificar se o salão existe
      const { data: tenantExists, error: tenantError } = await supabase
        .from('tenants')
        .select('id, name')
        .eq('id', employeeForm.clinic_id)
        .single()

      if (tenantError || !tenantExists) {
        console.error('❌ Salão não encontrado:', tenantError)
        toast.error('Salão selecionado não encontrado')
        return
      }

      console.log('✅ Salão encontrado:', tenantExists.name)

      // Gerar ID único para o funcionário
      const employeeId = crypto.randomUUID()
      console.log('🆔 ID gerado para funcionário:', employeeId)

      // Dados do funcionário (sem foreign key constraints)
      const employeeData = {
        id: employeeId,
        name: employeeForm.name.trim(),
        role: employeeForm.role,
        clinic_id: employeeForm.clinic_id,
        is_active: true
      }

      console.log('📤 Inserindo funcionário:', employeeData)

      // Inserir funcionário diretamente na tabela profiles
      const { data, error } = await supabase
        .from('profiles')
        .insert([employeeData])
        .select()
        .single()

      if (error) {
        console.error('❌ Erro ao criar funcionário:', error)
        console.error('❌ Detalhes:', error.message, error.details, error.hint)
        toast.error('Erro ao criar funcionário: ' + error.message)
        return
      }

      console.log('✅ Funcionário criado com sucesso:', data)
      toast.success(`Funcionário "${data.name}" criado no salão "${tenantExists.name}"!`)
      
      // Reset form
      setEmployeeForm({
        name: '',
        email: '',
        role: 'professional',
        clinic_id: '',
        specialty: ''
      })
      
      setShowEmployeeForm(false)
      loadEmployees()

    } catch (error) {
      console.error('❌ Erro inesperado ao criar funcionário:', error)
      toast.error('Erro inesperado ao criar funcionário: ' + (error as Error).message)
    }
  }

  const handleUpdateTenantSettings = async () => {
    if (!selectedTenantForSettings) {
      toast.error('Selecione um salão para configurar')
      return
    }

    try {
      console.log('⚙️ Atualizando configurações do tenant:', selectedTenantForSettings)

      const { data, error } = await supabase
        .from('tenants')
        .update({
          settings: {
            working_hours: settingsForm.working_hours,
            services: settingsForm.services
          }
        })
        .eq('id', selectedTenantForSettings)
        .select()
        .single()

      if (error) {
        console.error('❌ Erro ao atualizar configurações:', error)
        toast.error('Erro ao atualizar configurações: ' + error.message)
        return
      }

      console.log('✅ Configurações atualizadas:', data)
      toast.success('Configurações atualizadas com sucesso!')
      loadTenants()

    } catch (error) {
      console.error('❌ Erro inesperado ao atualizar configurações:', error)
      toast.error('Erro inesperado ao atualizar configurações')
    }
  }

  const handleDeleteTenant = async (tenantId: string) => {
    if (!confirm('Tem certeza que deseja excluir este salão? Todos os funcionários associados também serão removidos.')) return

    try {
      console.log('🗑️ Deletando tenant:', tenantId)

      // Primeiro, deletar funcionários associados
      const { error: employeesError } = await supabase
        .from('profiles')
        .delete()
        .eq('clinic_id', tenantId)

      if (employeesError) {
        console.error('⚠️ Erro ao deletar funcionários:', employeesError)
        // Continuar mesmo com erro nos funcionários
      }

      // Deletar o tenant
      const { error } = await supabase
        .from('tenants')
        .delete()
        .eq('id', tenantId)

      if (error) {
        console.error('❌ Erro ao deletar tenant:', error)
        toast.error('Erro ao deletar salão: ' + error.message)
        return
      }

      console.log('✅ Tenant deletado')
      toast.success('Salão e funcionários deletados com sucesso!')
      loadTenants()
      loadEmployees()

    } catch (error) {
      console.error('❌ Erro inesperado ao deletar tenant:', error)
      toast.error('Erro inesperado ao deletar salão')
    }
  }

  const handleDeleteEmployee = async (employeeId: string) => {
    if (!confirm('Tem certeza que deseja excluir este funcionário?')) return

    try {
      console.log('🗑️ Deletando funcionário:', employeeId)

      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', employeeId)

      if (error) {
        console.error('❌ Erro ao deletar funcionário:', error)
        toast.error('Erro ao deletar funcionário: ' + error.message)
        return
      }

      console.log('✅ Funcionário deletado')
      toast.success('Funcionário deletado com sucesso!')
      loadEmployees()

    } catch (error) {
      console.error('❌ Erro inesperado ao deletar funcionário:', error)
      toast.error('Erro inesperado ao deletar funcionário')
    }
  }

  const getTenantName = (clinicId: string) => {
    const tenant = tenants.find(t => t.id === clinicId)
    return tenant?.name || 'Salão não encontrado'
  }

  const loadTenantSettings = (tenantId: string) => {
    const tenant = tenants.find(t => t.id === tenantId)
    if (tenant?.settings) {
      setSettingsForm({
        working_hours: tenant.settings.working_hours || settingsForm.working_hours,
        services: tenant.settings.services || settingsForm.services
      })
    }
    setSelectedTenantForSettings(tenantId)
    setCurrentView('settings')
  }

  const addService = () => {
    setSettingsForm({
      ...settingsForm,
      services: [
        ...settingsForm.services,
        { name: '', duration: 60, price: 0, description: '' }
      ]
    })
  }

  const removeService = (index: number) => {
    setSettingsForm({
      ...settingsForm,
      services: settingsForm.services.filter((_, i) => i !== index)
    })
  }

  const updateService = (index: number, field: string, value: any) => {
    const updatedServices = [...settingsForm.services]
    updatedServices[index] = { ...updatedServices[index], [field]: value }
    setSettingsForm({ ...settingsForm, services: updatedServices })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Super Admin</h1>
              <p className="text-gray-600">Gerenciar salões, funcionários e configurações</p>
            </div>
            
            <div className="flex space-x-4">
              <Button
                variant={currentView === 'tenants' ? 'default' : 'outline'}
                onClick={() => setCurrentView('tenants')}
                className="flex items-center"
              >
                <Building2 className="h-4 w-4 mr-2" />
                Salões ({tenants.length})
              </Button>
              
              <Button
                variant={currentView === 'employees' ? 'default' : 'outline'}
                onClick={() => setCurrentView('employees')}
                className="flex items-center"
              >
                <Users className="h-4 w-4 mr-2" />
                Funcionários ({employees.length})
              </Button>

              <Button
                variant={currentView === 'settings' ? 'default' : 'outline'}
                onClick={() => setCurrentView('settings')}
                className="flex items-center"
              >
                <Settings className="h-4 w-4 mr-2" />
                Configurações
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'tenants' && (
          <div className="space-y-6">
            {/* Tenants Header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Salões</h2>
                <p className="text-gray-600">Gerenciar salões de beleza</p>
              </div>
              
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={loadTenants}
                  className="flex items-center"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Atualizar
                </Button>
                
                <Button
                  onClick={() => setShowTenantForm(true)}
                  className="flex items-center"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Salão
                </Button>
              </div>
            </div>

            {/* Tenant Form */}
            {showTenantForm && (
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Criar Novo Salão</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowTenantForm(false)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Nome do Salão *</Label>
                      <Input
                        id="name"
                        value={tenantForm.name}
                        onChange={(e) => setTenantForm({...tenantForm, name: e.target.value})}
                        placeholder="Ex: Salão Beleza Total"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="subdomain">Subdomínio *</Label>
                      <Input
                        id="subdomain"
                        value={tenantForm.subdomain}
                        onChange={(e) => setTenantForm({...tenantForm, subdomain: e.target.value.toLowerCase()})}
                        placeholder="Ex: beleza-total"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="contact_email">Email de Contato *</Label>
                      <Input
                        id="contact_email"
                        type="email"
                        value={tenantForm.contact_email}
                        onChange={(e) => setTenantForm({...tenantForm, contact_email: e.target.value})}
                        placeholder="contato@salao.com"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="contact_phone">Telefone</Label>
                      <Input
                        id="contact_phone"
                        value={tenantForm.contact_phone}
                        onChange={(e) => setTenantForm({...tenantForm, contact_phone: e.target.value})}
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="primary_color">Cor Primária</Label>
                      <Input
                        id="primary_color"
                        type="color"
                        value={tenantForm.primary_color}
                        onChange={(e) => setTenantForm({...tenantForm, primary_color: e.target.value})}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="secondary_color">Cor Secundária</Label>
                      <Input
                        id="secondary_color"
                        type="color"
                        value={tenantForm.secondary_color}
                        onChange={(e) => setTenantForm({...tenantForm, secondary_color: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="address">Endereço</Label>
                    <Textarea
                      id="address"
                      value={tenantForm.address}
                      onChange={(e) => setTenantForm({...tenantForm, address: e.target.value})}
                      placeholder="Rua, número, bairro, cidade"
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-3">
                    <Button
                      variant="outline"
                      onClick={() => setShowTenantForm(false)}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleCreateTenant}>
                      <Save className="h-4 w-4 mr-2" />
                      Criar Salão
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tenants List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tenants.map((tenant) => (
                <Card key={tenant.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{tenant.name}</h3>
                        <p className="text-sm text-gray-500">@{tenant.subdomain}</p>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => loadTenantSettings(tenant.id)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTenant(tenant.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        {tenant.contact_email}
                      </div>
                      
                      {tenant.contact_phone && (
                        <div className="flex items-center text-gray-600">
                          <Phone className="h-4 w-4 mr-2" />
                          {tenant.contact_phone}
                        </div>
                      )}
                      
                      {tenant.address && (
                        <div className="flex items-center text-gray-600">
                          <MapPin className="h-4 w-4 mr-2" />
                          {tenant.address}
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: tenant.primary_color }}
                          />
                          <div 
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: tenant.secondary_color }}
                          />
                        </div>
                        
                        <Badge variant={tenant.active ? 'default' : 'secondary'}>
                          {tenant.active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {tenants.length === 0 && (
              <div className="text-center py-12">
                <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum salão cadastrado</h3>
                <p className="text-gray-500 mb-6">Comece criando seu primeiro salão</p>
                <Button onClick={() => setShowTenantForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeiro Salão
                </Button>
              </div>
            )}
          </div>
        )}

        {currentView === 'employees' && (
          <div className="space-y-6">
            {/* Employees Header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Funcionários</h2>
                <p className="text-gray-600">Gerenciar profissionais dos salões</p>
              </div>
              
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={loadEmployees}
                  className="flex items-center"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Atualizar
                </Button>
                
                <Button
                  onClick={() => setShowEmployeeForm(true)}
                  className="flex items-center"
                  disabled={tenants.length === 0}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Funcionário
                </Button>
              </div>
            </div>

            {/* Employee Form */}
            {showEmployeeForm && (
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Criar Novo Funcionário</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowEmployeeForm(false)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="emp_name">Nome Completo *</Label>
                      <Input
                        id="emp_name"
                        value={employeeForm.name}
                        onChange={(e) => setEmployeeForm({...employeeForm, name: e.target.value})}
                        placeholder="Ex: Maria Silva"
                      />
                    
                    </div>
                    
                    <div>
                      <Label htmlFor="emp_email">Email (opcional)</Label>
                      <Input
                        id="emp_email"
                        type="email"
                        value={employeeForm.email}
                        onChange={(e) => setEmployeeForm({...employeeForm, email: e.target.value})}
                        placeholder="maria@salao.com"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="emp_role">Função</Label>
                      <select
                        id="emp_role"
                        value={employeeForm.role}
                        onChange={(e) => setEmployeeForm({...employeeForm, role: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="professional">Profissional</option>
                        <option value="admin">Administrador</option>
                        <option value="receptionist">Recepcionista</option>
                      </select>
                    </div>
                    
                    <div>
                      <Label htmlFor="emp_clinic">Salão *</Label>
                      <select
                        id="emp_clinic"
                        value={employeeForm.clinic_id}
                        onChange={(e) => setEmployeeForm({...employeeForm, clinic_id: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Selecione um salão</option>
                        {tenants.map((tenant) => (
                          <option key={tenant.id} value={tenant.id}>
                            {tenant.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="emp_specialty">Especialidade (opcional)</Label>
                      <Input
                        id="emp_specialty"
                        value={employeeForm.specialty}
                        onChange={(e) => setEmployeeForm({...employeeForm, specialty: e.target.value})}
                        placeholder="Ex: Corte, Coloração, Manicure"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3">
                    <Button
                      variant="outline"
                      onClick={() => setShowEmployeeForm(false)}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleCreateEmployee}>
                      <Save className="h-4 w-4 mr-2" />
                      Criar Funcionário
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Employees List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {employees.map((employee) => (
                <Card key={employee.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{employee.name}</h3>
                        <p className="text-sm text-gray-500 capitalize">{employee.role}</p>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteEmployee(employee.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-600">
                        <Building2 className="h-4 w-4 mr-2" />
                        {getTenantName(employee.clinic_id)}
                      </div>
                      
                      <div className="flex items-center text-gray-600">
                        <Calendar className="h-4 w-4 mr-2" />
                        {new Date(employee.created_at).toLocaleDateString('pt-BR')}
                      </div>
                      
                      <div className="flex items-center justify-between pt-2">
                        <Badge variant={employee.is_active ? 'default' : 'secondary'}>
                          {employee.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                        
                        <Badge variant="outline">
                          ID: {employee.id.slice(0, 8)}...
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {employees.length === 0 && (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum funcionário cadastrado</h3>
                <p className="text-gray-500 mb-6">
                  {tenants.length === 0 
                    ? 'Primeiro crie um salão, depois adicione funcionários'
                    : 'Comece adicionando funcionários aos seus salões'
                  }
                </p>
                {tenants.length > 0 && (
                  <Button onClick={() => setShowEmployeeForm(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Primeiro Funcionário
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {currentView === 'settings' && (
          <div className="space-y-6">
            {/* Settings Header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Configurações</h2>
                <p className="text-gray-600">Horários de funcionamento e serviços</p>
              </div>
              
              <div className="flex space-x-3">
                <select
                  value={selectedTenantForSettings}
                  onChange={(e) => {
                    setSelectedTenantForSettings(e.target.value)
                    if (e.target.value) {
                      loadTenantSettings(e.target.value)
                    }
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione um salão</option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
                
                <Button
                  onClick={handleUpdateTenantSettings}
                  disabled={!selectedTenantForSettings}
                  className="flex items-center"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Configurações
                </Button>
              </div>
            </div>

            {selectedTenantForSettings && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Working Hours */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Clock className="h-5 w-5 mr-2" />
                      Horários de Funcionamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {DAYS_OF_WEEK.map((day) => (
                      <div key={day.key} className="flex items-center space-x-4">
                        <div className="w-32">
                          <Label className="text-sm font-medium">{day.label}</Label>
                        </div>
                        
                        <Switch
                          checked={settingsForm.working_hours[day.key]?.enabled || false}
                          onCheckedChange={(checked) => {
                            setSettingsForm({
                              ...settingsForm,
                              working_hours: {
                                ...settingsForm.working_hours,
                                [day.key]: {
                                  ...settingsForm.working_hours[day.key],
                                  enabled: checked
                                }
                              }
                            })
                          }}
                        />
                        
                        {settingsForm.working_hours[day.key]?.enabled && (
                          <>
                            <Input
                              type="time"
                              value={settingsForm.working_hours[day.key]?.start || '08:00'}
                              onChange={(e) => {
                                setSettingsForm({
                                  ...settingsForm,
                                  working_hours: {
                                    ...settingsForm.working_hours,
                                    [day.key]: {
                                      ...settingsForm.working_hours[day.key],
                                      start: e.target.value
                                    }
                                  }
                                })
                              }}
                              className="w-24"
                            />
                            
                            <span className="text-gray-500">às</span>
                            
                            <Input
                              type="time"
                              value={settingsForm.working_hours[day.key]?.end || '18:00'}
                              onChange={(e) => {
                                setSettingsForm({
                                  ...settingsForm,
                                  working_hours: {
                                    ...settingsForm.working_hours,
                                    [day.key]: {
                                      ...settingsForm.working_hours[day.key],
                                      end: e.target.value
                                    }
                                  }
                                })
                              }}
                              className="w-24"
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Services */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle className="flex items-center">
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Serviços
                      </CardTitle>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={addService}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {settingsForm.services.map((service, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex-1 space-y-3">
                            <Input
                              placeholder="Nome do serviço"
                              value={service.name}
                              onChange={(e) => updateService(index, 'name', e.target.value)}
                            />
                            
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs">Duração (min)</Label>
                                <Input
                                  type="number"
                                  value={service.duration}
                                  onChange={(e) => updateService(index, 'duration', parseInt(e.target.value))}
                                />
                              </div>
                              
                              <div>
                                <Label className="text-xs">Preço (R$)</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={service.price}
                                  onChange={(e) => updateService(index, 'price', parseFloat(e.target.value))}
                                />
                              </div>
                            </div>
                            
                            <Input
                              placeholder="Descrição"
                              value={service.description}
                              onChange={(e) => updateService(index, 'description', e.target.value)}
                            />
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeService(index)}
                            className="text-red-600 hover:text-red-700 ml-2"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            )}

            {!selectedTenantForSettings && (
              <div className="text-center py-12">
                <Settings className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Selecione um salão</h3>
                <p className="text-gray-500">Escolha um salão para configurar horários e serviços</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}