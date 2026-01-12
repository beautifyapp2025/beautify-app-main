import React from 'react'
import { Building2, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Unit {
  id: string
  name: string
  address: string
  description: string
}

interface UnitSelectionModalProps {
  units: Unit[]
  selectedUnit: Unit | null
  onSelect: (unit: Unit) => void
}

export function UnitSelectionModal({
  units,
  selectedUnit,
  onSelect
}: UnitSelectionModalProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-4">Selecionar Unidade</h2>
      
      {units.length === 0 ? (
        <div className="text-center py-8">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400">Nenhuma unidade disponível</p>
        </div>
      ) : (
        <div className="space-y-3">
          {units.map((unit) => (
            <Button
              key={unit.id}
              onClick={() => onSelect(unit)}
              variant="outline"
              className={`w-full p-4 h-auto text-left border-gray-600 hover:bg-gray-700 ${
                selectedUnit?.id === unit.id ? 'bg-pink-600/20 border-pink-400' : ''
              }`}
            >
              <div className="flex items-start">
                <Building2 className="h-5 w-5 text-pink-400 mr-3 mt-1" />
                <div className="flex-1">
                  <h3 className="font-medium text-white">{unit.name}</h3>
                  <div className="flex items-center text-gray-400 text-sm mt-1">
                    <MapPin className="h-3 w-3 mr-1" />
                    <span>{unit.address}</span>
                  </div>
                  {unit.description && (
                    <p className="text-gray-400 text-sm mt-1">{unit.description}</p>
                  )}
                </div>
              </div>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}