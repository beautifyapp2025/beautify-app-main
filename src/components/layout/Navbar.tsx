"use client"

import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown'
import { Calendar, Users, Settings, LogOut, Scissors } from 'lucide-react'
import Link from 'next/link'

export function Navbar() {
  const { profile, signOut } = useAuth()

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const getNavLinks = () => {
    if (!profile) return []

    switch (profile.role) {
      case 'client':
        return [
          { href: '/client/dashboard', label: 'Meus Agendamentos', icon: Calendar },
          { href: '/client/book', label: 'Agendar Serviço', icon: Scissors },
        ]
      case 'professional':
        return [
          { href: '/professional/dashboard', label: 'Dashboard', icon: Calendar },
          { href: '/professional/appointments', label: 'Agendamentos', icon: Users },
        ]
      case 'secretary':
        return [
          { href: '/secretary/dashboard', label: 'Dashboard', icon: Calendar },
          { href: '/secretary/appointments', label: 'Gerenciar Agendamentos', icon: Users },
          { href: '/secretary/book', label: 'Novo Agendamento', icon: Scissors },
        ]
      default:
        return []
    }
  }

  const navLinks = getNavLinks()

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <Scissors className="h-8 w-8 text-pink-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">
                Estética Pro
              </span>
            </div>
            
            <div className="hidden md:ml-6 md:flex md:space-x-8">
              {navLinks.map((link) => {
                const Icon = link.icon
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {link.label}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Notificações */}
            <NotificationDropdown />

            {/* Menu do usuário */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {profile ? getInitials(profile.name) : 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium leading-none">
                    {profile?.name}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground capitalize">
                    {profile?.role === 'client' && 'Cliente'}
                    {profile?.role === 'professional' && 'Profissional'}
                    {profile?.role === 'secretary' && 'Secretária'}
                    {profile?.role === 'admin' && 'Administrador'}
                  </p>
                </div>
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configurações</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  )
}