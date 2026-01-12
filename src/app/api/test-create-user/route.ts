import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🧪 === TESTE DE CRIAÇÃO DE USUÁRIO ===')
    
    const { email, password, name, role, tenant_id } = await request.json()
    
    console.log('📝 Dados de teste:', { email, name, role, tenant_id })

    // Verificar se o tenant existe
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id, name')
      .eq('id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      console.error('❌ Tenant não encontrado:', tenantError)
      return NextResponse.json({ success: false, error: 'Tenant não encontrado' })
    }

    console.log('✅ Tenant encontrado:', tenant.name)

    // Criar usuário usando admin
    const adminClient = getSupabaseAdmin()
    
    console.log('👤 Criando usuário no auth...')
    const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({
      email: email.trim(),
      password: password.trim(),
      email_confirm: true,
      user_metadata: {
        name: name.trim(),
        role: role,
        clinic_id: tenant_id
      }
    })

    if (authError) {
      console.error('❌ Erro no auth:', authError)
      return NextResponse.json({ success: false, error: authError.message })
    }

    console.log('✅ Usuário criado no auth:', authUser.user?.id)

    // Criar perfil
    console.log('📝 Criando perfil...')
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authUser.user!.id,
        name: name.trim(),
        role: role,
        clinic_id: tenant_id,
        is_active: true
      })
      .select()
      .single()

    if (profileError) {
      console.error('❌ Erro no perfil:', profileError)
      await adminClient.auth.admin.deleteUser(authUser.user!.id)
      return NextResponse.json({ success: false, error: profileError.message })
    }

    console.log('✅ Perfil criado:', profile.id)

    return NextResponse.json({
      success: true,
      message: 'Usuário de teste criado com sucesso!',
      user_id: authUser.user!.id,
      profile_id: profile.id
    })

  } catch (error) {
    console.error('❌ Erro no teste:', error)
    return NextResponse.json({ success: false, error: (error as Error).message })
  }
}