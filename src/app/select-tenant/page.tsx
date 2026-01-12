"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Building2, Users, Calendar, ArrowRight } from 'lucide-react'

interface Tenant {
  id: string
  name: string
  subdomain: string
  contact_email: string
  primary_color: string
  logo: string | null
  settings: any
}

export default function SelectTenant() {
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTenants()
  }, [])

  const loadTenants = async () => {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Erro ao carregar tenants:', error)
      } else {
        setTenants(data || [])
      }
    } catch (error) {
      console.error('Erro inesperado:', error)
    } finally {
      setLoading(false)
    }
  }

  const selectTenant = (subdomain: string) => {
    // Redirecionar com parâmetro tenant
    window.location.href = `/?tenant=${subdomain}`
  }

  const getEmployeesCount = (settings: any) => {
    if (settings?.employees && Array.isArray(settings.employees)) {
      return settings.employees.length
    }
    return 0
  }

  const getProfessionalsCount = (settings: any) => {
    if (settings?.employees && Array.isArray(settings.employees)) {
      return settings.employees.filter((emp: any) => emp.role === 'professional').length
    }
    return 0
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Selecione um Salão
          </h1>
          <p className="text-lg text-gray-600">
            Escolha qual salão você deseja acessar
          </p>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Carregando salões...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {tenants.map((tenant) => (
              <Card key={tenant.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center">
                    {tenant.logo ? (
                      <img 
                        src={tenant.logo} 
                        alt={tenant.name}
                        className="w-12 h-12 rounded-lg object-cover mr-3"
                      />
                    ) : (
                      <div 
                        className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg mr-3"
                        style={{ backgroundColor: tenant.primary_color }}
                      >
                        {tenant.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-lg">{tenant.name}</CardTitle>
                      <CardDescription>
                        {tenant.subdomain}.beautify.app
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      <span>{getEmployeesCount(tenant.settings)} funcionários</span>
                    </div>
                    <div className="flex items-center">
                      <Building2 className="h-4 w-4 mr-2" />
                      <span>{getProfessionalsCount(tenant.settings)} profissionais</span>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>{tenant.settings?.services?.length || 0} serviços</span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => selectTenant(tenant.subdomain)}
                    className="w-full"
                    style={{ backgroundColor: tenant.primary_color }}
                  >
                    Acessar Salão
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tenants.length === 0 && !loading && (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum salão encontrado</h3>
            <p className="text-gray-600 mb-4">Crie um salão no super admin primeiro</p>
            <Button onClick={() => router.push('/admin-login')}>
              Ir para Super Admin
            </Button>
          </div>
        )}

        <div className="text-center mt-8">
          <Button 
            variant="outline" 
            onClick={() => router.push('/admin-login')}
          >
            Acessar Super Admin
          </Button>
        </div>
      </div>
    </div>
  )
}