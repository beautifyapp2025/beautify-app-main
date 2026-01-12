"use client"

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function TestAuthPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')

  const testSignUp = async () => {
    setLoading(true)
    setResult('Testando cadastro...')
    
    try {
      console.log('🧪 TESTE: Criando usuário:', { email, password, name })
      
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            name: name
          }
        }
      })
      
      console.log('🧪 RESULTADO:', { data, error })
      
      if (error) {
        setResult(`❌ ERRO: ${error.message}`)
      } else if (data.user) {
        setResult(`✅ SUCESSO: Usuário criado com ID ${data.user.id}`)
      } else {
        setResult('⚠️ Sem erro mas sem usuário')
      }
    } catch (err) {
      console.error('🧪 ERRO INESPERADO:', err)
      setResult(`💥 ERRO INESPERADO: ${err}`)
    } finally {
      setLoading(false)
    }
  }

  const testSignIn = async () => {
    setLoading(true)
    setResult('Testando login...')
    
    try {
      console.log('🧪 TESTE: Fazendo login:', { email, password })
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      })
      
      console.log('🧪 RESULTADO:', { data, error })
      
      if (error) {
        setResult(`❌ ERRO: ${error.message}`)
      } else if (data.user) {
        setResult(`✅ SUCESSO: Login realizado para ${data.user.email}`)
      } else {
        setResult('⚠️ Sem erro mas sem usuário')
      }
    } catch (err) {
      console.error('🧪 ERRO INESPERADO:', err)
      setResult(`💥 ERRO INESPERADO: ${err}`)
    } finally {
      setLoading(false)
    }
  }

  const checkConnection = async () => {
    setLoading(true)
    setResult('Testando conexão...')
    
    try {
      console.log('🧪 TESTE: Verificando conexão Supabase')
      
      const { data, error } = await supabase.auth.getSession()
      
      console.log('🧪 SESSÃO:', { data, error })
      
      if (error) {
        setResult(`❌ ERRO DE CONEXÃO: ${error.message}`)
      } else {
        setResult(`✅ CONEXÃO OK: ${data.session ? 'Logado' : 'Não logado'}`)
      }
    } catch (err) {
      console.error('🧪 ERRO DE CONEXÃO:', err)
      setResult(`💥 ERRO DE CONEXÃO: ${err}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>🧪 TESTE DE AUTENTICAÇÃO</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label>Nome:</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
            />
          </div>
          
          <div>
            <label>Email:</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
            />
          </div>
          
          <div>
            <label>Senha:</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="sua senha"
            />
          </div>
          
          <div className="space-y-2">
            <Button onClick={checkConnection} disabled={loading} className="w-full">
              🔗 Testar Conexão
            </Button>
            
            <Button onClick={testSignUp} disabled={loading || !email || !password || !name} className="w-full">
              📝 Testar Cadastro
            </Button>
            
            <Button onClick={testSignIn} disabled={loading || !email || !password} className="w-full">
              🔐 Testar Login
            </Button>
          </div>
          
          {result && (
            <div className="p-3 bg-gray-100 rounded text-sm">
              <strong>Resultado:</strong><br />
              {result}
            </div>
          )}
          
          <div className="text-xs text-gray-500">
            ⚠️ Abra o console (F12) para ver logs detalhados
          </div>
        </CardContent>
      </Card>
    </div>
  )
}