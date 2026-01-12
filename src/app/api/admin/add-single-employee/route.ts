import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export async function POST(request: NextRequest) {
  try {
    console.log('👤 === CRIANDO FUNCIONÁRIO INDIVIDUAL ===')
    
    const body = await request.json()
    const { tenantId, email, password, name, role, specialty } = body

    console.log('📝 Dados recebidos:', { tenantId, email, name, role })

    // Validações básicas
    if (!tenantId || !email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Todos os campos são obrigatórios' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'A senha deve ter pelo menos 6 caracteres' },
        { status: 400 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. VERIFICAR SE TENANT EXISTE
    const { data: tenant, error: tenantError } = await supabaseAdmin
      .from('tenants')
      .select('id, name, subdomain')
      .eq('id', tenantId)
      .single()

    if (tenantError || !tenant) {
      console.error('❌ Tenant não encontrado:', tenantError)
      return NextResponse.json(
        { error: 'Salão não encontrado' },
        { status: 404 }
      )
    }

    // 2. VERIFICAR SE JÁ EXISTE USUÁRIO COM ESTE EMAIL
    const { data: existingUser } = await supabaseAdmin.auth.admin.listUsers()
    const emailExists = existingUser.users.some(user => user.email === email.trim())

    if (emailExists) {
      return NextResponse.json(
        { error: 'Este email já está em uso' },
        { status: 400 }
      )
    }

    // 3. VERIFICAR SE JÁ EXISTE FUNCIONÁRIO COM ESTE NOME NO SALÃO
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, name')
      .eq('clinic_id', tenantId)
      .eq('name', name.trim())
      .single()

    if (existingProfile) {
      return NextResponse.json(
        { error: 'Já existe um funcionário com este nome neste salão' },
        { status: 400 }
      )
    }

    // 4. CRIAR USUÁRIO NO SUPABASE AUTH
    console.log('🔐 Criando usuário no Auth...')
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email.trim(),
      password: password.trim(),
      email_confirm: true, // Confirmar email automaticamente
      user_metadata: {
        name: name.trim(),
        role,
        tenant_id: tenantId,
        specialty: specialty?.trim() || null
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

    // 5. CRIAR PERFIL NA TABELA PROFILES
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
      
      // Se falhou ao criar perfil, deletar usuário do Auth
      await supabaseAdmin.auth.admin.deleteUser(authUser.user!.id)
      
      return NextResponse.json(
        { error: `Erro ao criar perfil: ${profileError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Funcionário criado com sucesso!')

    return NextResponse.json({
      success: true,
      message: `${name} foi criado como ${role} no salão ${tenant.name}`,
      employee: {
        id: authUser.user!.id,
        email: authUser.user!.email,
        name,
        role,
        clinic_id: tenantId,
        specialty: specialty?.trim() || null
      },
      loginUrl: `/admin-login/${tenant.subdomain}`,
      credentials: {
        email: email.trim(),
        password: password.trim(),
        role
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