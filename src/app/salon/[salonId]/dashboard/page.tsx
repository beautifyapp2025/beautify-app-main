"use client"

import { useAuth } from '@/contexts/AuthContext'
import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'

export default function SalonDashboardPage() {
  const { user, profile, loading, signOut } = useAuth()
  const params = useParams()
  const salonId = params.salonId as string
  const [salon, setSalon] = useState<any>(null)
  const [salonLoading, setSalonLoading] = useState(true)

  useEffect(() => {
    if (salonId) {
      loadSalon()
    }
  }, [salonId])

  const loadSalon = async () => {
    try {
      const { data, error } = await supabase
        .from('clinics')
        .select('*')
        .eq('id', salonId)
        .single()

      if (error) {
        console.error('❌ Erro ao carregar salão:', error)
        return
      }

      setSalon(data)
    } catch (error) {
      console.error('❌ Erro inesperado:', error)
    } finally {
      setSalonLoading(false)
    }
  }

  if (loading || salonLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Carregando salão...</div>
      </div>
    )
  }

  if (!user) {
    window.location.href = `/salon/${salonId}/login`
    return null
  }

  // Verificar se o usuário tem acesso a este salão
  if (profile && profile.clinic_id !== salonId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-bold text-red-600 mb-4">Acesso Negado</h2>
            <p>Você não tem acesso a este salão.</p>
            <Button onClick={signOut} className="mt-4">
              Fazer logout
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl text-pink-600">
              🎉 Bem-vindo ao {salon?.name || 'Salão'}!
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
                  <p><strong>Email:</strong> {user.email}</p>
                  <p><strong>Função:</strong> {profile?.role}</p>
                  <p><strong>Status:</strong> {profile?.is_active ? 'Ativo' : 'Inativo'}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>🏢 Informações do Salão</CardTitle>
                </CardHeader>
                <CardContent>
                  <p><strong>Nome:</strong> {salon?.name}</p>
                  <p><strong>Email:</strong> {salon?.email}</p>
                  <p><strong>Telefone:</strong> {salon?.phone}</p>
                  <p><strong>CNPJ:</strong> {salon?.cnpj || 'Não informado'}</p>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>🚀 Próximos Passos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button className="bg-pink-600 hover:bg-pink-700">
                      📅 Ver Agendamentos
                    </Button>
                    <Button className="bg-purple-600 hover:bg-purple-700">
                      👥 Gerenciar Clientes
                    </Button>
                    <Button className="bg-blue-600 hover:bg-blue-700">
                      💰 Relatórios
                    </Button>
                  </div>
                  
                  <div className="mt-6">
                    <Button 
                      onClick={signOut}
                      variant="outline"
                      className="border-pink-600 text-pink-600 hover:bg-pink-50"
                    >
                      Sair do Salão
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