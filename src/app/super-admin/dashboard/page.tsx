"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { Plus, Building2, Users, Calendar, Settings, Eye, LogOut, ArrowLeft, ArrowRight, Check, Edit, Upload, Trash2, Clock } from 'lucide-react'

interface Tenant {
  id: string
  name: string
  subdomain: string
  contact_email: string
  contact_phone: string | null
  address: string | null
  primary_color: string
  secondary_color: string
  plan: 'basic' | 'premium' | 'enterprise'
  active: boolean
  created_at: string
  subscription_status: string
  logo?: string | null
  settings?: any
}

interface Employee {
  id?: string
  name: string
  role: 'admin' | 'secretary' | 'professional'
  email: string
  password: string
  confirmPassword: string
  specialty?: string
  existing?: boolean
}

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

interface Unit {
  id: string
  name: string
  address: string
  description?: string
}

interface WorkingHours {
  [key: string]: {
    enabled: boolean
    start: string
    end: string
  }
}

export default function SuperAdminDashboard() {
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [isCreating, setIsCreating] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null)
  
  // Form state - Etapa 1: Informações básicas
  const [basicInfo, setBasicInfo] = useState({
    name: '',
    subdomain: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    primary_color: '#ec4899',
    secondary_color: '#8b5cf6',
    plan: 'basic' as 'basic' | 'premium' | 'enterprise',
    logo: null as File | null
  })

  // Form state - Etapa 2: Estrutura
  const [structure, setStructure] = useState({
    units: [] as Unit[],
    chairs: 2,
    description: '',
    workingHours: {
      monday: { enabled: true, start: '08:00', end: '18:00' },
      tuesday: { enabled: true, start: '08:00', end: '18:00' },
      wednesday: { enabled: true, start: '08:00', end: '18:00' },
      thursday: { enabled: true, start: '08:00', end: '18:00' },
      friday: { enabled: true, start: '08:00', end: '18:00' },
      saturday: { enabled: true, start: '08:00', end: '16:00' },
      sunday: { enabled: false, start: '08:00', end: '18:00' }
    } as WorkingHours
  })

  // Form state - Etapa 3: Serviços
  const [services, setServices] = useState<Service[]>([
    { name: 'Corte Feminino', duration: 60, price: 50, description: 'Corte e finalização' },
    { name: 'Corte Masculino', duration: 30, price: 25, description: 'Corte tradicional' }
  ])

  // Form state - Etapa 4: Funcionários
  const [employees, setEmployees] = useState<Employee[]>([
    { name: '', role: 'admin', email: '', password: '', confirmPassword: '', specialty: '' }
  ])

  useEffect(() => {
    loadTenants()
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('super_admin_logged_in')
    localStorage.removeItem('super_admin_email')
    toast.success('Logout realizado com sucesso!')
    router.push('/admin-login')
  }

  const loadTenants = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Erro ao carregar salões:', error)
        toast.error('Erro ao carregar salões')
      } else {
        setTenants(data || [])
      }
    } catch (error) {
      console.error('Erro ao carregar salões:', error)
      toast.error('Erro inesperado ao carregar salões')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setCurrentStep(1)
    setBasicInfo({
      name: '',
      subdomain: '',
      contact_email: '',
      contact_phone: '',
      address: '',
      primary_color: '#ec4899',
      secondary_color: '#8b5cf6',
      plan: 'basic',
      logo: null
    })
    setStructure({
      units: [{ id: '1', name: 'Unidade Principal', address: '', description: '' }],
      chairs: 2,
      description: '',
      workingHours: {
        monday: { enabled: true, start: '08:00', end: '18:00' },
        tuesday: { enabled: true, start: '08:00', end: '18:00' },
        wednesday: { enabled: true, start: '08:00', end: '18:00' },
        thursday: { enabled: true, start: '08:00', end: '18:00' },
        friday: { enabled: true, start: '08:00', end: '18:00' },
        saturday: { enabled: true, start: '08:00', end: '16:00' },
        sunday: { enabled: false, start: '08:00', end: '18:00' }
      }
    })
    setServices([
      { name: 'Corte Feminino', duration: 60, price: 50, description: 'Corte e finalização' },
      { name: 'Corte Masculino', duration: 30, price: 25, description: 'Corte tradicional' }
    ])
    setEmployees([
      { name: '', role: 'admin', email: '', password: '', confirmPassword: '', specialty: '' }
    ])
  }

  const closeCreateDialog = () => {
    setCreateDialogOpen(false)
    setIsCreating(false)
    resetForm()
  }

  const openEditDialog = (tenant: Tenant) => {
    console.log('🚀 Editando tenant:', tenant.name)
    
    setEditingTenant(tenant)
    setBasicInfo({
      name: tenant.name,
      subdomain: tenant.subdomain,
      contact_email: tenant.contact_email,
      contact_phone: tenant.contact_phone || '',
      address: tenant.address || '',
      primary_color: tenant.primary_color,
      secondary_color: tenant.secondary_color,
      plan: tenant.plan,
      logo: null
    })
    
    // Carregar unidades existentes ou criar padrão
    const existingUnits = tenant.settings?.structure?.units
    if (Array.isArray(existingUnits) && existingUnits.length > 0) {
      setStructure({
        units: existingUnits,
        chairs: tenant.settings?.structure?.chairs || 2,
        description: tenant.settings?.structure?.description || '',
        workingHours: tenant.settings?.structure?.workingHours || {
          monday: { enabled: true, start: '08:00', end: '18:00' },
          tuesday: { enabled: true, start: '08:00', end: '18:00' },
          wednesday: { enabled: true, start: '08:00', end: '18:00' },
          thursday: { enabled: true, start: '08:00', end: '18:00' },
          friday: { enabled: true, start: '08:00', end: '18:00' },
          saturday: { enabled: true, start: '08:00', end: '16:00' },
          sunday: { enabled: false, start: '08:00', end: '18:00' }
        }
      })
    } else {
      setStructure({
        units: [{ id: '1', name: 'Unidade Principal', address: tenant.address || '', description: '' }],
        chairs: tenant.settings?.structure?.chairs || 2,
        description: tenant.settings?.structure?.description || '',
        workingHours: tenant.settings?.structure?.workingHours || {
          monday: { enabled: true, start: '08:00', end: '18:00' },
          tuesday: { enabled: true, start: '08:00', end: '18:00' },
          wednesday: { enabled: true, start: '08:00', end: '18:00' },
          thursday: { enabled: true, start: '08:00', end: '18:00' },
          friday: { enabled: true, start: '08:00', end: '18:00' },
          saturday: { enabled: true, start: '08:00', end: '16:00' },
          sunday: { enabled: false, start: '08:00', end: '18:00' }
        }
      })
    }
    
    setServices(tenant.settings?.services || [])
    
    // Carregar funcionários existentes do banco de dados
    loadExistingEmployees(tenant.id)
    
    setCurrentStep(1)
    setEditDialogOpen(true)
  }

  // Carregar funcionários existentes do banco
  const loadExistingEmployees = async (tenantId: string) => {
    try {
      console.log('👥 Carregando funcionários existentes do tenant:', tenantId)
      
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, name, role, is_active')
        .eq('clinic_id', tenantId)
        .in('role', ['admin', 'professional', 'secretary'])

      if (error) {
        console.error('❌ Erro ao carregar funcionários:', error)
        setEmployees([{ name: '', role: 'admin', email: '', password: '', confirmPassword: '', specialty: '' }])
        return
      }

      console.log('📊 Funcionários encontrados:', profiles?.length || 0)

      if (profiles && profiles.length > 0) {
        const employeesData = profiles.map(profile => ({
          id: profile.id,
          name: profile.name,
          role: profile.role as 'admin' | 'secretary' | 'professional',
          email: '', // Email será carregado separadamente se necessário
          password: '',
          confirmPassword: '',
          specialty: '',
          existing: true
        }))

        setEmployees(employeesData)
      } else {
        setEmployees([{ name: '', role: 'admin', email: '', password: '', confirmPassword: '', specialty: '' }])
      }

    } catch (error) {
      console.error('❌ Erro inesperado ao carregar funcionários:', error)
      setEmployees([{ name: '', role: 'admin', email: '', password: '', confirmPassword: '', specialty: '' }])
    }
  }

  const validateStep4 = () => {
    console.log('🔍 Validando etapa 4:', employees)
    
    // Para edição, não exigir funcionários
    if (editingTenant) {
      console.log('✅ Modo edição - validação flexível')
      return true
    }

    const adminExists = employees.some(emp => emp.role === 'admin' && emp.name.trim() && emp.email.trim())
    if (!adminExists) {
      toast.error('É necessário ter pelo menos um administrador com dados completos')
      return false
    }

    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i]
      
      // Pular funcionários vazios
      if (!emp.name.trim() && !emp.email.trim() && !emp.password.trim()) {
        continue
      }
      
      if (!emp.name.trim()) {
        toast.error(`Nome do funcionário ${i + 1} é obrigatório`)
        return false
      }
      
      if (!emp.email.trim()) {
        toast.error(`Email do funcionário ${i + 1} é obrigatório`)
        return false
      }
      
      // Para funcionários existentes, senha não é obrigatória
      if (!emp.existing && !emp.password.trim()) {
        toast.error(`Senha do funcionário ${i + 1} é obrigatória`)
        return false
      }
      
      if (!emp.existing && !emp.confirmPassword.trim()) {
        toast.error(`Confirmação de senha do funcionário ${i + 1} é obrigatória`)
        return false
      }
      
      if (!emp.existing && emp.password !== emp.confirmPassword) {
        toast.error(`As senhas do funcionário ${emp.name} não coincidem`)
        return false
      }
      
      // Validar formato do email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (emp.email.trim() && !emailRegex.test(emp.email)) {
        toast.error(`Email do funcionário ${emp.name} é inválido`)
        return false
      }
    }
    
    console.log('✅ Etapa 4 validada com sucesso')
    return true
  }

  const validateStep1 = () => {
    if (!basicInfo.name.trim()) {
      toast.error('Nome do salão é obrigatório')
      return false
    }
    
    if (!basicInfo.subdomain.trim()) {
      toast.error('Subdomínio é obrigatório')
      return false
    }
    
    if (!basicInfo.contact_email.trim()) {
      toast.error('Email de contato é obrigatório')
      return false
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(basicInfo.contact_email)) {
      toast.error('Email de contato inválido')
      return false
    }
    
    const subdomainRegex = /^[a-z0-9-]+$/
    if (!subdomainRegex.test(basicInfo.subdomain.toLowerCase())) {
      toast.error('Subdomínio deve conter apenas letras, números e hífen')
      return false
    }
    
    return true
  }

  const validateStep2 = () => {
    if (structure.units.length === 0) {
      toast.error('É necessário ter pelo menos uma unidade')
      return false
    }
    
    for (let i = 0; i < structure.units.length; i++) {
      const unit = structure.units[i]
      if (!unit.name.trim()) {
        toast.error(`Nome da unidade ${i + 1} é obrigatório`)
        return false
      }
    }
    
    return true
  }

  // FUNÇÕES PARA GERENCIAR UNIDADES
  const addUnit = () => {
    const newUnit: Unit = {
      id: Date.now().toString(),
      name: `Unidade ${structure.units.length + 1}`,
      address: '',
      description: ''
    
    }
    setStructure({
      ...structure,
      units: [...structure.units, newUnit]
    })
  }

  const removeUnit = (index: number) => {
    if (structure.units.length > 1) {
      const newUnits = structure.units.filter((_, i) => i !== index)
      setStructure({
        ...structure,
        units: newUnits
      })
    }
  }

  const updateUnit = (index: number, field: keyof Unit, value: string) => {
    const newUnits = [...structure.units]
    newUnits[index] = { ...newUnits[index], [field]: value }
    setStructure({
      ...structure,
      units: newUnits
    })
  }

  // FUNÇÕES PARA GERENCIAR HORÁRIOS DE FUNCIONAMENTO
  const updateWorkingHours = (day: string, field: 'enabled' | 'start' | 'end', value: boolean | string) => {
    setStructure({
      ...structure,
      workingHours: {
        ...structure.workingHours,
        [day]: {
          ...structure.workingHours[day],
          [field]: value
        }
      }
    })
  }

  const getDayName = (day: string) => {
    const days = {
      monday: 'Segunda-feira',
      tuesday: 'Terça-feira',
      wednesday: 'Quarta-feira',
      thursday: 'Quinta-feira',
      friday: 'Sexta-feira',
      saturday: 'Sábado',
      sunday: 'Domingo'
    }
    return days[day as keyof typeof days] || day
  }

  // 🔧 FUNÇÃO CORRIGIDA PARA CRIAR TENANT
  const createTenant = async () => {
    console.log('🚀 Iniciando criação de tenant...')
    
    if (!validateStep4()) {
      console.log('❌ Validação da etapa 4 falhou')
      return
    }

    setIsCreating(true)
    
    try {
      console.log('🔄 ===== CRIANDO NOVO SALÃO COM FUNCIONÁRIOS =====')

      // 🔧 CORREÇÃO: Preparar dados dos funcionários para salvar no settings
      const validEmployees = employees.filter(emp => emp.name.trim() && emp.email.trim())
      const employeesForSettings = validEmployees.map(emp => ({
        id: emp.id || `temp_${Date.now()}_${Math.random()}`,
        name: emp.name.trim(),
        role: emp.role,
        email: emp.email.trim(),
        specialty: emp.specialty?.trim() || null,
        existing: emp.existing || false
      }))

      console.log('👥 Funcionários para settings:', employeesForSettings)

      const tenantData = {
        basicInfo: {
          ...basicInfo,
          subdomain: basicInfo.subdomain.toLowerCase().trim()
        },
        structure,
        services,
        employees: employeesForSettings // 🔧 IMPORTANTE: Incluir funcionários nos settings
      }

      console.log('📤 Criando tenant...')
      const tenantResponse = await fetch('/api/admin/create-tenant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tenantData)
      })

      const tenantResult = await tenantResponse.json()

      if (!tenantResponse.ok) {
        throw new Error(tenantResult.error || 'Erro ao criar salão')
      }

      console.log('✅ Tenant criado:', tenantResult.tenant.id)

      // Criar funcionários no sistema de autenticação
      console.log('👥 Criando funcionários com autenticação...')
      const validEmployeesForAuth = employees.filter(emp => emp.name.trim() && emp.email.trim() && emp.password.trim())
      
      for (const employee of validEmployeesForAuth) {
        try {
          console.log(`👤 Criando funcionário: ${employee.name}`)
          
          const employeeResponse = await fetch('/api/admin/add-employee-to-tenant', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              tenantId: tenantResult.tenant.id,
              email: employee.email.trim(),
              password: employee.password.trim(),
              name: employee.name.trim(),
              role: employee.role,
              specialty: employee.specialty?.trim() || null
            })
          })

          const employeeResult = await employeeResponse.json()

          if (employeeResponse.ok) {
            console.log(`✅ Funcionário criado: ${employee.name}`)
          } else {
            console.error(`❌ Erro ao criar funcionário ${employee.name}:`, employeeResult.error)
            toast.error(`Erro ao criar funcionário ${employee.name}: ${employeeResult.error}`)
          }

        } catch (error) {
          console.error(`❌ Erro inesperado ao criar funcionário ${employee.name}:`, error)
          toast.error(`Erro ao criar funcionário ${employee.name}`)
        }
      }

      console.log('✅ Salão e funcionários criados com sucesso!')
      toast.success('Salão criado com sucesso! Funcionários podem fazer login agora.')
      
      closeCreateDialog()
      await loadTenants()

    } catch (error) {
      console.error('❌ Erro ao criar salão:', error)
      toast.error('Erro ao criar salão: ' + (error as Error).message)
    } finally {
      setIsCreating(false)
    }
  }

  // 🔧 FUNÇÃO CORRIGIDA PARA ATUALIZAR TENANT
  const updateTenant = async () => {
    if (!editingTenant) return

    setIsCreating(true)
    
    try {
      console.log('🔄 Atualizando tenant:', editingTenant.name)

      // 🔧 CORREÇÃO: Preparar dados dos funcionários para salvar no settings
      const validEmployees = employees.filter(emp => emp.name.trim())
      const employeesForSettings = validEmployees.map(emp => ({
        id: emp.id || `temp_${Date.now()}_${Math.random()}`,
        name: emp.name.trim(),
        role: emp.role,
        email: emp.email.trim() || '',
        specialty: emp.specialty?.trim() || null,
        existing: emp.existing || false
      }))

      console.log('👥 Funcionários para settings (atualização):', employeesForSettings)

      const updateData = {
        tenantId: editingTenant.id,
        basicInfo,
        structure,
        services,
        employees: employeesForSettings // 🔧 IMPORTANTE: Incluir funcionários nos settings
      }

      console.log('📤 Enviando dados de atualização...')

      const response = await fetch('/api/admin/update-tenant', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao atualizar salão')
      }

      console.log('✅ Tenant atualizado com sucesso')
      toast.success('Salão atualizado com sucesso!')
      setEditDialogOpen(false)
      setEditingTenant(null)
      resetForm()
      await loadTenants()

    } catch (error) {
      console.error('❌ Erro ao atualizar tenant:', error)
      toast.error('Erro ao atualizar salão: ' + (error as Error).message)
    } finally {
      setIsCreating(false)
    }
  }

  // 🗑️ FUNÇÃO CORRIGIDA PARA REMOVER FUNCIONÁRIO
  const removeEmployee = async (index: number) => {
    const employee = employees[index]
    
    // Se é funcionário existente, remover do banco
    if (employee.existing && employee.id && editingTenant) {
      try {
        console.log('🗑️ Removendo funcionário do banco:', employee.name)
        
        const response = await fetch('/api/admin/remove-employee', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            employeeId: employee.id,
            tenantId: editingTenant.id
          })
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Erro ao remover funcionário')
        }

        console.log('✅ Funcionário removido do banco')
        toast.success(`${employee.name} foi removido do salão`)
        
        // Remover da lista local
        setEmployees(employees.filter((_, i) => i !== index))

      } catch (error) {
        console.error('❌ Erro ao remover funcionário:', error)
        toast.error('Erro ao remover funcionário: ' + (error as Error).message)
      }
    } else {
      // Funcionário novo, apenas remover da lista
      if (employees.length > 1) {
        setEmployees(employees.filter((_, i) => i !== index))
      }
    }
  }

  const addEmployee = () => {
    setEmployees([...employees, { name: '', role: 'professional', email: '', password: '', confirmPassword: '', specialty: '' }])
  }

  const updateEmployee = (index: number, field: keyof Employee, value: string) => {
    const updated = [...employees]
    updated[index] = { ...updated[index], [field]: value }
    setEmployees(updated)
  }

  const addService = () => {
    setServices([...services, { name: '', duration: 30, price: 0, description: '' }])
  }

  const removeService = (index: number) => {
    if (services.length > 1) {
      setServices(services.filter((_, i) => i !== index))
    }
  }

  const updateService = (index: number, field: keyof Service, value: string | number) => {
    const updated = [...services]
    updated[index] = { ...updated[index], [field]: value }
    setServices(updated)
  }

  const toggleTenantStatus = async (tenantId: string, currentStatus: boolean) => {
    try {
      const response = await fetch('/api/admin/toggle-tenant-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tenantId, active: !currentStatus })
      })

      if (!response.ok) {
        throw new Error('Erro ao alterar status')
      }

      toast.success(`Salão ${!currentStatus ? 'ativado' : 'desativado'} com sucesso!`)
      loadTenants()
    } catch (error) {
      console.error('Erro ao alterar status:', error)
      toast.error('Erro ao alterar status do salão')
    }
  }

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'basic': return 'bg-gray-100 text-gray-800'
      case 'premium': return 'bg-blue-100 text-blue-800'
      case 'enterprise': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getEmployeesArray = (employees: any) => {
    if (Array.isArray(employees)) {
      return employees
    }
    return []
  }

  const userEmail = localStorage.getItem('super_admin_email')

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold">Informações Básicas</h3>
              <p className="text-sm text-gray-500">Etapa 1 de 4</p>
            </div>

            <div>
              <Label htmlFor="name">Nome do Salão *</Label>
              <Input
                id="name"
                value={basicInfo.name}
                onChange={(e) => setBasicInfo({...basicInfo, name: e.target.value})}
                placeholder="Salão da Maria"
                required
              />
            </div>

            <div>
              <Label htmlFor="subdomain">Subdomínio *</Label>
              <Input
                id="subdomain"
                value={basicInfo.subdomain}
                onChange={(e) => setBasicInfo({...basicInfo, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})}
                placeholder="salaodamaria"
                disabled={!!editingTenant}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Será: {basicInfo.subdomain || 'subdomain'}.beautify.app
              </p>
            </div>

            <div>
              <Label htmlFor="contact_email">Email de Contato *</Label>
              <Input
                id="contact_email"
                type="email"
                value={basicInfo.contact_email}
                onChange={(e) => setBasicInfo({...basicInfo, contact_email: e.target.value})}
                placeholder="contato@salaodamaria.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="contact_phone">Telefone</Label>
              <Input
                id="contact_phone"
                value={basicInfo.contact_phone}
                onChange={(e) => setBasicInfo({...basicInfo, contact_phone: e.target.value})}
                placeholder="(11) 99999-9999"
              />
            </div>

            <div>
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                value={basicInfo.address}
                onChange={(e) => setBasicInfo({...basicInfo, address: e.target.value})}
                placeholder="Rua das Flores, 123"
              />
            </div>

            <div>
              <Label htmlFor="plan">Plano</Label>
              <Select value={basicInfo.plan} onValueChange={(value: any) => setBasicInfo({...basicInfo, plan: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Básico</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="primary_color">Cor Primária</Label>
                <Input
                  id="primary_color"
                  type="color"
                  value={basicInfo.primary_color}
                  onChange={(e) => setBasicInfo({...basicInfo, primary_color: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="secondary_color">Cor Secundária</Label>
                <Input
                  id="secondary_color"
                  type="color"
                  value={basicInfo.secondary_color}
                  onChange={(e) => setBasicInfo({...basicInfo, secondary_color: e.target.value})}
                />
              </div>
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold">Estrutura do Salão</h3>
              <p className="text-sm text-gray-500">Etapa 2 de 4</p>
            </div>

            {/* Unidades */}
            <div>
              <Label className="text-base font-medium">Unidades do Salão</Label>
              <p className="text-sm text-gray-500 mb-3">Configure as unidades/filiais do salão</p>
              
              {structure.units.map((unit, index) => (
                <Card key={unit.id} className="p-4 mb-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="font-medium">Unidade {index + 1}</Label>
                      {structure.units.length > 1 && (
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => removeUnit(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    
                    <div>
                      <Label>Nome da Unidade *</Label>
                      <Input
                        value={unit.name}
                        onChange={(e) => updateUnit(index, 'name', e.target.value)}
                        placeholder="Ex: Unidade Centro, Filial Shopping"
                      />
                    </div>
                    
                    <div>
                      <Label>Endereço</Label>
                      <Input
                        value={unit.address}
                        onChange={(e) => updateUnit(index, 'address', e.target.value)}
                        placeholder="Rua das Flores, 123 - Centro"
                      />
                    </div>
                    
                    <div>
                      <Label>Descrição</Label>
                      <Input
                        value={unit.description || ''}
                        onChange={(e) => updateUnit(index, 'description', e.target.value)}
                        placeholder="Descrição da unidade (opcional)"
                      />
                    </div>
                  </div>
                </Card>
              ))}
              
              <Button onClick={addUnit} variant="outline" className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Unidade
              </Button>
            </div>

            {/* Horários de Funcionamento */}
            <div>
              <Label className="text-base font-medium flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                Horários de Funcionamento
              </Label>
              <p className="text-sm text-gray-500 mb-3">Configure os dias e horários de atendimento</p>
              
              <Card className="p-4">
                <div className="space-y-4">
                  {Object.entries(structure.workingHours).map(([day, hours]) => (
                    <div key={day} className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2 w-32">
                        <Checkbox
                          checked={hours.enabled}
                          onCheckedChange={(checked) => updateWorkingHours(day, 'enabled', !!checked)}
                        />
                        <Label className="text-sm">{getDayName(day)}</Label>
                      </div>
                      
                      {hours.enabled && (
                        <>
                          <div className="flex items-center space-x-2">
                            <Label className="text-xs">De:</Label>
                            <Input
                              type="time"
                              value={hours.start}
                              onChange={(e) => updateWorkingHours(day, 'start', e.target.value)}
                              className="w-24"
                            />
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Label className="text-xs">Até:</Label>
                            <Input
                              type="time"
                              value={hours.end}
                              onChange={(e) => updateWorkingHours(day, 'end', e.target.value)}
                              className="w-24"
                            />
                          </div>
                        </>
                      )}
                      
                      {!hours.enabled && (
                        <span className="text-sm text-gray-400">Fechado</span>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div>
              <Label htmlFor="chairs">Cadeiras por Unidade</Label>
              <Input
                id="chairs"
                type="number"
                min="1"
                value={structure.chairs}
                onChange={(e) => setStructure({...structure, chairs: parseInt(e.target.value) || 1})}
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição do Salão</Label>
              <Textarea
                id="description"
                value={structure.description}
                onChange={(e) => setStructure({...structure, description: e.target.value})}
                placeholder="Descreva o salão, especialidades, diferenciais..."
                rows={4}
              />
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold">Serviços e Preços</h3>
              <p className="text-sm text-gray-500">Etapa 3 de 4</p>
            </div>

            {services.map((service, index) => (
              <Card key={index} className="p-4">
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <Label>Nome do Serviço</Label>
                    <Input
                      value={service.name}
                      onChange={(e) => updateService(index, 'name', e.target.value)}
                      placeholder="Ex: Corte Feminino"
                    />
                  </div>
                  <div>
                    <Label>Preço (R$)</Label>
                    <Input
                      type="number"
                      value={service.price}
                      onChange={(e) => updateService(index, 'price', parseFloat(e.target.value) || 0)}
                      placeholder="50.00"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Duração (min)</Label>
                    <Input
                      type="number"
                      value={service.duration}
                      onChange={(e) => updateService(index, 'duration', parseInt(e.target.value) || 30)}
                      placeholder="60"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => removeService(index)}
                      disabled={services.length === 1}
                    >
                      Remover
                    </Button>
                  </div>
                </div>
                <div className="mt-3">
                  <Label>Descrição</Label>
                  <Input
                    value={service.description}
                    onChange={(e) => updateService(index, 'description', e.target.value)}
                    placeholder="Descrição do serviço"
                  />
                </div>
              </Card>
            ))}

            <Button onClick={addService} variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Serviço
            </Button>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold">Funcionários e Acessos</h3>
              <p className="text-sm text-gray-500">Etapa 4 de 4</p>
              <p className="text-xs text-blue-600 mt-1">
                ⚡ Estes funcionários poderão fazer login em /admin/{basicInfo.subdomain || 'salao'}/login
              </p>
            </div>

            {employees.map((employee, index) => (
              <Card key={index} className="p-4">
                {employee.existing && (
                  <div className="mb-3">
                    <Badge variant="secondary">Funcionário Existente</Badge>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <Label>Nome Completo</Label>
                    <Input
                      value={employee.name}
                      onChange={(e) => updateEmployee(index, 'name', e.target.value)}
                      placeholder="João Silva"
                    />
                  </div>
                  <div>
                    <Label>Função</Label>
                    <Select 
                      value={employee.role} 
                      onValueChange={(value: any) => updateEmployee(index, 'role', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="secretary">Secretária</SelectItem>
                        <SelectItem value="professional">Profissional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {!employee.existing && (
                  <>
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <Label>Email</Label>
                        <Input
                          type="email"
                          value={employee.email}
                          onChange={(e) => updateEmployee(index, 'email', e.target.value)}
                          placeholder="joao@salaodamaria.com"
                        />
                      </div>
                      <div>
                        <Label>Senha</Label>
                        <Input
                          type="password"
                          value={employee.password}
                          onChange={(e) => updateEmployee(index, 'password', e.target.value)}
                          placeholder="Senha123"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <Label>Confirmar Senha</Label>
                        <Input
                          type="password"
                          value={employee.confirmPassword}
                          onChange={(e) => updateEmployee(index, 'confirmPassword', e.target.value)}
                          placeholder="Confirme a senha"
                        />
                      </div>
                      {employee.role === 'professional' && (
                        <div>
                          <Label>Especialidade</Label>
                          <Input
                            value={employee.specialty || ''}
                            onChange={(e) => updateEmployee(index, 'specialty', e.target.value)}
                            placeholder="Ex: Colorista, Cabeleireiro"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
                
                <div className="flex justify-end">
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => removeEmployee(index)}
                    disabled={employees.length === 1}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remover
                  </Button>
                </div>
              </Card>
            ))}

            <Button onClick={addEmployee} variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Funcionário
            </Button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Super Admin</h1>
                <p className="text-xs text-gray-500">Gerenciamento de Salões</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {userEmail}
              </span>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Building2 className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total de Salões</p>
                  <p className="text-2xl font-bold text-gray-900">{tenants.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Salões Ativos</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {tenants.filter(t => t.active).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Premium</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {tenants.filter(t => t.plan === 'premium').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Settings className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Enterprise</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {tenants.filter(t => t.plan === 'enterprise').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Salões Cadastrados</h2>
          
          <Dialog open={createDialogOpen} onOpenChange={(open) => {
            if (!open) closeCreateDialog()
            else setCreateDialogOpen(true)
          }}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Novo Salão
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Criar Novo Salão</DialogTitle>
                <DialogDescription>
                  Configure todas as informações do salão em 4 etapas
                </DialogDescription>
              </DialogHeader>
              
              {renderStepContent()}

              <div className="flex justify-between mt-6">
                <Button 
                  variant="outline" 
                  onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                  disabled={currentStep === 1 || isCreating}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Anterior
                </Button>

                {currentStep < 4 ? (
                  <Button 
                    onClick={() => {
                      if (currentStep === 1 && !validateStep1()) return
                      if (currentStep === 2 && !validateStep2()) return
                      setCurrentStep(Math.min(4, currentStep + 1))
                    }}
                    disabled={isCreating}
                  >
                    Próximo
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    onClick={createTenant}
                    disabled={isCreating}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isCreating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Criando Salão...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Criar Salão
                      </>
                    )}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={(open) => {
          setEditDialogOpen(open)
          if (!open) {
            setEditingTenant(null)
            resetForm()
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Salão</DialogTitle>
              <DialogDescription>
                Modifique as informações do salão
              </DialogDescription>
            </DialogHeader>
            
            {renderStepContent()}

            <div className="flex justify-between mt-6">
              <Button 
                variant="outline" 
                onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Anterior
              </Button>

              {currentStep < 4 ? (
                <Button 
                  onClick={() => {
                    if (currentStep === 1 && !validateStep1()) return
                    if (currentStep === 2 && !validateStep2()) return
                    setCurrentStep(Math.min(4, currentStep + 1))
                  }}
                >
                  Próximo
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button 
                  onClick={updateTenant}
                  disabled={isCreating}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isCreating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Salvar Alterações
                    </>
                  )}
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Tenants List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Carregando salões...</p>
            </div>
          ) : tenants.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum salão cadastrado</h3>
              <p className="text-gray-600 mb-4">Comece criando seu primeiro salão</p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Salão
              </Button>
            </div>
          ) : (
            tenants.map((tenant) => (
              <Card key={tenant.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{tenant.name}</CardTitle>
                      <CardDescription>
                        {tenant.subdomain}.beautify.app
                      </CardDescription>
                    </div>
                    <div className="flex space-x-2">
                      <Badge className={getPlanBadgeColor(tenant.plan)}>
                        {tenant.plan}
                      </Badge>
                      <Badge variant={tenant.active ? "default" : "secondary"}>
                        {tenant.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <p>📧 {tenant.contact_email}</p>
                    {tenant.contact_phone && <p>📞 {tenant.contact_phone}</p>}
                    {tenant.address && <p>📍 {tenant.address}</p>}
                    
                    <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                      <div>
                        <p className="font-medium">Unidades</p>
                        <p className="text-lg font-bold text-blue-600">
                          {tenant.settings?.structure?.units?.length || 0}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Profissionais</p>
                        <p className="text-lg font-bold text-green-600">
                          {/* 🔧 CORREÇÃO: Verificar employees nos settings */}
                          {getEmployeesArray(tenant.settings?.employees).filter((emp: any) => emp.role === 'professional').length || 0}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Serviços</p>
                        <p className="text-lg font-bold text-purple-600">
                          {tenant.settings?.services?.length || 0}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Criado</p>
                        <p className="text-xs">
                          {new Date(tenant.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(tenant)}
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`/tenant/${tenant.subdomain}`, '_blank')}
                      className="flex-1"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Visualizar
                    </Button>
                    
                    <Button
                      variant={tenant.active ? "destructive" : "default"}
                      size="sm"
                      onClick={() => toggleTenantStatus(tenant.id, tenant.active)}
                    >
                      {tenant.active ? 'Desativar' : 'Ativar'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}