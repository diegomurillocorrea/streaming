import { Geist_Mono, Inter, Unbounded } from "next/font/google"

import { AppProviders } from "@/components/providers/app-providers"

import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["700", "800"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata = {
  title: {
    default: "Playin",
    template: "%s · Playin",
  },
  description:
    "Panel de administración de Playin: cuentas, clientes, suscripciones y pagos.",
  applicationName: "Playin",
}

export const viewport = {
  themeColor: "#2433F0",
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body
        className={`${inter.variable} ${unbounded.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
