import React from 'react'
import { User, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Professional {
  id: string
  name: string
  role: string
  specialty?: string
  image?: string
}

interface ProfessionalSelectionModalProps {
  professionals: Professional[]
  selectedProfessional: Professional | null
  onSelect: (professional: Professional) => void
}

export function ProfessionalSelectionModal({
  professionals,
  selectedProfessional,
  onSelect
}: ProfessionalSelectionModalProps) {
  // Adicionar opção "sem preferência"
  const anyProfessional = {
    id: 'any',
    name: 'Sem preferência',
    role: 'any',
    specialty: 'Qualquer profissional disponível'
  }

  const allProfessionals = [anyProfessional, ...professionals]

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-4">Selecionar Profissional</h2>
      
      <div className="space-y-3">
        {allProfessionals.map((professional) => (
          <Button
            key={professional.id}
            onClick={() => onSelect(professional)}
            variant="outline"
            className={`w-full p-4 h-auto text-left border-gray-600 hover:bg-gray-700 ${
              selectedProfessional?.id === professional.id ? 'bg-pink-600/20 border-pink-400' : ''
            }`}
          >
            <div className="flex items-start">
              {professional.image ? (
                <img 
                  src={professional.image} 
                  alt={professional.name}
                  className="w-10 h-10 rounded-full mr-3"
                />
              ) : (
                <div className="w-10 h-10 bg-pink-600 rounded-full flex items-center justify-center mr-3">
                  {professional.id === 'any' ? (
                    <Star className="h-5 w-5 text-white" />
                  ) : (
                    <User className="h-5 w-5 text-white" />
                  )}
                </div>
              )}
              <div className="flex-1">
                <h3 className="font-medium text-white">{professional.name}</h3>
                {professional.specialty && (
                  <p className="text-gray-400 text-sm">{professional.specialty}</p>
                )}
              </div>
            </div>
          </Button>
        ))}
      </div>
    </div>
  )
}