import React from 'react'
import { User, Mail, LogOut, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ProfileViewProps {
  user: any
  profile: any
  onSignOut: () => void
  onShowAuthModal: () => void
}

export function ProfileView({
  user,
  profile,
  onSignOut,
  onShowAuthModal
}: ProfileViewProps) {
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 pb-20">
        <div className="text-center">
          <User className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Acesse sua conta</h2>
          <p className="text-gray-400 mb-6">
            Faça login para ver suas informações pessoais
          </p>
          <Button
            onClick={onShowAuthModal}
            className="bg-pink-600 hover:bg-pink-700"
          >
            Entrar / Cadastrar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 pb-20">
      {/* Header */}
      <div className="text-center mb-8 pt-8">
        <div className="w-20 h-20 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="h-10 w-10 text-white" />
        </div>
        <h1 className="text-2xl font-bold">Meu Perfil</h1>
      </div>

      {/* Profile Info */}
      <div className="space-y-4 max-w-md mx-auto">
        <Card className="bg-slate-800 border-gray-600">
          <CardContent className="p-4">
            <div className="flex items-center mb-3">
              <User className="h-5 w-5 text-pink-400 mr-3" />
              <span className="text-gray-300">Nome</span>
            </div>
            <p className="text-white font-medium">
              {profile?.name || 'Nome não informado'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-gray-600">
          <CardContent className="p-4">
            <div className="flex items-center mb-3">
              <Mail className="h-5 w-5 text-pink-400 mr-3" />
              <span className="text-gray-300">Email</span>
            </div>
            <p className="text-white font-medium">
              {user.email}
            </p>
          </CardContent>
        </Card>

        {profile?.role && (
          <Card className="bg-slate-800 border-gray-600">
            <CardContent className="p-4">
              <div className="flex items-center mb-3">
                <Settings className="h-5 w-5 text-pink-400 mr-3" />
                <span className="text-gray-300">Tipo de conta</span>
              </div>
              <p className="text-white font-medium capitalize">
                {profile.role === 'client' ? 'Cliente' : profile.role}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Actions */}
      <div className="max-w-md mx-auto mt-8">
        <Button
          onClick={onSignOut}
          variant="outline"
          className="w-full border-red-400 text-red-400 hover:bg-red-400 hover:text-white"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair da conta
        </Button>
      </div>
    </div>
  )
}