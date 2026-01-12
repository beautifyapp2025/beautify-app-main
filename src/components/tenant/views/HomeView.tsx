import React from 'react'
import { Building2, User, Calendar, Sparkles, ChevronRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { format, parseISO } from 'date-fns'

interface Unit {
  id: string
  name: string
  address: string
  description: string
}

interface Professional {
  id: string
  name: string
  role: string
  specialty?: string
  image?: string
}

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

interface HomeViewProps {
  tenant: any
  user: any
  profile: any
  booking: {
    unit: Unit | null
    professional: Professional | null
    service: Service | null
    date: string
    time: string
  }
  backgroundStyle: React.CSSProperties
  onOpenModal: (type: string) => void
  onBookingConfirm: () => void
  onShowAuthModal: () => void
  isBooking: boolean
}

export function HomeView({
  tenant,
  user,
  profile,
  booking,
  backgroundStyle,
  onOpenModal,
  onBookingConfirm,
  onShowAuthModal,
  isBooking
}: HomeViewProps) {
  if (!tenant) {
    return <div>Carregando informações...</div>
  }
  
  // Helper function to determine if all booking info is complete
  const canProceedToBooking = () => {
    return booking.unit && booking.professional && booking.service && booking.date && booking.time
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white relative">
      {/* Background - Custom image or elegant gradient */}
      <div className="absolute inset-0" style={backgroundStyle} />
      
      {/* Dark overlay for text readability */}
      <div className="absolute inset-0 bg-black/50" />
      
      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 pb-20">
        {/* Logo */}
        <div className="mb-8">
          {tenant.logo ? (
            <img 
              src={tenant.logo} 
              alt={tenant.name}
              className="w-32 h-32 rounded-full object-cover border-4 border-white/20 shadow-2xl"
            />
          ) : (
            <div 
              className="w-32 h-32 rounded-full flex items-center justify-center border-4 border-white/20 shadow-2xl"
              style={{ backgroundColor: tenant.primary_color || '#ec4899' }}
            >
              <Sparkles className="h-16 w-16 text-white" />
            </div>
          )}
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-center mb-2">
          Agende <span style={{ color: tenant.primary_color || '#ec4899' }}>seu horário</span>
        </h1>
        
        <p className="text-gray-300 text-center mb-12 max-w-sm">
          Escolha os serviços que desejar e agende no horário que preferir
        </p>

        {/* User greeting if logged in */}
        {user && profile && (
          <div className="mb-6 text-center">
            <p className="text-white">
              Olá, <span className="font-semibold" style={{ color: tenant.primary_color || '#ec4899' }}>
                {profile.name || 'Usuário'}
              </span>! 👋
            </p>
          </div>
        )}

        {/* Booking Steps */}
        <div className="w-full max-w-md space-y-3">
          {/* Unit Selection */}
          <Card 
            className="bg-blue-900/80 backdrop-blur-md border-blue-700 cursor-pointer hover:bg-blue-800/80 transition-all"
            onClick={() => onOpenModal('unit')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center">
                <Building2 className="h-5 w-5 mr-3 text-pink-400" />
                <span className="text-white font-medium">
                  {booking.unit ? booking.unit.name : 'Selecionar unidade'}
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </CardContent>
          </Card>

          {/* Professional Selection */}
          <Card 
            className="bg-blue-900/80 backdrop-blur-md border-blue-700 cursor-pointer hover:bg-blue-800/80 transition-all"
            onClick={() => onOpenModal('professional')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center">
                <User className="h-5 w-5 mr-3 text-pink-400" />
                <span className="text-white font-medium">
                  {booking.professional ? booking.professional.name : 'Selecionar profissional'}
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </CardContent>
          </Card>

          {/* Service Selection */}
          <Card 
            className="bg-blue-900/80 backdrop-blur-md border-blue-700 cursor-pointer hover:bg-blue-800/80 transition-all"
            onClick={() => onOpenModal('service')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center">
                <Sparkles className="h-5 w-5 mr-3 text-pink-400" />
                <span className="text-white font-medium">
                  {booking.service ? booking.service.name : 'Selecionar serviço'}
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </CardContent>
          </Card>

          {/* DateTime Selection */}
          <Card 
            className="bg-blue-900/80 backdrop-blur-md border-blue-700 cursor-pointer hover:bg-blue-800/80 transition-all"
            onClick={() => onOpenModal('datetime')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center">
                <Calendar className="h-5 w-5 mr-3 text-pink-400" />
                <span className="text-white font-medium">
                  {booking.date && booking.time 
                    ? `${format(parseISO(booking.date + 'T00:00:00'), 'dd/MM/yyyy')} às ${booking.time}`
                    : 'Selecionar data e hora'
                  }
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </CardContent>
          </Card>
        </div>

        {/* Book Button */}
        {canProceedToBooking() && (
          <Button
            className="w-full max-w-md mt-8 py-3 text-lg font-semibold bg-gray-300 text-gray-800 hover:bg-gray-200"
            onClick={onBookingConfirm}
            disabled={isBooking}
          >
            {isBooking ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-800 mr-2"></div>
                Agendando...
              </>
            ) : (
              user ? 'Agendar' : 'Entrar para Agendar'
            )}
          </Button>
        )}

        {/* Login prompt if not logged in */}
        {!user && (
          <div className="mt-6 text-center">
            <p className="text-gray-300 text-sm mb-3">
              Faça login para agendar seus serviços
            </p>
            <Button
              variant="outline"
              onClick={onShowAuthModal}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Entrar / Cadastrar
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}