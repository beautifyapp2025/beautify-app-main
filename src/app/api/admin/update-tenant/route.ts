import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function PUT(request: NextRequest) {
  try {
    console.log('🔄 ===== ATUALIZANDO TENANT =====')
    
    const { tenantId, basicInfo, structure, services, employees } = await request.json()
    
    console.log('📝 Dados recebidos para atualização:')
    console.log('  - Tenant ID:', tenantId)
    console.log('  - Basic Info:', basicInfo.name)
    console.log('  - Structure units:', structure.units?.length || 0)
    console.log('  - Services:', services?.length || 0)
    console.log('  - Employees:', employees?.length || 0)

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'ID do tenant é obrigatório' },
        { status: 400 }
      )
    }

    // Buscar tenant atual
    const { data: currentTenant, error: fetchError } = await supabase
      .from('tenants')
      .select('*')
      .eq('id', tenantId)
      .single()

    if (fetchError || !currentTenant) {
      console.error('❌ Tenant não encontrado:', fetchError)
      return NextResponse.json(
        { success: false, error: 'Salão não encontrado' },
        { status: 404 }
      )
    }

    console.log('📊 Tenant atual encontrado:', currentTenant.name)

    // 🔧 CORREÇÃO: Mesclar settings existentes com novos dados
    const currentSettings = currentTenant.settings || {}
    
    const updatedSettings = {
      ...currentSettings,
      structure: {
        units: structure.units || currentSettings.structure?.units || [],
        chairs: structure.chairs || currentSettings.structure?.chairs || 2,
        description: structure.description || currentSettings.structure?.description || '',
        workingHours: structure.workingHours || currentSettings.structure?.workingHours || {}
      },
      services: services || currentSettings.services || [],
      employees: employees || currentSettings.employees || [], // 🔧 IMPORTANTE: Preservar/atualizar employees
      working_hours: structure.workingHours || currentSettings.working_hours || {
        monday: { enabled: true, start: '08:00', end: '18:00' },
        tuesday: { enabled: true, start: '08:00', end: '18:00' },
        wednesday: { enabled: true, start: '08:00', end: '18:00' },
        thursday: { enabled: true, start: '08:00', end: '18:00' },
        friday: { enabled: true, start: '08:00', end: '18:00' },
        saturday: { enabled: true, start: '08:00', end: '16:00' },
        sunday: { enabled: false, start: '08:00', end: '16:00' }
      }
    }

    console.log('📊 Settings atualizados:', {
      structure: updatedSettings.structure,
      services: updatedSettings.services?.length,
      employees: updatedSettings.employees?.length,
      working_hours: Object.keys(updatedSettings.working_hours)
    })

    // Dados para atualização
    const updateData = {
      name: basicInfo.name,
      contact_email: basicInfo.contact_email,
      contact_phone: basicInfo.contact_phone || null,
      address: basicInfo.address || null,
      primary_color: basicInfo.primary_color || '#ec4899',
      secondary_color: basicInfo.secondary_color || '#8b5cf6',
      plan: basicInfo.plan || 'basic',
      settings: updatedSettings // 🔧 IMPORTANTE: Salvar settings atualizados
    }

    console.log('🚀 Atualizando tenant no banco...')
    const { data: updatedTenant, error: updateError } = await supabase
      .from('tenants')
      .update(updateData)
      .eq('id', tenantId)
      .select()
      .single()

    if (updateError) {
      console.error('❌ Erro ao atualizar tenant:', updateError)
      return NextResponse.json(
        { success: false, error: 'Erro ao atualizar salão: ' + updateError.message },
        { status: 400 }
      )
    }

    console.log('✅ Tenant atualizado com sucesso')
    console.log('📋 Settings finais:', updatedTenant.settings)

    // 🔧 IMPORTANTE: Processar funcionários se fornecidos
    if (employees && employees.length > 0) {
      console.log('👥 Processando funcionários...')
      
      for (const employee of employees) {
        if (employee.existing) {
          console.log(`👤 Funcionário existente: ${employee.name}`)
          continue
        }
        
        if (employee.name && employee.email && employee.password) {
          console.log(`👤 Novo funcionário: ${employee.name}`)
          
          try {
            const employeeResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/admin/add-employee-to-tenant`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                tenantId: tenantId,
                email: employee.email,
                password: employee.password,
                name: employee.name,
                role: employee.role,
                specialty: employee.specialty
              })
            })

            const employeeResult = await employeeResponse.json()
            
            if (employeeResponse.ok) {
              console.log(`✅ Funcionário ${employee.name} criado com sucesso`)
            } else {
              console.error(`❌ Erro ao criar funcionário ${employee.name}:`, employeeResult.error)
            }
          } catch (error) {
            console.error(`❌ Erro inesperado ao criar funcionário ${employee.name}:`, error)
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      tenant: updatedTenant,
      message: 'Salão atualizado com sucesso'
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao atualizar tenant:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}