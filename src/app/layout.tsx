import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { TenantProvider } from "@/components/layout/TenantProvider"
import { AuthProvider } from "@/contexts/AuthContext"
import { Toaster } from "@/components/ui/sonner"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Beautify App",
  description: "Sistema de agendamento para salões de beleza",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className} suppressHydrationWarning>
        <TenantProvider>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </TenantProvider>
      </body>
    </html>
  )
}