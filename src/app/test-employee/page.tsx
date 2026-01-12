"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

export default function TestEmployeePage() {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    tenantId: '',
    name: 'Teste Profissional',
    email: 'teste@teste.com',
    password: 'resende01',
    role: 'professional',
    specialty: 'Cabeleireiro'
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('🔄 Criando funcionário de teste...')
      
      const response = await fetch('/api/admin/add-single-employee', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (response.ok) {
        console.log('✅ Funcionário criado:', result)
        toast.success(result.message)
        toast.success(`Login em: ${result.loginUrl}`)
      } else {
        console.error('❌ Erro:', result.error)
        toast.error(result.error)
      }

    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Teste - Criar Funcionário</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>ID do Tenant (Salão do Diego)</Label>
              <Input
                value={formData.tenantId}
                onChange={(e) => setFormData({...formData, tenantId: e.target.value})}
                placeholder="Cole o ID do tenant aqui"
                required
              />
            </div>

            <div>
              <Label>Nome</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
              />
            </div>

            <div>
              <Label>Senha</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
              />
            </div>

            <div>
              <Label>Role</Label>
              <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="secretary">Secretária</SelectItem>
                  <SelectItem value="professional">Profissional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Especialidade</Label>
              <Input
                value={formData.specialty}
                onChange={(e) => setFormData({...formData, specialty: e.target.value})}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Criando...' : 'Criar Funcionário'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}