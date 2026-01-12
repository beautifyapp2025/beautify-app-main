import React from 'react'
import { Home, History, User } from 'lucide-react'

interface BottomNavigationProps {
  currentView: 'home' | 'history' | 'profile'
  onHomeClick: () => void
  onHistoryClick: () => void
  onProfileClick: () => void
}

export function BottomNavigation({
  currentView,
  onHomeClick,
  onHistoryClick,
  onProfileClick
}: BottomNavigationProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-800 border-t border-gray-600 px-4 py-2">
      <div className="flex justify-around items-center max-w-md mx-auto">
        <button
          onClick={onHomeClick}
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
            currentView === 'home' 
              ? 'text-pink-400 bg-pink-400/10' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Home className="h-5 w-5 mb-1" />
          <span className="text-xs">Início</span>
        </button>
        
        <button
          onClick={onHistoryClick}
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
            currentView === 'history' 
              ? 'text-pink-400 bg-pink-400/10' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <History className="h-5 w-5 mb-1" />
          <span className="text-xs">Histórico</span>
        </button>
        
        <button
          onClick={onProfileClick}
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
            currentView === 'profile' 
              ? 'text-pink-400 bg-pink-400/10' 
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <User className="h-5 w-5 mb-1" />
          <span className="text-xs">Perfil</span>
        </button>
      </div>
    </div>
  )
}