import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email, password, name, role, tenant_id, specialty } = await request.json()
    
    console.log('🔄 === CRIANDO USUÁRIO REAL ===')
    console.log('📝 Dados recebidos:', { email, name, role, tenant_id })

    // Verificar se todos os dados necessários estão presentes
    if (!email || !password || !name || !role || !tenant_id) {
      console.log('❌ Dados obrigatórios faltando')
      return NextResponse.json(
        { success: false, error: 'Dados obrigatórios não fornecidos' },
        { status: 400 }
      )
    }

    // USAR SUPABASE ADMIN PARA BUSCAR TENANT TAMBÉM
    console.log('🔍 Verificando se tenant existe com admin client...')
    const adminClient = getSupabaseAdmin()
    
    const { data: tenant, error: tenantError } = await adminClient
      .from('tenants')
      .select('id, name')
      .eq('id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      console.error('❌ Tenant não encontrado:', tenantError)
      console.log('🔍 Tentando buscar com client normal...')
      
      // Tentar com client normal como fallback
      const { data: tenantFallback, error: tenantFallbackError } = await supabase
        .from('tenants')
        .select('id, name')
        .eq('id', tenant_id)
        .single()
        
      if (tenantFallbackError || !tenantFallback) {
        console.error('❌ Tenant não encontrado nem com fallback:', tenantFallbackError)
        return NextResponse.json(
          { success: false, error: `Salão não encontrado. ID: ${tenant_id}` },
          { status: 404 }
        )
      }
      
      console.log('✅ Tenant encontrado com fallback:', tenantFallback.name)
    } else {
      console.log('✅ Tenant encontrado:', tenant.name)
    }

    // CRIAR USUÁRIO REAL NO AUTH
    console.log('👤 Criando usuário REAL no sistema de autenticação...')
    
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
      console.error('❌ Erro ao criar usuário no auth:', authError)
      return NextResponse.json(
        { success: false, error: `Erro ao criar usuário: ${authError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Usuário criado no auth:', authUser.user?.id)

    // CRIAR PERFIL NA TABELA PROFILES USANDO ADMIN CLIENT
    console.log('📝 Criando perfil na tabela profiles...')
    const { data: profile, error: profileError } = await adminClient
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
      console.error('❌ Erro ao criar perfil:', profileError)
      // Se falhou ao criar perfil, deletar usuário do auth
      await adminClient.auth.admin.deleteUser(authUser.user!.id)
      return NextResponse.json(
        { success: false, error: `Erro ao criar perfil: ${profileError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Perfil criado:', profile.id)
    console.log('🎉 USUÁRIO COMPLETO CRIADO COM SUCESSO!')

    return NextResponse.json({
      success: true,
      user_id: authUser.user!.id,
      message: 'Usuário criado com sucesso',
      details: {
        auth_user_id: authUser.user!.id,
        profile_id: profile.id,
        email: authUser.user!.email,
        name: profile.name,
        role: profile.role,
        tenant_id: tenant_id
      }
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao criar usuário:', error)
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    )
  }
}