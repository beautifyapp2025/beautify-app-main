"use client"

import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'

export default function DebugAuthPage() {
  const { user, profile, loading } = useAuth()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    window.location.reload()
  }

  const handleForceUpdateRole = async () => {
    if (!user) return
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: 'super_admin' })
        .eq('id', user.id)

      if (error) {
        console.error('Erro ao atualizar role:', error)
        alert('Erro: ' + error.message)
      } else {
        alert('Role atualizado! Recarregue a página.')
      }
    } catch (error) {
      console.error('Erro:', error)
      alert('Erro inesperado')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Debug - Estado da Autenticação
              <Button 
                size="sm" 
                variant="outline"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Loading State:</h3>
              <p className="font-mono bg-gray-100 p-2 rounded">
                {loading ? 'true' : 'false'}
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">User:</h3>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {user ? JSON.stringify({
                  id: user.id,
                  email: user.email,
                  created_at: user.created_at
                }, null, 2) : 'null'}
              </pre>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Profile:</h3>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {profile ? JSON.stringify(profile, null, 2) : 'null'}
              </pre>
            </div>

            {user && (
              <div className="space-y-2">
                <Button 
                  onClick={handleForceUpdateRole}
                  className="w-full"
                >
                  Forçar Atualização para Super Admin
                </Button>
                
                <Button 
                  onClick={() => window.location.href = '/super-admin/login'}
                  variant="outline"
                  className="w-full"
                >
                  Ir para Super Admin Login
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}