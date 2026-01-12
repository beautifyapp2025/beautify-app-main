"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { UserPlus, ArrowLeft, Loader2 } from 'lucide-react'

export default function CadastroPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmarSenha: '',
    telefone: '',
    tipo: 'client' as 'client' | 'professional' | 'secretary' | 'admin'
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // VALIDAÇÕES SIMPLES
      if (!formData.nome || !formData.email || !formData.senha) {
        toast.error('Preencha todos os campos obrigatórios')
        return
      }

      if (formData.senha.length < 6) {
        toast.error('Senha deve ter pelo menos 6 caracteres')
        return
      }

      if (formData.senha !== formData.confirmarSenha) {
        toast.error('Senhas não coincidem')
        return
      }

      console.log('🚀 INICIANDO CADASTRO SIMPLES')
      console.log('📝 Dados:', { nome: formData.nome, email: formData.email, tipo: formData.tipo })

      // PASSO 1: Criar usuário no Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.senha
      })

      if (authError) {
        console.error('❌ Erro no Auth:', authError)
        if (authError.message.includes('already registered')) {
          toast.error('Este email já está cadastrado')
        } else {
          toast.error('Erro ao criar conta: ' + authError.message)
        }
        return
      }

      if (!authData.user) {
        toast.error('Erro: Usuário não foi criado')
        return
      }

      console.log('✅ Usuário criado no Auth:', authData.user.id)

      // PASSO 2: Buscar uma clínica padrão
      const { data: clinicas, error: clinicError } = await supabase
        .from('clinics')
        .select('id')
        .limit(1)

      let clinicId = null
      if (clinicas && clinicas.length > 0) {
        clinicId = clinicas[0].id
        console.log('✅ Clínica encontrada:', clinicId)
      } else {
        // Criar clínica padrão se não existir
        console.log('⚠️ Criando clínica padrão...')
        const { data: novaClinica, error: novaClinicError } = await supabase
          .from('clinics')
          .insert([{
            name: 'Clínica Padrão',
            phone: '(11) 99999-9999',
            email: 'contato@clinica.com'
          }])
          .select('id')
          .single()

        if (novaClinicError) {
          console.error('❌ Erro ao criar clínica:', novaClinicError)
        } else {
          clinicId = novaClinica.id
          console.log('✅ Clínica padrão criada:', clinicId)
        }
      }

      // PASSO 3: Criar perfil diretamente
      console.log('👤 Criando perfil...')
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          id: authData.user.id,
          name: formData.nome,
          role: formData.tipo,
          clinic_id: clinicId,
          is_active: true
        }])

      if (profileError) {
        console.error('❌ Erro ao criar perfil:', profileError)
        toast.error('Erro ao criar perfil: ' + profileError.message)
        return
      }

      console.log('✅ Perfil criado com sucesso!')
      toast.success('Conta criada com sucesso! Faça login para continuar.')
      
      // Redirecionar para login
      router.push('/login')

    } catch (error) {
      console.error('❌ Erro inesperado:', error)
      toast.error('Erro inesperado ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 rounded-lg bg-blue-600">
                <UserPlus className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Criar Conta</CardTitle>
            <p className="text-gray-600">Preencha os dados para se cadastrar</p>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome Completo *</Label>
                <Input
                  id="nome"
                  type="text"
                  placeholder="Seu nome completo"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  type="tel"
                  placeholder="(11) 99999-9999"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipo">Tipo de Usuário</Label>
                <Select value={formData.tipo} onValueChange={(value: any) => setFormData({ ...formData, tipo: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Cliente</SelectItem>
                    <SelectItem value="professional">Profissional</SelectItem>
                    <SelectItem value="secretary">Secretária</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="senha">Senha *</Label>
                <Input
                  id="senha"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={formData.senha}
                  onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
                  required
                  minLength={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmarSenha">Confirmar Senha *</Label>
                <Input
                  id="confirmarSenha"
                  type="password"
                  placeholder="Confirme sua senha"
                  value={formData.confirmarSenha}
                  onChange={(e) => setFormData({ ...formData, confirmarSenha: e.target.value })}
                  required
                  minLength={6}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  'Criar Conta'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-2">
              <Button
                variant="link"
                onClick={() => router.push('/login')}
                className="text-blue-600"
              >
                Já tem uma conta? Faça login
              </Button>
              
              <Button
                variant="outline"
                onClick={() => router.push('/')}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao Início
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}