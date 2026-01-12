import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: NextRequest) {
  console.log('🔄 === API FUNCIONANDO - CRIANDO FUNCIONÁRIO ===')
  
  try {
    const body = await request.json()
    console.log('📝 Dados recebidos:', body)
    
    const { tenantId, email, password, name, role, specialty } = body

    // Validações
    if (!tenantId || !email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Dados obrigatórios não fornecidos' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Senha deve ter pelo menos 6 caracteres' },
        { status: 400 }
      )
    }

    // Cliente admin do Supabase
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // 1. Verificar tenant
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

    // 2. Criar usuário
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email.trim(),
      password: password.trim(),
      email_confirm: true,
      user_metadata: {
        name: name.trim(),
        role,
        tenant_id: tenantId,
        specialty: specialty?.trim() || null
      }
    })

    if (authError) {
      console.error('❌ Erro ao criar usuário:', authError)
      return NextResponse.json(
        { error: `Erro ao criar usuário: ${authError.message}` },
        { status: 400 }
      )
    }

    // 3. Criar perfil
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
      await supabaseAdmin.auth.admin.deleteUser(authUser.user!.id)
      return NextResponse.json(
        { error: `Erro ao criar perfil: ${profileError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Funcionário criado com sucesso!')

    return NextResponse.json({
      success: true,
      message: `${name} foi adicionado como ${role} ao salão ${tenant.name}`,
      employee: {
        id: authUser.user!.id,
        email: authUser.user!.email,
        name,
        role,
        clinic_id: tenantId,
        specialty: specialty?.trim() || null
      },
      loginUrl: `/admin-login/${tenant.subdomain}`
    })

  } catch (error) {
    console.error('❌ Erro inesperado:', error)
    return NextResponse.json(
      { error: 'Erro interno: ' + (error as Error).message },
      { status: 500 }
    )
  }
}