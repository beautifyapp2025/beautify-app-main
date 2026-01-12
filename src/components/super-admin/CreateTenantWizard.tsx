"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { X, Plus, Trash2, Clock, Building2, Users } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface CreateTenantWizardProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface Professional {
  name: string
  email: string
  password: string
  role: 'admin' | 'professional' | 'secretary'
  specialty?: string
}

interface Service {
  name: string
  description: string
  duration: number
  price: number
}

interface WorkingHours {
  [key: string]: {
    enabled: boolean
    start: string
    end: string
  }
}

export function CreateTenantWizard({ isOpen, onClose, onSuccess }: CreateTenantWizardProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)

  // Dados básicos do salão
  const [basicInfo, setBasicInfo] = useState({
    name: '',
    subdomain: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    plan: 'basic',
    primary_color: '#ec4899',
    secondary_color: '#8b5cf6'
  })

  // Estrutura do salão
  const [structure, setStructure] = useState({
    units: 1,
    description: ''
  })

  // Horários de funcionamento
  const [workingHours, setWorkingHours] = useState<WorkingHours>({
    monday: { enabled: true, start: '08:00', end: '18:00' },
    tuesday: { enabled: true, start: '08:00', end: '18:00' },
    wednesday: { enabled: true, start: '08:00', end: '18:00' },
    thursday: { enabled: true, start: '08:00', end: '18:00' },
    friday: { enabled: true, start: '08:00', end: '18:00' },
    saturday: { enabled: true, start: '08:00', end: '16:00' },
    sunday: { enabled: false, start: '08:00', end: '18:00' }
  })

  // Serviços
  const [services, setServices] = useState<Service[]>([
    { name: 'Corte Masculino', description: 'Corte de cabelo masculino', duration: 30, price: 25.00 },
    { name: 'Corte Feminino', description: 'Corte de cabelo feminino', duration: 60, price: 45.00 }
  ])

  // Profissionais
  const [professionals, setProfessionals] = useState<Professional[]>([
    { name: '', email: '', password: '', role: 'admin', specialty: 'Administração' }
  ])

  const addProfessional = () => {
    setProfessionals([...professionals, { 
      name: '', 
      email: '', 
      password: '', 
      role: 'professional', 
      specialty: '' 
    }])
  }

  const removeProfessional = (index: number) => {
    if (professionals.length > 1) {
      setProfessionals(professionals.filter((_, i) => i !== index))
    }
  }

  const updateProfessional = (index: number, field: keyof Professional, value: string) => {
    const updated = [...professionals]
    updated[index] = { ...updated[index], [field]: value }
    setProfessionals(updated)
  }

  const addService = () => {
    setServices([...services, { 
      name: '', 
      description: '', 
      duration: 30, 
      price: 0 
    }])
  }

  const removeService = (index: number) => {
    setServices(services.filter((_, i) => i !== index))
  }

  const updateService = (index: number, field: keyof Service, value: string | number) => {
    const updated = [...services]
    updated[index] = { ...updated[index], [field]: value }
    setServices(updated)
  }

  const updateWorkingHours = (day: string, field: string, value: string | boolean) => {
    setWorkingHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }))
  }

  const handleSubmit = async () => {
    setIsLoading(true)

    try {
      console.log('🚀 === INICIANDO CRIAÇÃO DE SALÃO ===')
      
      // VALIDAÇÃO BÁSICA
      if (!basicInfo.name.trim() || !basicInfo.subdomain.trim() || !basicInfo.contact_email.trim()) {
        toast.error('Preencha os campos obrigatórios')
        return
      }

      // 1. CRIAR TENANT COM TODA A ESTRUTURA
      console.log('🏢 Criando tenant...')
      const tenantData = {
        name: basicInfo.name.trim(),
        subdomain: basicInfo.subdomain.toLowerCase().trim(),
        contact_email: basicInfo.contact_email.trim(),
        contact_phone: basicInfo.contact_phone?.trim() || null,
        address: basicInfo.address?.trim() || null,
        primary_color: basicInfo.primary_color,
        secondary_color: basicInfo.secondary_color,
        plan: basicInfo.plan,
        active: true,
        settings: {
          structure,
          workingHours,
          services: services.filter(s => s.name.trim()),
          professionals: professionals.filter(p => p.name.trim() && p.email.trim())
        }
      }

      const { data: tenant, error: tenantError } = await supabase
        .from('tenants')
        .insert(tenantData)
        .select()
        .single()

      if (tenantError) {
        console.error('❌ Erro ao criar tenant:', tenantError)
        toast.error('Erro ao criar salão: ' + tenantError.message)
        return
      }

      console.log('✅ Tenant criado com sucesso! ID:', tenant.id)

      // 2. CRIAR PROFISSIONAIS REAIS
      console.log('\n👥 === CRIANDO PROFISSIONAIS ===')
      const validProfessionals = professionals.filter(p => 
        p.name.trim() && p.email.trim() && p.password.trim()
      )
      
      console.log(`📊 Total de profissionais válidos: ${validProfessionals.length}`)
      
      if (validProfessionals.length === 0) {
        console.log('⚠️ Nenhum profissional válido para criar')
        toast.success(`Salão "${tenant.name}" criado! (Sem profissionais)`)
        resetForm()
        onClose()
        onSuccess()
        return
      }

      const professionalResults = []

      for (let i = 0; i < validProfessionals.length; i++) {
        const professional = validProfessionals[i]
        
        try {
          console.log(`\n👤 Criando profissional ${i + 1}/${validProfessionals.length}: ${professional.name}`)
          
          // USAR A ROTA CORRETA
          const response = await fetch('/api/admin/add-employee-to-tenant', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              tenantId: tenant.id,
              email: professional.email.trim(),
              password: professional.password.trim(),
              name: professional.name.trim(),
              role: professional.role,
              specialty: professional.specialty?.trim() || null
            })
          })

          const result = await response.json()

          if (!response.ok) {
            console.error(`❌ Erro HTTP ao criar ${professional.name}:`, response.status, result.error)
            professionalResults.push({
              name: professional.name,
              success: false,
              error: result.error || `Erro HTTP ${response.status}`
            })
            continue
          }

          if (!result.success) {
            console.error(`❌ Erro ao criar ${professional.name}:`, result.error)
            professionalResults.push({
              name: professional.name,
              success: false,
              error: result.error
            })
            continue
          }

          console.log(`✅ ${professional.name} criado com sucesso! ID: ${result.user_id}`)
          professionalResults.push({
            name: professional.name,
            success: true,
            id: result.user_id,
            role: professional.role
          })

        } catch (error: any) {
          console.error(`❌ Erro inesperado ao criar ${professional.name}:`, error)
          professionalResults.push({
            name: professional.name,
            success: false,
            error: 'Erro inesperado: ' + error.message
          })
        }
      }

      // 3. MOSTRAR RESULTADOS
      console.log('\n📊 === RESULTADO FINAL ===')
      const successCount = professionalResults.filter(r => r.success).length
      const failCount = professionalResults.filter(r => !r.success).length

      console.log(`✅ Sucessos: ${successCount}`)
      console.log(`❌ Falhas: ${failCount}`)

      if (successCount > 0) {
        toast.success(`🎉 Salão "${tenant.name}" criado com ${successCount} profissionais!`)
      } else {
        toast.warning(`Salão criado, mas nenhum profissional foi cadastrado.`)
      }

      // Mostrar erros específicos
      professionalResults.forEach(result => {
        if (!result.success) {
          toast.error(`${result.name}: ${result.error}`)
        }
      })

      // 4. VERIFICAÇÃO FINAL
      console.log('\n🔍 === VERIFICAÇÃO FINAL ===')
      const { data: finalCheck, error: finalError } = await supabase
        .from('profiles')
        .select('*')
        .eq('clinic_id', tenant.id)

      if (finalError) {
        console.error('❌ Erro na verificação final:', finalError)
      } else {
        console.log(`✅ Total de profissionais salvos no banco: ${finalCheck?.length || 0}`)
        finalCheck?.forEach(prof => {
          console.log(`👤 ${prof.name} (${prof.role}) - ID: ${prof.id}`)
        })
      }

      // Reset e fechar
      resetForm()
      onClose()
      onSuccess()

    } catch (error) {
      console.error('❌ Erro geral inesperado:', error)
      toast.error('Erro inesperado ao criar salão')
    } finally {
      setIsLoading(false)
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
      plan: 'basic',
      primary_color: '#ec4899',
      secondary_color: '#8b5cf6'
    })
    setStructure({ units: 1, description: '' })
    setServices([
      { name: 'Corte Masculino', description: 'Corte de cabelo masculino', duration: 30, price: 25.00 },
      { name: 'Corte Feminino', description: 'Corte de cabelo feminino', duration: 60, price: 45.00 }
    ])
    setProfessionals([
      { name: '', email: '', password: '', role: 'admin', specialty: 'Administração' }
    ])
  }

  if (!isOpen) return null

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="flex items-center mb-4">
              <Building2 className="h-5 w-5 mr-2 text-pink-600" />
              <h3 className="text-lg font-semibold">Informações Básicas</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Salão *</Label>
                <Input
                  id="name"
                  value={basicInfo.name}
                  onChange={(e) => setBasicInfo({ ...basicInfo, name: e.target.value })}
                  placeholder="Salão da Maria"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="subdomain">Subdomínio *</Label>
                <Input
                  id="subdomain"
                  value={basicInfo.subdomain}
                  onChange={(e) => setBasicInfo({ ...basicInfo, subdomain: e.target.value.toLowerCase() })}
                  placeholder="salao-maria"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_email">Email de Contato *</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={basicInfo.contact_email}
                  onChange={(e) => setBasicInfo({ ...basicInfo, contact_email: e.target.value })}
                  placeholder="contato@salao.com"
                  required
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Endereço</Label>
              <Textarea
                id="address"
                value={basicInfo.address}
                onChange={(e) => setBasicInfo({ ...basicInfo, address: e.target.value })}
                placeholder="Rua das Flores, 123 - Centro"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="units">Número de Unidades</Label>
              <Input
                id="units"
                type="number"
                min="1"
                value={structure.units}
                onChange={(e) => setStructure({ ...structure, units: parseInt(e.target.value) || 1 })}
              />
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <div className="flex items-center mb-4">
              <Clock className="h-5 w-5 mr-2 text-pink-600" />
              <h3 className="text-lg font-semibold">Horários de Funcionamento</h3>
            </div>

            {Object.entries(workingHours).map(([day, hours]) => {
              const dayNames: { [key: string]: string } = {
                monday: 'Segunda-feira',
                tuesday: 'Terça-feira',
                wednesday: 'Quarta-feira',
                thursday: 'Quinta-feira',
                friday: 'Sexta-feira',
                saturday: 'Sábado',
                sunday: 'Domingo'
              }

              return (
                <div key={day} className="flex items-center space-x-4 p-3 border rounded-lg">
                  <div className="w-32">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={hours.enabled}
                        onChange={(e) => updateWorkingHours(day, 'enabled', e.target.checked)}
                        className="mr-2"
                      />
                      {dayNames[day]}
                    </label>
                  </div>
                  
                  {hours.enabled && (
                    <>
                      <div className="space-y-1">
                        <Label className="text-xs">Abertura</Label>
                        <Input
                          type="time"
                          value={hours.start}
                          onChange={(e) => updateWorkingHours(day, 'start', e.target.value)}
                          className="w-24"
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <Label className="text-xs">Fechamento</Label>
                        <Input
                          type="time"
                          value={hours.end}
                          onChange={(e) => updateWorkingHours(day, 'end', e.target.value)}
                          className="w-24"
                        />
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Users className="h-5 w-5 mr-2 text-pink-600" />
                <h3 className="text-lg font-semibold">Profissionais</h3>
              </div>
              <Button type="button" onClick={addProfessional} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar
              </Button>
            </div>
            
            {professionals.map((professional, index) => (
              <div key={index} className="border rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">Profissional {index + 1}</h4>
                  {professionals.length > 1 && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm"
                      onClick={() => removeProfessional(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Nome *</Label>
                    <Input
                      value={professional.name}
                      onChange={(e) => updateProfessional(index, 'name', e.target.value)}
                      placeholder="Nome do profissional"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      value={professional.email}
                      onChange={(e) => updateProfessional(index, 'email', e.target.value)}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label>Senha *</Label>
                    <Input
                      type="password"
                      value={professional.password}
                      onChange={(e) => updateProfessional(index, 'password', e.target.value)}
                      placeholder="Senha temporária"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Cargo</Label>
                    <select
                      value={professional.role}
                      onChange={(e) => updateProfessional(index, 'role', e.target.value)}
                      className="w-full p-2 border rounded-md"
                    >
                      <option value="admin">Administrador</option>
                      <option value="professional">Profissional</option>
                      <option value="secretary">Secretária</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Especialidade</Label>
                    <Input
                      value={professional.specialty || ''}
                      onChange={(e) => updateProfessional(index, 'specialty', e.target.value)}
                      placeholder="Ex: Cabelo, Barba, Manicure"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Criar Novo Salão - Passo {currentStep}/3</CardTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {renderStepContent()}
          
          <div className="flex gap-3 pt-6 mt-6 border-t">
            {currentStep > 1 && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setCurrentStep(currentStep - 1)}
                disabled={isLoading}
              >
                Voltar
              </Button>
            )}
            
            {currentStep < 3 ? (
              <Button 
                type="button" 
                className="flex-1 bg-pink-600 hover:bg-pink-700" 
                onClick={() => setCurrentStep(currentStep + 1)}
                disabled={isLoading}
              >
                Próximo
              </Button>
            ) : (
              <Button 
                type="button" 
                className="flex-1 bg-pink-600 hover:bg-pink-700" 
                onClick={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? 'Criando...' : 'Criar Salão'}
              </Button>
            )}
            
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}