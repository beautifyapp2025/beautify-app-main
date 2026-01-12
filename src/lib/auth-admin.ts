import { supabase } from '@/lib/supabase'

export interface AdminProfile {
  id: string
  name: string
  role: 'admin' | 'secretary' | 'professional'
  clinic_id: string
  is_active: boolean
  email?: string
}

export class AdminAuth {
  static async checkAdminAccess(tenantSlug: string, requiredRole?: string[]): Promise<AdminProfile | null> {
    try {
      // 1. Verificar se usuário está logado
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        console.log('❌ Usuário não logado')
        return null
      }

      // 2. Buscar tenant
      const { data: tenant } = await supabase
        .from('tenants')
        .select('id')
        .eq('subdomain', tenantSlug)
        .single()

      if (!tenant) {
        console.log('❌ Tenant não encontrado')
        return null
      }

      // 3. Verificar se usuário tem perfil administrativo neste salão
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .eq('clinic_id', tenant.id)
        .in('role', ['admin', 'secretary', 'professional'])
        .eq('is_active', true)
        .single()

      if (!profile) {
        console.log('❌ Perfil administrativo não encontrado')
        return null
      }

      // 4. Verificar role específico se necessário
      if (requiredRole && !requiredRole.includes(profile.role)) {
        console.log('❌ Role insuficiente:', profile.role, 'Requerido:', requiredRole)
        return null
      }

      console.log('✅ Acesso administrativo autorizado:', profile.role)
      return {
        ...profile,
        email: session.user.email
      }

    } catch (error) {
      console.error('❌ Erro na verificação de acesso:', error)
      return null
    }
  }

  static async createAdminProfile(
    userId: string, 
    tenantId: string, 
    name: string, 
    role: 'admin' | 'secretary' | 'professional'
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          name: name.trim(),
          role,
          clinic_id: tenantId,
          is_active: true
        })

      if (error) {
        console.error('❌ Erro ao criar perfil admin:', error)
        return false
      }

      console.log('✅ Perfil administrativo criado:', role)
      return true
    } catch (error) {
      console.error('❌ Erro inesperado ao criar perfil admin:', error)
      return false
    }
  }
}