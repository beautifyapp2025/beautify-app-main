import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone()
  
  console.log('🔄 === MIDDLEWARE EXECUTANDO ===')
  console.log('📍 URL:', url.pathname)
  console.log('🌐 Host:', request.headers.get('host'))
  
  // NUNCA INTERCEPTAR APIS - DEIXAR PASSAR DIRETO
  if (url.pathname.startsWith('/api/')) {
    console.log('🔄 API detectada, deixando passar:', url.pathname)
    return NextResponse.next()
  }
  
  // NUNCA INTERCEPTAR ROTAS /admin/[tenant] - DEIXAR PASSAR DIRETO
  if (url.pathname.startsWith('/admin/')) {
    console.log('🏢 Rota de admin/tenant detectada, deixando passar:', url.pathname)
    return NextResponse.next()
  }
  
  // NUNCA INTERCEPTAR ROTAS DE AUTH
  if (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/reset-password')) {
    console.log('🔐 Rota de auth detectada, deixando passar:', url.pathname)
    return NextResponse.next()
  }
  
  // Resto do código só para páginas públicas
  const hostname = request.headers.get('host') || ''
  
  // Para desenvolvimento local
  if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
    console.log('💻 Desenvolvimento local detectado')
    
    // Verificar se tem parâmetro tenant na URL
    const tenantParam = url.searchParams.get('tenant')
    if (tenantParam) {
      console.log('🏢 Parâmetro tenant encontrado:', tenantParam)
      url.pathname = `/tenant/${tenantParam}${url.pathname === '/' ? '' : url.pathname}`
      url.searchParams.delete('tenant')
      return NextResponse.rewrite(url)
    }
    
    // Se não tem tenant, mostrar página de seleção ou super admin
    if (url.pathname.startsWith('/super-admin') || url.pathname.startsWith('/admin-login')) {
      console.log('🔧 Rota de super admin, deixando passar')
      return NextResponse.next()
    }
    
    // Redirecionar para seleção de tenant
    if (url.pathname === '/') {
      console.log('🏠 Página inicial, redirecionando para seleção de tenant')
      url.pathname = '/select-tenant'
      return NextResponse.rewrite(url)
    }
    
    console.log('✅ Deixando passar rota:', url.pathname)
    return NextResponse.next()
  }
  
  console.log('🌐 Produção, deixando passar')
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}