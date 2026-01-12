"use client"

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

export default function TenantDashboardPage() {
  const params = useParams()
  const tenantSlug = params.tenant as string
  
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [salon, setSalon] = useState<any>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      // 1. Verificar se está logado
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        window.location.href = `/tenant/${tenantSlug}/auth`
        return
      }

      setUser(session.user)

      // 2. Carregar dados do salão
      const { data: salonData } = await supabase
        .from('tenants')
        .select('*')
        .eq('subdomain', tenantSlug)
        .single()

      if (!salonData) {
        toast.error('Salão não encontrado')
        return
      }

      setSalon(salonData)

      // 3. Carregar perfil do usuário neste salão
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .eq('clinic_id', salonData.id)
        .single()

      if (!profileData) {
        toast.error('Você não tem acesso a este salão')
        await supabase.auth.signOut()
        window.location.href = `/tenant/${tenantSlug}/auth`
        return
      }

      setProfile(profileData)
      console.log('✅ Usuário autenticado no salão:', salonData.name)
      
    } catch (error) {
      console.error('❌ Erro na autenticação:', error)
      window.location.href = `/tenant/${tenantSlug}/auth`
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = `/tenant/${tenantSlug}/auth`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Carregando...</div>
      </div>
    )
  }

  const primaryColor = salon?.primary_color || '#ec4899'

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl" style={{ color: primaryColor }}>
              🎉 Bem-vindo ao {salon?.name}!
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>👤 Seu Perfil</CardTitle>
                </CardHeader>
                <CardContent>
                  <p><strong>Nome:</strong> {profile?.name}</p>
                  <p><strong>Email:</strong> {user?.email}</p>
                  <p><strong>Telefone:</strong> {user?.user_metadata?.phone || 'Não informado'}</p>
                  <p><strong>Status:</strong> {profile?.is_active ? 'Ativo' : 'Inativo'}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>🏢 {salon?.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p><strong>Email:</strong> {salon?.contact_email}</p>
                  <p><strong>Telefone:</strong> {salon?.contact_phone}</p>
                  <p><strong>Endereço:</strong> {salon?.address || 'Não informado'}</p>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>🚀 O que você gostaria de fazer?</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button 
                      className="hover:opacity-90" 
                      style={{ backgroundColor: primaryColor }}
                    >
                      📅 Agendar Serviço
                    </Button>
                    <Button 
                      className="hover:opacity-90" 
                      style={{ backgroundColor: salon?.secondary_color || '#8b5cf6' }}
                    >
                      📋 Meus Agendamentos
                    </Button>
                    <Button 
                      className="hover:opacity-90" 
                      style={{ backgroundColor: '#10b981' }}
                    >
                      💰 Histórico
                    </Button>
                  </div>
                  
                  <div className="mt-6">
                    <Button 
                      onClick={handleLogout}
                      variant="outline"
                      className="border-gray-400 text-gray-600 hover:bg-gray-50"
                    >
                      Sair
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}