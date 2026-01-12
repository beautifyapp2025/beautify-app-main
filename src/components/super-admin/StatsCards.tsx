"use client"

import { Card, CardContent } from '@/components/ui/card'
import { Building2, Users, DollarSign, Settings } from 'lucide-react'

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

interface StatsCardsProps {
  tenants: Tenant[]
}

export function StatsCards({ tenants }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center">
            <Building2 className="h-8 w-8 text-pink-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Salões</p>
              <p className="text-2xl font-bold">{tenants.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center">
            <Users className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Ativos</p>
              <p className="text-2xl font-bold">{tenants.filter(t => t.active).length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Premium</p>
              <p className="text-2xl font-bold">{tenants.filter(t => t.plan === 'premium').length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center">
            <Settings className="h-8 w-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Enterprise</p>
              <p className="text-2xl font-bold">{tenants.filter(t => t.plan === 'enterprise').length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}