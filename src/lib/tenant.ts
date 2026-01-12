// Sistema de tenant para múltiplos salões
export interface Tenant {
  id: string
  name: string
  subdomain: string
  logo?: string
  primary_color: string
  secondary_color: string
  contact_email: string
  contact_phone: string
  address: string
  plan: 'basic' | 'premium' | 'enterprise'
  active: boolean
  created_at: string
}

export class TenantService {
  static getCurrentTenant(): string | null {
    if (typeof window === 'undefined') return null
    
    // Extrair tenant do subdomínio ou parâmetro
    const hostname = window.location.hostname
    const subdomain = hostname.split('.')[0]
    
    // Se for localhost, pegar do localStorage para desenvolvimento
    if (hostname.includes('localhost')) {
      return localStorage.getItem('current_tenant') || 'demo'
    }
    
    return subdomain
  }

  static setTenant(tenantId: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('current_tenant', tenantId)
    }
  }

  static getTenantUrl(tenantId: string): string {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://beautify-app.com'
    return `https://${tenantId}.${baseUrl}`
  }
}