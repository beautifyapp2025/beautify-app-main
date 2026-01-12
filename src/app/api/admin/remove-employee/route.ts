import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function DELETE(request: NextRequest) {
  try {
    console.log('🗑️ === REMOVENDO FUNCIONÁRIO ===')
    
    const body = await request.json()
    const { employeeId, tenantId } = body

    console.log('📝 Dados recebidos:', {
      employeeId,
      tenantId
    })

    // 1. VERIFICAR SE O FUNCIONÁRIO EXISTE
    console.log('🔍 Verificando se funcionário existe...')
    const { data: employee, error: checkError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', employeeId)
      .eq('clinic_id', tenantId)
      .single()

    if (checkError || !employee) {
      console.error('❌ Funcionário não encontrado:', checkError)
      return NextResponse.json(
        { error: 'Funcionário não encontrado' },
        { status: 404 }
      )
    }

    console.log('✅ Funcionário encontrado:', employee.name)

    // 2. DESATIVAR O FUNCIONÁRIO (ao invés de deletar)
    console.log('🔄 Desativando funcionário...')
    const { data: updatedEmployee, error: updateError } = await supabase
      .from('profiles')
      .update({ is_active: false })
      .eq('id', employeeId)
      .eq('clinic_id', tenantId)
      .select()
      .single()

    if (updateError) {
      console.error('❌ Erro ao desativar funcionário:', updateError)
      return NextResponse.json(
        { error: `Erro ao remover funcionário: ${updateError.message}` },
        { status: 400 }
      )
    }

    console.log('✅ Funcionário desativado com sucesso!')

    return NextResponse.json({
      success: true,
      message: 'Funcionário removido com sucesso',
      employee: {
        id: updatedEmployee.id,
        name: updatedEmployee.name
      }
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao remover funcionário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}