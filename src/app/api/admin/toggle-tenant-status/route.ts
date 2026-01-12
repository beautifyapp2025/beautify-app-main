import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 === ALTERANDO STATUS DO TENANT ===')
    
    const body = await request.json()
    const { tenantId, active } = body

    console.log('📝 Dados recebidos:', {
      tenantId,
      active
    })

    // ATUALIZAR STATUS DO TENANT
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .update({ active })
      .eq('id', tenantId)
      .select()
      .single()

    if (tenantError) {
      console.error('❌ Erro ao alterar status:', tenantError)
      return NextResponse.json(
        { error: `Erro ao alterar status: ${tenantError.message}` },
        { status: 400 }
      )
    }

    console.log(`✅ Status alterado para: ${active ? 'ativo' : 'inativo'}`)

    return NextResponse.json({
      success: true,
      message: `Salão ${active ? 'ativado' : 'desativado'} com sucesso`,
      tenant: {
        id: tenant.id,
        name: tenant.name,
        active: tenant.active
      }
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao alterar status:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}