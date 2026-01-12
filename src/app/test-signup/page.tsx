"use client"

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function TestSignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const testSignup = async () => {
    setLoading(true)
    setResult(null)

    try {
      console.log('🧪 Testando criação de conta...')
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            user_type: 'client',
          }
        }
      })

      console.log('📊 Resultado:', { data, error })
      setResult({ data, error })

      if (error) {
        toast.error('Erro: ' + error.message)
      } else {
        toast.success('Conta criada com sucesso!')
        
        // Se o usuário foi criado, tentar criar perfil
        if (data.user) {
          await createProfile(data.user.id)
        }
      }
    } catch (error) {
      console.error('❌ Erro no teste:', error)
      setResult({ error })
      toast.error('Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  const createProfile = async (userId: string) => {
    try {
      console.log('🔧 Criando perfil para:', userId)

      // Buscar tenant demo
      let { data: tenant } = await supabase
        .from('tenants')
        .select('id')
        .eq('subdomain', 'demo')
        .single()

      if (!tenant) {
        // Criar tenant demo se não existir
        const { data: newTenant } = await supabase
          .from('tenants')
          .insert({
            name: 'Salão Demo',
            subdomain: 'demo',
            contact_email: 'demo@beautify.app',
            primary_color: '#ec4899',
            secondary_color: '#8b5cf6',
            plan: 'basic'
          })
          .select()
          .single()
        
        tenant = newTenant
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: email,
          full_name: fullName,
          user_type: 'client',
          tenant_id: tenant?.id
        })
        .select()
        .single()

      console.log('📊 Resultado do perfil:', { profileData, profileError })
      
      if (profileError) {
        toast.error('Erro ao criar perfil: ' + profileError.message)
      } else {
        toast.success('Perfil criado com sucesso!')
      }
    } catch (error) {
      console.error('❌ Erro ao criar perfil:', error)
    }
  }

  const testConnection = async () => {
    try {
      console.log('🔗 Testando conexão com Supabase...')
      
      const { data, error } = await supabase
        .from('tenants')
        .select('count')
        .limit(1)

      console.log('📊 Teste de conexão:', { data, error })
      
      if (error) {
        toast.error('Erro de conexão: ' + error.message)
      } else {
        toast.success('Conexão OK!')
      }
    } catch (error) {
      console.error('❌ Erro de conexão:', error)
      toast.error('Erro de conexão')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 p-8">
      <div className="max-w-2xl mx-auto">
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Teste de Criação de Conta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testConnection} variant="outline" className="w-full">
              Testar Conexão com Supabase
            </Button>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="fullName">Nome Completo</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                />
              </div>
              
              <div>
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              
              <Button 
                onClick={testSignup} 
                disabled={loading || !email || !password || !fullName}
                className="w-full bg-pink-600 hover:bg-pink-700"
              >
                {loading ? 'Testando...' : 'Testar Criação de Conta'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardHeader>
              <CardTitle>Resultado do Teste</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}