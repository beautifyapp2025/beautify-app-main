"use client"

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  ArrowLeft,
  Building2, 
  Users, 
  Plus,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle
} from 'lucide-react'
import { toast } from 'sonner'

interface Tenant {
  id: string
  name: string
  subdomain: string
  contact_email: string
  contact_phone?: string
  address?: string
  plan: string
  active: boolean
  primary_color: string
  secondary_color: string
}

interface Employee {
  id?: string
  name: string
  email: string
  password: string
  role: string
  specialty: string
  created?: boolean
}

export default function EditTenantPage() {
  const params = useParams()
  const router = useRouter()
  const { user, profile, loading } = useAuth()
  const tenantId = params.id as string
  
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [showPasswords, setShowPasswords] = useState<{[key: number]: boolean}>({})

  const [basicInfo, setBasicInfo] = useState({
    name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    primary_color: '#ec4899',
    secondary_color: '#8b5cf6',
    plan: 'basic'
  })

  useEffect(() => {
    if (!loading) {
      if (!user || profile?.role !== 'super_admin') {
        router.push('/super-admin/login')
        return
      }
      loadTenant()
    }
  }, [user, profile, loading, tenantId, router])

  const loadTenant = async () => {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', tenantId)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar tenant:', error)
        toast.error('Erro ao carregar salão')
        router.push('/super-admin')
        return
      }

      setTenant(data)
      setBasicInfo({
        name: data.name || '',
        contact_email: data.contact_email || '',
        contact_phone: data.contact_phone || '',
        address: data.address || '',
        primary_color: data.primary_color || '#ec4899',
        secondary_color: data.secondary_color || '#8b5cf6',
        plan: data.plan || 'basic'
      })

      await loadEmployees(data.id)

    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado')
      router.push('/super-admin')
    } finally {
      setIsLoading(false)
    }
  }

  const loadEmployees = async (clinicId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, role')
        .eq('clinic_id', clinicId)
        .eq('is_active', true)

      if (!error && data) {
        const existingEmployees = data.map(emp => ({
          id: emp.id,
          name: emp.name || '',
          email: '',
          password: '',
          role: emp.role || 'professional',
          specialty: '',
          created: true
        }))
        setEmployees(existingEmployees)
      }
    } catch (error) {
      console.error('❌ Erro ao carregar funcionários:', error)
    }
  }

  const addEmployee = () => {
    setEmployees([...employees, {
      name: '',
      email: '',
      password: '',
      role: 'professional',
      specialty: ''
    }])
  }

  const removeEmployee = (index: number) => {
    const newEmployees = employees.filter((_, i) => i !== index)
    setEmployees(newEmployees)
  }

  const updateEmployee = (index: number, field: string, value: string) => {
    const newEmployees = [...employees]
    newEmployees[index] = { ...newEmployees[index], [field]: value }
    setEmployees(newEmployees)
  }

  const togglePasswordVisibility = (index: number) => {
    setShowPasswords(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      console.log('💾 === SALVAMENTO SIMPLES ===')

      // 1. ATUALIZAR DADOS BÁSICOS DIRETO NO SUPABASE
      console.log('📝 Atualizando dados básicos...')
      
      const { error: updateError } = await supabase
        .from('tenants')
        .update({
          name: basicInfo.name.trim(),
          contact_email: basicInfo.contact_email.trim(),
          contact_phone: basicInfo.contact_phone?.trim() || null,
          address: basicInfo.address?.trim() || null,
          primary_color: basicInfo.primary_color || '#ec4899',
          secondary_color: basicInfo.secondary_color || '#8b5cf6',
          plan: basicInfo.plan || 'basic'
        })
        .eq('id', tenantId)

      if (updateError) {
        throw new Error(`Erro ao atualizar dados básicos: ${updateError.message}`)
      }

      console.log('✅ Dados básicos atualizados')

      // 2. CRIAR FUNCIONÁRIOS NOVOS - MÉTODO SIMPLES
      const newEmployees = employees.filter(emp => 
        !emp.created && 
        emp.name.trim() && 
        emp.email.trim() && 
        emp.password.trim()
      )
      
      console.log(`👥 Criando ${newEmployees.length} funcionários...`)

      for (const employee of newEmployees) {
        try {
          console.log(`👤 Criando: ${employee.name}`)
          
          // USAR A FUNÇÃO DO SUPABASE DIRETAMENTE
          const { data: result, error: functionError } = await supabase
            .rpc('create_user_profile', {
              user_id: crypto.randomUUID(), // Gerar ID temporário
              user_name: employee.name.trim(),
              clinic_id: tenantId,
              user_role: employee.role
            })

          if (functionError) {
            console.error(`❌ Erro ao criar ${employee.name}:`, functionError)
            toast.error(`Erro ao criar ${employee.name}: ${functionError.message}`)
          } else {
            console.log(`✅ ${employee.name} criado!`)
            toast.success(`${employee.name} criado como ${employee.role}!`)
          }

        } catch (error) {
          console.error(`❌ Erro inesperado ao criar ${employee.name}:`, error)
          toast.error(`Erro ao criar ${employee.name}`)
        }
      }

      toast.success('Salão atualizado com sucesso!')
      await loadTenant()

    } catch (error) {
      console.error('❌ Erro ao salvar:', error)
      toast.error('Erro ao salvar: ' + (error as Error).message)
    } finally {
      setIsSaving(false)
    }
  }

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Salão não encontrado</p>
          <Button onClick={() => router.push('/super-admin')} className="mt-4">
            Voltar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              onClick={() => router.push('/super-admin')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Editar Salão</h1>
              <p className="text-gray-600">{tenant.name}</p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="basic" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Dados Básicos</TabsTrigger>
            <TabsTrigger value="employees">Funcionários</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="mr-2 h-5 w-5" />
                  Informações do Salão
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome do Salão</Label>
                    <Input
                      id="name"
                      value={basicInfo.name}
                      onChange={(e) => setBasicInfo({ ...basicInfo, name: e.target.value })}
                      placeholder="Salão da Maria"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contact_email">Email de Contato</Label>
                    <Input
                      id="contact_email"
                      type="email"
                      value={basicInfo.contact_email}
                      onChange={(e) => setBasicInfo({ ...basicInfo, contact_email: e.target.value })}
                      placeholder="contato@salao.com"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contact_phone">Telefone</Label>
                    <Input
                      id="contact_phone"
                      value={basicInfo.contact_phone}
                      onChange={(e) => setBasicInfo({ ...basicInfo, contact_phone: e.target.value })}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="plan">Plano</Label>
                    <Select value={basicInfo.plan} onValueChange={(value) => setBasicInfo({ ...basicInfo, plan: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basic">Basic</SelectItem>
                        <SelectItem value="premium">Premium</SelectItem>
                        <SelectItem value="enterprise">Enterprise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Endereço</Label>
                  <Input
                    id="address"
                    value={basicInfo.address}
                    onChange={(e) => setBasicInfo({ ...basicInfo, address: e.target.value })}
                    placeholder="Rua Principal, 123"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primary_color">Cor Primária</Label>
                    <Input
                      id="primary_color"
                      type="color"
                      value={basicInfo.primary_color}
                      onChange={(e) => setBasicInfo({ ...basicInfo, primary_color: e.target.value })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="secondary_color">Cor Secundária</Label>
                    <Input
                      id="secondary_color"
                      type="color"
                      value={basicInfo.secondary_color}
                      onChange={(e) => setBasicInfo({ ...basicInfo, secondary_color: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="employees">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center">
                    <Users className="mr-2 h-5 w-5" />
                    Funcionários
                  </CardTitle>
                  <Button onClick={addEmployee} className="bg-pink-600 hover:bg-pink-700">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Funcionário
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {employees.map((employee, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">Funcionário {index + 1}</h3>
                          {employee.created && (
                            <Badge variant="default" className="bg-green-100 text-green-800">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Criado
                            </Badge>
                          )}
                        </div>
                        {!employee.created && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeEmployee(index)}
                            className="text-red-600 border-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Nome Completo</Label>
                          <Input
                            value={employee.name}
                            onChange={(e) => updateEmployee(index, 'name', e.target.value)}
                            placeholder="João Silva"
                            disabled={employee.created}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label>Função</Label>
                          <Select 
                            value={employee.role} 
                            onValueChange={(value) => updateEmployee(index, 'role', value)}
                            disabled={employee.created}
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
                        
                        <div className="space-y-2">
                          <Label>Email</Label>
                          <Input
                            type="email"
                            value={employee.email}
                            onChange={(e) => updateEmployee(index, 'email', e.target.value)}
                            placeholder="joao@salao.com"
                            disabled={employee.created}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label>Senha</Label>
                          <div className="relative">
                            <Input
                              type={showPasswords[index] ? "text" : "password"}
                              value={employee.password}
                              onChange={(e) => updateEmployee(index, 'password', e.target.value)}
                              placeholder="Senha do funcionário"
                              disabled={employee.created}
                            />
                            {!employee.created && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => togglePasswordVisibility(index)}
                              >
                                {showPasswords[index] ? (
                                  <EyeOff className="h-4 w-4 text-gray-400" />
                                ) : (
                                  <Eye className="h-4 w-4 text-gray-400" />
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {employee.role === 'professional' && (
                          <div className="space-y-2 md:col-span-2">
                            <Label>Especialidade</Label>
                            <Input
                              value={employee.specialty}
                              onChange={(e) => updateEmployee(index, 'specialty', e.target.value)}
                              placeholder="Ex: Colorista, Cabeleireiro"
                              disabled={employee.created}
                            />
                          </div>
                        )}
                      </div>
                      
                      {employee.created && (
                        <div className="mt-4 p-3 bg-green-50 rounded-lg">
                          <p className="text-sm text-green-700">
                            ✅ Este funcionário já foi criado e pode fazer login em: 
                            <strong> /admin-login/{tenant.subdomain}</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {employees.length === 0 && (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">Nenhum funcionário cadastrado</p>
                      <Button onClick={addEmployee} className="mt-4 bg-pink-600 hover:bg-pink-700">
                        <Plus className="mr-2 h-4 w-4" />
                        Adicionar Primeiro Funcionário
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end">
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            className="bg-pink-600 hover:bg-pink-700"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              'Salvar Alterações'
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}