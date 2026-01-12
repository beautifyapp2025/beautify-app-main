import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🏢 ===== CRIANDO TENANT =====')
    
    const { basicInfo, structure, services, employees } = await request.json()
    
    console.log('📝 Dados recebidos:')
    console.log('  - Basic Info:', basicInfo.name)
    console.log('  - Structure:', structure)
    console.log('  - Services:', services?.length || 0)
    console.log('  - Employees:', employees?.length || 0)

    // Validar dados obrigatórios
    if (!basicInfo.name || !basicInfo.subdomain || !basicInfo.contact_email) {
      return NextResponse.json(
        { success: false, error: 'Dados básicos obrigatórios não fornecidos' },
        { status: 400 }
      )
    }

    // Verificar se subdomínio já existe
    const { data: existingTenant, error: checkError } = await supabase
      .from('tenants')
      .select('id')
      .eq('subdomain', basicInfo.subdomain.toLowerCase())
      .single()

    if (existingTenant) {
      return NextResponse.json(
        { success: false, error: 'Subdomínio já está em uso' },
        { status: 400 }
      )
    }

    // 🔧 CORREÇÃO: Estruturar settings corretamente
    const tenantSettings = {
      structure: {
        units: structure.units || [],
        chairs: structure.chairs || 2,
        description: structure.description || '',
        workingHours: structure.workingHours || {}
      },
      services: services || [],
      employees: employees || [], // 🔧 IMPORTANTE: Garantir que employees seja salvo
      working_hours: structure.workingHours || {
        monday: { enabled: true, start: '08:00', end: '18:00' },
        tuesday: { enabled: true, start: '08:00', end: '18:00' },
        wednesday: { enabled: true, start: '08:00', end: '18:00' },
        thursday: { enabled: true, start: '08:00', end: '18:00' },
        friday: { enabled: true, start: '08:00', end: '18:00' },
        saturday: { enabled: true, start: '08:00', end: '16:00' },
        sunday: { enabled: false, start: '08:00', end: '16:00' }
      }
    }

    console.log('📊 Settings estruturados:', {
      structure: tenantSettings.structure,
      services: tenantSettings.services?.length,
      employees: tenantSettings.employees?.length,
      working_hours: Object.keys(tenantSettings.working_hours)
    })

    // Criar tenant
    const tenantData = {
      name: basicInfo.name,
      subdomain: basicInfo.subdomain.toLowerCase(),
      contact_email: basicInfo.contact_email,
      contact_phone: basicInfo.contact_phone || null,
      address: basicInfo.address || null,
      primary_color: basicInfo.primary_color || '#ec4899',
      secondary_color: basicInfo.secondary_color || '#8b5cf6',
      plan: basicInfo.plan || 'basic',
      active: true,
      settings: tenantSettings // 🔧 IMPORTANTE: Salvar settings completos
    }

    console.log('🚀 Criando tenant no banco...')
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .insert([tenantData])
      .select()
      .single()

    if (tenantError) {
      console.error('❌ Erro ao criar tenant:', tenantError)
      return NextResponse.json(
        { success: false, error: 'Erro ao criar salão: ' + tenantError.message },
        { status: 400 }
      )
    }

    console.log('✅ Tenant criado com sucesso:', tenant.id)
    console.log('📋 Settings salvos:', tenant.settings)

    return NextResponse.json({
      success: true,
      tenant: tenant,
      message: 'Salão criado com sucesso'
    })

  } catch (error) {
    console.error('❌ Erro inesperado ao criar tenant:', error)
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor: ' + (error as Error).message },
      { status: 500 }
    )
  }
}