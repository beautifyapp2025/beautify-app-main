import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 === CRIANDO FUNCIONÁRIO COM AUTH ===')
    
    const body = await request.json()
    const { email, password, name, role, tenantId, specialty } = body

    console.log('📝 Dados recebidos:', { email, name, role, tenantId })

    // Validações
    if (!email || !password || !name || !role || !tenantId) {
      return NextResponse.json(
        { error: 'Dados obrigatórios não fornecidos' },
        { status: 400 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. CRIAR USUÁRIO NO SUPABASE AUTH
    console.log('🔐 Criando usuário no Auth...')
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Confirmar email automaticamente
      user_metadata: {
        name,
        role,
        tenant_id: tenantId,
        specialty: specialty || null
      }
    })

    if (authError) {
      console.error('❌ Erro ao criar usuário no Auth:', authError)
      return NextResponse.json(
        { error: `Erro ao criar usuário: ${authError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Usuário criado no Auth:', authUser.user?.id)

    // 2. CRIAR PERFIL NA TABELA PROFILES
    console.log('👤 Criando perfil na tabela...')
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: authUser.user!.id,
        name: name.trim(),
        role,
        clinic_id: tenantId,
        is_active: true
      })
      .select()
      .single()

    if (profileError) {
      console.error('❌ Erro ao criar perfil:', profileError)
      
      // Se falhou ao criar perfil, deletar usuário do Auth para manter consistência
      await supabaseAdmin.auth.admin.deleteUser(authUser.user!.id)
      
      return NextResponse.json(
        { error: `Erro ao criar perfil: ${profileError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Perfil criado:', profile)

    return NextResponse.json({
      success: true,
      message: 'Funcionário criado com sucesso!',
      user: {
        id: authUser.user!.id,
        email: authUser.user!.email,
        name,
        role,
        clinic_id: tenantId
      }
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao criar funcionário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}