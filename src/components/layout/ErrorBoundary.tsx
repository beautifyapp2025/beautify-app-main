"use client"

import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, RefreshCw, Wifi } from 'lucide-react'

export function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const { error, retry, loading } = useAuth()

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-red-100 rounded-full w-fit">
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-red-900">Erro de Conectividade</CardTitle>
            <CardDescription className="text-red-700">
              {error}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 space-y-2">
              <div className="flex items-center">
                <Wifi className="h-4 w-4 mr-2" />
                <span>Verifique sua conexão com a internet</span>
              </div>
              <div className="flex items-center">
                <RefreshCw className="h-4 w-4 mr-2" />
                <span>Tente novamente em alguns segundos</span>
              </div>
            </div>
            
            <Button 
              onClick={retry} 
              disabled={loading}
              className="w-full bg-pink-600 hover:bg-pink-700"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Reconectando...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Tentar Novamente
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}