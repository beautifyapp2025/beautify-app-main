"use client"

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/components/layout/TenantProvider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  User, 
  UserCheck, 
  Shield, 
  Sparkles, 
  ArrowRight, 
  CheckCircle,
  Info,
  Play
} from 'lucide-react'
import Link from 'next/link'

export default function DemoPage() {
  const { user } = useAuth()
  const { tenant } = useTenant()
  const [step, setStep] = useState(1)

  const demoSteps = [
    {
      id: 1,
      title: "Criar Conta de Cliente",
      description: "Primeiro, vamos criar uma conta de cliente para testar o sistema",
      userType: "client",
      icon: User,
      color: "bg-blue-600",
      instructions: [
        "Clique em 'Ir para Registro'",
        "Preencha: Nome, Email, Senha",
        "Selecione 'Cliente' como tipo de usuário",
        "Clique em 'Criar Conta'"
      ]
    },
    {
      id: 2,
      title: "Criar Conta de Secretária",
      description: "Agora vamos criar uma conta de secretária/admin",
      userType: "secretary",
      icon: Shield,
      color: "bg-pink-600",
      instructions: [
        "Faça logout da conta de cliente",
        "Vá para registro novamente",
        "Preencha: Nome, Email, Senha",
        "Selecione 'Secretária/Admin' como tipo",
        "Clique em 'Criar Conta'"
      ]
    },
    {
      id: 3,
      title: "Criar Conta de Profissional",
      description: "Por último, vamos criar uma conta de profissional",
      userType: "professional",
      icon: UserCheck,
      color: "bg-purple-600",
      instructions: [
        "Faça logout da conta anterior",
        "Vá para registro novamente",
        "Preencha: Nome, Email, Senha",
        "Selecione 'Profissional' como tipo",
        "Clique em 'Criar Conta'"
      ]
    }
  ]

  const features = [
    {
      title: "Dashboard do Cliente",
      description: "Visualizar agendamentos, histórico e fazer novos agendamentos",
      path: "/client/dashboard"
    },
    {
      title: "Dashboard da Secretária",
      description: "Gerenciar clientes, agendamentos, serviços e ver relatórios",
      path: "/secretary/dashboard"
    },
    {
      title: "Dashboard do Profissional",
      description: "Ver agenda do dia, confirmar agendamentos e gerenciar horários",
      path: "/professional/dashboard"
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-pink-600 p-2 rounded-lg mr-3">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {tenant?.name || 'Beautify App'} - Demo
                </h1>
                <p className="text-xs text-gray-500">Demonstração do Sistema</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="outline">Voltar ao Início</Button>
              </Link>
              <Link href="/auth">
                <Button className="bg-pink-600 hover:bg-pink-700">
                  Ir para Registro
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Demonstração do Sistema
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Siga os passos abaixo para testar todas as funcionalidades do sistema de agendamento
          </p>
        </div>

        {/* Demo Steps */}
        <div className="mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">
            Passo a Passo para Testar
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {demoSteps.map((demoStep, index) => {
              const Icon = demoStep.icon
              const isCompleted = step > demoStep.id
              const isCurrent = step === demoStep.id
              
              return (
                <Card key={demoStep.id} className={`relative ${isCurrent ? 'ring-2 ring-pink-500' : ''}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-lg ${demoStep.color}`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <Badge variant={isCompleted ? "default" : isCurrent ? "secondary" : "outline"}>
                        {isCompleted ? "Concluído" : isCurrent ? "Atual" : "Pendente"}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg">{demoStep.title}</CardTitle>
                    <CardDescription>{demoStep.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {demoStep.instructions.map((instruction, idx) => (
                        <div key={idx} className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                            {idx + 1}
                          </div>
                          <p className="text-sm text-gray-600">{instruction}</p>
                        </div>
                      ))}
                    </div>
                    
                    {isCurrent && (
                      <div className="mt-4">
                        <Link href="/auth">
                          <Button className="w-full bg-pink-600 hover:bg-pink-700">
                            <Play className="h-4 w-4 mr-2" />
                            Começar Este Passo
                          </Button>
                        </Link>
                      </div>
                    )}
                    
                    {isCompleted && (
                      <div className="mt-4 flex items-center text-green-600">
                        <CheckCircle className="h-4 w-4 mr-2" />
                        <span className="text-sm font-medium">Passo concluído</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
          
          <div className="text-center mt-8">
            <div className="flex items-center justify-center space-x-4">
              <Button
                variant="outline"
                onClick={() => setStep(Math.max(1, step - 1))}
                disabled={step === 1}
              >
                Passo Anterior
              </Button>
              <span className="text-sm text-gray-500">
                Passo {step} de {demoSteps.length}
              </span>
              <Button
                onClick={() => setStep(Math.min(demoSteps.length, step + 1))}
                disabled={step === demoSteps.length}
                className="bg-pink-600 hover:bg-pink-700"
              >
                Próximo Passo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>

        {/* Features Overview */}
        <div className="mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">
            O que você pode testar
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" className="w-full" disabled>
                    Disponível após criar contas
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Important Notes */}
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <div className="flex items-center">
              <Info className="h-5 w-5 text-blue-600 mr-2" />
              <CardTitle className="text-blue-900">Notas Importantes</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-blue-800">
            <ul className="space-y-2">
              <li className="flex items-start">
                <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-blue-600" />
                <span>Quando um cliente se cadastra, secretárias e profissionais recebem notificação automática</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-blue-600" />
                <span>O sistema verifica automaticamente se o email já foi cadastrado</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-blue-600" />
                <span>Cada tipo de usuário tem um dashboard específico com funcionalidades adequadas</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-blue-600" />
                <span>O sistema é multi-tenant, permitindo múltiplos salões na mesma plataforma</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center mt-12">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            Pronto para começar?
          </h3>
          <p className="text-gray-600 mb-8">
            Crie suas contas de teste e explore todas as funcionalidades
          </p>
          <Link href="/auth">
            <Button size="lg" className="bg-pink-600 hover:bg-pink-700">
              Começar Demonstração
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}