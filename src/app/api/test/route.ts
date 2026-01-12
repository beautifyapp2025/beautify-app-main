import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ 
    status: 'API funcionando!',
    timestamp: new Date().toISOString()
  })
}

export async function POST() {
  return NextResponse.json({ 
    status: 'POST funcionando!',
    timestamp: new Date().toISOString()
  })
}