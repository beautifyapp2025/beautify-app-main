"use client"

import { createContext, useContext, useEffect, useState } from 'react'

interface Tenant {
  id: string
  name: string
  subdomain: string
  contact_email: string
  contact_phone: string | null
  address: string | null
  primary_color: string
  secondary_color: string
  plan: string
  active: boolean
  logo: string | null
  settings: any
}

interface TenantContextType {
  tenant: Tenant | null
  loading: boolean
  error: string | null
}

const TenantContext = createContext<TenantContextType | undefined>(undefined)

export function TenantProvider({ 
  children, 
  tenantSlug 
}: { 
  children: React.ReactNode
  tenantSlug?: string 
}) {
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const loadTenant = async () => {
      try {
        setLoading(true)
        setError(null)

        console.log('🔍 ===== CARREGANDO TENANT =====')

        // Verificar se Supabase está configurado
        try {
          const { supabase } = await import('@/lib/supabase')
          
          // Obter subdomínio
          let subdomain = tenantSlug || ''
          
          if (!subdomain && typeof window !== 'undefined') {
            // Verificar parâmetro tenant na URL primeiro
            const urlParams = new URLSearchParams(window.location.search)
            const tenantParam = urlParams.get('tenant')
            
            if (tenantParam) {
              subdomain = tenantParam
              console.log('📍 Subdomínio obtido da URL:', subdomain)
            } else {
              // Extrair do hostname
              const hostname = window.location.hostname
              console.log('🌐 Hostname:', hostname)
              
              if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
                // Desenvolvimento - usar tenant padrão ou primeiro disponível
                console.log('🏠 Ambiente de desenvolvimento detectado')
                
                // Buscar primeiro tenant ativo
                const { data: firstTenant, error: firstTenantError } = await supabase
                  .from('tenants')
                  .select('subdomain')
                  .eq('active', true)
                  .limit(1)
                  .single()

                if (!firstTenantError && firstTenant) {
                  subdomain = firstTenant.subdomain
                  console.log('🎯 Usando primeiro tenant disponível:', subdomain)
                } else {
                  subdomain = 'demo'
                  console.log('🎯 Usando tenant padrão: demo')
                }
              } else {
                // Produção - extrair subdomínio
                const parts = hostname.split('.')
                if (parts.length > 2) {
                  subdomain = parts[0]
                  console.log('🏢 Subdomínio extraído do hostname:', subdomain)
                }
              }
            }
          }

          if (!subdomain) {
            console.error('❌ Subdomínio não identificado')
            setError('Subdomínio não identificado')
            return
          }

          console.log('🔍 Buscando tenant:', subdomain)

          // Buscar tenant no banco
          const { data, error: fetchError } = await supabase
            .from('tenants')
            .select('*')
            .eq('subdomain', subdomain)
            .eq('active', true)
            .single()

          if (fetchError) {
            console.error('❌ Erro ao buscar tenant:', fetchError)
            
            if (fetchError.code === 'PGRST116') {
              setError(`Salão "${subdomain}" não encontrado ou inativo`)
            } else {
              setError('Erro ao carregar dados do salão')
            }
            return
          }

          if (!data) {
            console.error('❌ Tenant não encontrado')
            setError('Salão não encontrado')
            return
          }

          console.log('✅ Tenant carregado:', data.name)
          console.log('📊 Settings:', data.settings)
          
          if (data.settings?.employees) {
            console.log('👥 Funcionários encontrados:', data.settings.employees.length)
            console.log('🔧 Profissionais:', data.settings.employees.filter((emp: any) => emp.role === 'professional').length)
          }

          setTenant(data)

        } catch (supabaseError) {
          console.error('❌ Erro ao importar/usar Supabase:', supabaseError)
          setError('Erro de configuração do banco de dados. Verifique as variáveis de ambiente.')
        }

      } catch (err) {
        console.error('❌ Erro inesperado:', err)
        setError('Erro inesperado ao carregar salão')
      } finally {
        setLoading(false)
      }
    }

    loadTenant()
  }, [mounted, tenantSlug])

  // Renderizar estado de loading consistente durante hidratação
  if (!mounted) {
    return (
      <TenantContext.Provider value={{ tenant: null, loading: true, error: null }}>
        <div suppressHydrationWarning>
          {children}
        </div>
      </TenantContext.Provider>
    )
  }

  return (
    <TenantContext.Provider value={{ tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  const context = useContext(TenantContext)
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider')
  }
  return context
}