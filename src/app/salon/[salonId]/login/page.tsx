"use client"

import { SalonAuth } from '@/components/auth/SalonAuth'
import { useParams } from 'next/navigation'

export default function SalonLoginPage() {
  const params = useParams()
  const salonId = params.salonId as string

  return (
    <SalonAuth 
      salonId={salonId}
    />
  )
}