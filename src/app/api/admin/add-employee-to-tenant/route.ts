import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('👤 === CRIANDO FUNCIONÁRIO ===')
    
    const body = await request.json()
    const { tenantId, email, password, name, role, specialty } = body

    console.log('📝 Dados recebidos:', {
      tenantId,
      email,
      name,
      role,
      specialty
    })

    // 1. CRIAR USUÁRIO NO AUTH
    console.log('🔐 Criando usuário no Auth...')
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password: password.trim()
    })

    if (authError) {
      console.error('❌ Erro no Auth:', authError)
      
      if (authError.message.includes('already registered')) {
        return NextResponse.json(
          { success: false, error: 'Email já está em uso' },
          { status: 400 }
        )
      }
      
      return NextResponse.json(
        { success: false, error: authError.message },
        { status: 400 }
      )
    }

    if (!authData.user) {
      console.error('❌ Usuário não foi criado no Auth')
      return NextResponse.json(
        { success: false, error: 'Usuário não foi criado' },
        { status: 400 }
      )
    }

    console.log('✅ Usuário criado no Auth!')
    console.log('🆔 User ID:', authData.user.id)

    // 2. CRIAR PERFIL NA TABELA PROFILES
    console.log('👤 Criando perfil na tabela profiles...')
    const profileData = {
      id: authData.user.id,
      name: name.trim(),
      role: role,
      clinic_id: tenantId,
      is_active: true
    }
    
    console.log('📤 Dados do perfil:', profileData)

    const { data: profileResult, error: profileError } = await supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error('❌ Erro ao criar perfil:', profileError)
      return NextResponse.json(
        { success: false, error: 'Erro ao criar perfil: ' + profileError.message },
        { status: 400 }
      )
    }

    console.log('✅ Perfil criado com sucesso!')
    console.log('📋 Dados do perfil:', profileResult)

    // 3. VERIFICAR SE O PERFIL FOI SALVO
    console.log('🔍 Verificando se perfil foi salvo...')
    const { data: profileCheck, error: profileCheckError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .eq('clinic_id', tenantId)
      .single()

    if (profileCheckError) {
      console.error('❌ Erro ao verificar perfil:', profileCheckError)
    } else {
      console.log('✅ Perfil verificado:', profileCheck.name)
    }

    return NextResponse.json({
      success: true,
      user_id: authData.user.id,
      message: 'Funcionário criado com sucesso',
      profile: profileResult
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao criar funcionário:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}