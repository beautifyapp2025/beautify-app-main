import React from 'react'
import { Sparkles, Clock, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Service {
  name: string
  duration: number
  price: number
  description: string
}

interface ServiceSelectionModalProps {
  services: Service[]
  onSelect: (service: Service) => void
}

export function ServiceSelectionModal({
  services,
  onSelect
}: ServiceSelectionModalProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-4">Selecionar Serviço</h2>
      
      {services.length === 0 ? (
        <div className="text-center py-8">
          <Sparkles className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400">Nenhum serviço disponível</p>
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((service, index) => (
            <Button
              key={index}
              onClick={() => onSelect(service)}
              variant="outline"
              className="w-full p-4 h-auto text-left border-gray-600 hover:bg-gray-700"
            >
              <div className="flex items-start">
                <Sparkles className="h-5 w-5 text-pink-400 mr-3 mt-1" />
                <div className="flex-1">
                  <h3 className="font-medium text-white">{service.name}</h3>
                  <p className="text-gray-400 text-sm mb-2">{service.description}</p>
                  <div className="flex items-center space-x-4 text-sm">
                    <div className="flex items-center text-gray-400">
                      <Clock className="h-3 w-3 mr-1" />
                      <span>{service.duration} min</span>
                    </div>
                    <div className="flex items-center text-green-400">
                      <DollarSign className="h-3 w-3 mr-1" />
                      <span>R$ {service.price.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}