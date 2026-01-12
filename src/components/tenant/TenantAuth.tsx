"use client"

import { AuthForm } from '@/components/auth/AuthForm'

interface TenantAuthProps {
  tenant: any
  onAuthSuccess: (user: any) => void
}

export function TenantAuth({ tenant, onAuthSuccess }: TenantAuthProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo do Salão */}
        <div className="text-center mb-8">
          <div 
            className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4 shadow-lg"
            style={{ backgroundColor: tenant.primary_color }}
          >
            {tenant.name.charAt(0).toUpperCase()}
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">{tenant.name}</h1>
          <p className="text-gray-300">Sistema de Agendamentos</p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border-white/20 rounded-lg">
          <AuthForm
            onSuccess={onAuthSuccess}
            tenantId={tenant.id}
            tenantName={tenant.name}
            showTabs={true}
            defaultTab="login"
          />
        </div>
      </div>
    </div>
  )
}