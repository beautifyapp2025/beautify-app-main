"use client"

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, Edit } from 'lucide-react'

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

interface TenantCardProps {
  tenant: Tenant
  onEdit: (tenant: Tenant) => void
  onToggleStatus: (tenantId: string, currentStatus: boolean) => void
}

export function TenantCard({ tenant, onEdit, onToggleStatus }: TenantCardProps) {
  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold">{tenant.name}</h3>
          <Badge variant={tenant.active ? "default" : "secondary"}>
            {tenant.active ? 'Ativo' : 'Inativo'}
          </Badge>
          <Badge variant="outline">{tenant.plan}</Badge>
        </div>
        <p className="text-sm text-gray-600">
          {tenant.subdomain}.beautify.app
        </p>
        <p className="text-sm text-gray-500">{tenant.contact_email}</p>
      </div>
      
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => window.open(`https://${tenant.subdomain}.beautify.app`, '_blank')}
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(tenant)}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onToggleStatus(tenant.id, tenant.active)}
        >
          {tenant.active ? 'Desativar' : 'Ativar'}
        </Button>
      </div>
    </div>
  )
}