import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ 
    message: 'API funcionando!',
    timestamp: new Date().toISOString()
  })
}

export async function POST(request: Request) {
  const body = await request.json()
  return NextResponse.json({ 
    message: 'POST funcionando!',
    received: body,
    timestamp: new Date().toISOString()
  })
}