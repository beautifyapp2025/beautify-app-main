"use client"

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        console.log('🔄 Processando callback de autenticação...')
        
        // Verificar se há parâmetros de confirmação na URL
        const token = searchParams?.get('token')
        const type = searchParams?.get('type')
        const error = searchParams?.get('error')
        const errorDescription = searchParams?.get('error_description')
        
        console.log('🔗 Parâmetros da URL:', { token: !!token, type, error })

        // Se há erro na URL
        if (error) {
          console.error('❌ Erro na URL:', error, errorDescription)
          setStatus('error')
          setMessage(errorDescription || error)
          return
        }

        // Se há token de confirmação
        if (token && type) {
          console.log('📧 Processando confirmação de email...')
          
          const { data, error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: type as any
          })

          if (verifyError) {
            console.error('❌ Erro na confirmação:', verifyError)
            setStatus('error')
            setMessage('Erro ao confirmar email: ' + verifyError.message)
            return
          }

          if (data.user) {
            console.log('✅ Email confirmado com sucesso')
            setStatus('success')
            setMessage('Email confirmado com sucesso! Redirecionando...')
            toast.success('Email confirmado! Bem-vindo!')
            
            // Redirecionar após confirmação
            setTimeout(() => {
              router.push('/dashboard')
            }, 2000)
            return
          }
        }

        // Verificar sessão atual
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError) {
          console.error('❌ Erro na sessão:', sessionError)
          setStatus('error')
          setMessage('Erro na autenticação: ' + sessionError.message)
          return
        }

        if (sessionData.session) {
          console.log('✅ Sessão ativa encontrada')
          setStatus('success')
          setMessage('Autenticação realizada com sucesso!')
          
          // Redirecionar para dashboard
          setTimeout(() => {
            router.push('/dashboard')
          }, 2000)
        } else {
          console.log('⚠️ Nenhuma sessão encontrada, redirecionando para login')
          setStatus('success')
          setMessage('Redirecionando para login...')
          
          setTimeout(() => {
            router.push('/auth')
          }, 2000)
        }
      } catch (error) {
        console.error('❌ Erro inesperado no callback:', error)
        setStatus('error')
        setMessage('Erro inesperado na autenticação')
      }
    }

    handleAuthCallback()
  }, [router, searchParams])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {status === 'loading' && <Loader2 className="h-12 w-12 animate-spin text-blue-600" />}
            {status === 'success' && <CheckCircle className="h-12 w-12 text-green-600" />}
            {status === 'error' && <XCircle className="h-12 w-12 text-red-600" />}
          </div>
          <CardTitle>
            {status === 'loading' && 'Processando...'}
            {status === 'success' && 'Sucesso!'}
            {status === 'error' && 'Erro'}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="text-center">
          <p className="text-gray-600 mb-4">{message}</p>
          
          {status === 'error' && (
            <Button onClick={() => router.push('/auth')} className="w-full">
              Voltar para Login
            </Button>
          )}
          
          {status === 'success' && (
            <p className="text-sm text-gray-500">
              Você será redirecionado automaticamente...
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
          </div>
          <CardTitle>Carregando...</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-gray-600">Processando autenticação...</p>
        </CardContent>
      </Card>
    </div>
  )
}

export default function AuthCallback() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AuthCallbackContent />
    </Suspense>
  )
}