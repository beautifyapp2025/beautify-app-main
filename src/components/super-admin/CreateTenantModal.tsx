"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

interface CreateTenantModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateTenantModal({ isOpen, onClose, onSuccess }: CreateTenantModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    subdomain: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    plan: 'basic'
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const subdomainRegex = /^[a-z0-9-]+$/
      if (!subdomainRegex.test(formData.subdomain)) {
        toast.error('Subdomínio deve conter apenas letras minúsculas, números e hífens')
        return
      }

      const { data, error } = await supabase
        .from('tenants')
        .insert([{
          name: formData.name,
          subdomain: formData.subdomain.toLowerCase(),
          contact_email: formData.contact_email,
          contact_phone: formData.contact_phone,
          address: formData.address,
          plan: formData.plan,
          active: true,
          subscription_status: 'active'
        }])
        .select()
        .single()

      if (error) {
        console.error('❌ Erro ao criar tenant:', error)
        if (error.code === '23505') {
          toast.error('Subdomínio já existe')
        } else {
          toast.error('Erro ao criar salão: ' + error.message)
        }
        return
      }

      toast.success('Salão criado com sucesso!')
      setFormData({
        name: '',
        subdomain: '',
        contact_email: '',
        contact_phone: '',
        address: '',
        plan: 'basic'
      })
      onClose()
      onSuccess()
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado ao criar salão')
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Criar Novo Salão</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Salão</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Salão da Maria"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="subdomain">Subdomínio</Label>
              <Input
                id="subdomain"
                value={formData.subdomain}
                onChange={(e) => setFormData({ ...formData, subdomain: e.target.value.toLowerCase() })}
                placeholder="salao-maria"
                required
              />
              <p className="text-xs text-gray-500">
                URL: {formData.subdomain}.beautify.app
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="contact_email">Email de Contato</Label>
              <Input
                id="contact_email"
                type="email"
                value={formData.contact_email}
                onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                placeholder="contato@salao.com"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="contact_phone">Telefone</Label>
              <Input
                id="contact_phone"
                value={formData.contact_phone}
                onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                placeholder="(11) 99999-9999"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Rua Principal, 123"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="plan">Plano</Label>
              <select
                id="plan"
                value={formData.plan}
                onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                className="w-full p-2 border rounded-md"
              >
                <option value="basic">Basic</option>
                <option value="premium">Premium</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            
            <div className="flex gap-2">
              <Button type="submit" className="flex-1 bg-pink-600 hover:bg-pink-700" disabled={isLoading}>
                Criar Salão
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}