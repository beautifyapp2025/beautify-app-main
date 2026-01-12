"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { X, ArrowLeft, ArrowRight, Plus, Users, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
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
  subscription_status: string
  created_at: string
}

interface Employee {
  name: string
  email: string
  password: string
  confirmPassword: string
  role: string
  specialty: string
}

interface EditTenantModalProps {
  isOpen: boolean
  tenant: Tenant | null
  onClose: () => void
  onSuccess: () => void
}

export function EditTenantModal({ isOpen, tenant, onClose, onSuccess }: EditTenantModalProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isSaving, setIsSaving] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(tenant)
  const [employees, setEmployees] = useState<Employee[]>([])

  const addEmployee = () => {
    setEmployees([...employees, {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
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

  const updateTenant = async () => {
    if (!editingTenant) return
    
    setIsSaving(true)
    try {
      console.log('💾 === SALVAMENTO COM CLIENTE ADMIN ===')

      // 1. ATUALIZAR DADOS BÁSICOS
      const { error: updateError } = await supabase
        .from('tenants')
        .update({
          name: editingTenant.name,
          contact_email: editingTenant.contact_email,
          contact_phone: editingTenant.contact_phone || null,
          address: editingTenant.address || null,
          plan: editingTenant.plan
        })
        .eq('id', editingTenant.id)

      if (updateError) {
        console.error('❌ Erro ao atualizar:', updateError)
        toast.error(`Erro ao atualizar: ${updateError.message}`)
        return
      }

      // 2. CRIAR FUNCIONÁRIOS
      const supabaseAdmin = getSupabaseAdmin()
      let funcionariosCriados = 0
      
      for (const employee of employees) {
        if (employee.name.trim() && employee.email.trim() && employee.password.trim()) {
          try {
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
              email: employee.email.trim(),
              password: employee.password.trim(),
              email_confirm: true
            })

            if (authError) {
              console.error(`❌ Erro auth para ${employee.name}:`, authError)
              toast.error(`Erro ao criar login para ${employee.name}: ${authError.message}`)
              continue
            }

            const { error: profileError } = await supabaseAdmin
              .from('profiles')
              .insert({
                id: authData.user.id,
                name: employee.name.trim(),
                role: employee.role,
                clinic_id: editingTenant.id, // Mantém clinic_id para compatibilidade
                is_active: true
              })

            if (profileError) {
              console.error(`❌ Erro perfil para ${employee.name}:`, profileError)
              toast.error(`Erro ao criar perfil para ${employee.name}: ${profileError.message}`)
            } else {
              funcionariosCriados++
            }

          } catch (error) {
            console.error(`❌ Erro inesperado para ${employee.name}:`, error)
            toast.error(`Erro inesperado ao criar ${employee.name}`)
          }
        }
      }

      if (funcionariosCriados > 0) {
        toast.success(`${funcionariosCriados} funcionário(s) criado(s) com sucesso!`)
      }
      
      toast.success('Salão atualizado com sucesso!')
      onClose()
      onSuccess()

    } catch (error) {
      console.error('❌ Erro geral ao salvar:', error)
      toast.error('Erro ao salvar: ' + (error as Error).message)
    } finally {
      setIsSaving(false)
    }
  }

  const renderStepContent = () => {
    if (!editingTenant) return null

    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Informações Básicas</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Nome do Salão</Label>
                <Input
                  id="edit-name"
                  value={editingTenant.name || ''}
                  onChange={(e) => setEditingTenant({ ...editingTenant, name: e.target.value })}
                  placeholder="Nome do salão"
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editingTenant.contact_email || ''}
                  onChange={(e) => setEditingTenant({ ...editingTenant, contact_email: e.target.value })}
                  placeholder="email@salao.com"
                />
              </div>
              <div>
                <Label htmlFor="edit-phone">Telefone</Label>
                <Input
                  id="edit-phone"
                  value={editingTenant.contact_phone || ''}
                  onChange={(e) => setEditingTenant({ ...editingTenant, contact_phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div>
                <Label htmlFor="edit-plan">Plano</Label>
                <Select 
                  value={editingTenant.plan || 'basic'} 
                  onValueChange={(value) => setEditingTenant({ ...editingTenant, plan: value })}
                >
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
            <div>
              <Label htmlFor="edit-address">Endereço</Label>
              <Input
                id="edit-address"
                value={editingTenant.address || ''}
                onChange={(e) => setEditingTenant({ ...editingTenant, address: e.target.value })}
                placeholder="Rua Principal, 123"
              />
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Funcionários e Acessos</h3>
              <Button onClick={addEmployee} size="sm" className="bg-pink-600 hover:bg-pink-700">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Funcionário
              </Button>
            </div>
            
            <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg">
              ⚡ Estes funcionários poderão fazer login em: /admin-login/{editingTenant.subdomain}
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {employees.map((employee, index) => (
                <div key={index} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium">Funcionário {index + 1}</h4>
                    <Button
                      onClick={() => removeEmployee(index)}
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-600 hover:bg-red-50"
                    >
                      Remover
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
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
                        onValueChange={(value) => updateEmployee(index, 'role', value)}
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
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={employee.email}
                        onChange={(e) => updateEmployee(index, 'email', e.target.value)}
                        placeholder="joao@salao.com"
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
                          value={employee.specialty}
                          onChange={(e) => updateEmployee(index, 'specialty', e.target.value)}
                          placeholder="Ex: Colorista, Cabeleireiro"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {employees.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p>Nenhum funcionário adicionado</p>
                  <Button onClick={addEmployee} className="mt-3 bg-pink-600 hover:bg-pink-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Primeiro Funcionário
                  </Button>
                </div>
              )}
            </div>
          </div>
        )

      default:
        return <div>Etapa não encontrada</div>
    }
  }

  if (!isOpen || !tenant) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Editar Salão</CardTitle>
            <p className="text-sm text-gray-600">Modifique as informações do salão</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="overflow-y-auto">
          {/* Step Indicator */}
          <div className="flex justify-center mb-6">
            <div className="flex items-center space-x-4">
              {[1, 2, 3, 4].map((step) => (
                <div key={step} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step === currentStep 
                      ? 'bg-pink-600 text-white' 
                      : step < currentStep 
                        ? 'bg-green-600 text-white' 
                        : 'bg-gray-200 text-gray-600'
                  }`}>
                    {step}
                  </div>
                  {step < 4 && (
                    <div className={`w-12 h-0.5 ${
                      step < currentStep ? 'bg-green-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <div className="min-h-[300px]">
            {renderStepContent()}
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-6 pt-6 border-t">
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
                onClick={() => setCurrentStep(Math.min(4, currentStep + 1))}
                className="bg-pink-600 hover:bg-pink-700"
              >
                Próximo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={updateTenant}
                disabled={isSaving}
                className="bg-green-600 hover:bg-green-700"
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
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}