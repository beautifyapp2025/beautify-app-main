import { TenantProvider } from '@/components/layout/TenantProvider'
import { headers } from 'next/headers'

interface TenantLayoutProps {
  children: React.ReactNode
  params: { tenant: string }
}

export default async function TenantLayout({ children, params }: TenantLayoutProps) {
  const headersList = headers()
  const tenantSlug = headersList.get('x-tenant') || params.tenant

  return (
    <TenantProvider tenantSlug={tenantSlug}>
      {children}
    </TenantProvider>
  )
}