import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Configuração mínima para funcionar
  experimental: {
    serverComponentsExternalPackages: ["@supabase/supabase-js"],
  },
  
  // Configurações de imagem básicas
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  
  // ESLint e TypeScript
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;