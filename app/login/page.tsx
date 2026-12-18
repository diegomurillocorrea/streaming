"use client"

import { Suspense, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Moon, Sun } from "lucide-react"
import { PlayinLogo } from "@/components/brand/playin-logo"
import { Footer } from "@/components/footer"
import { useTheme } from "@/hooks/use-theme"
import { createClient } from "@/lib/supabase/client"

const inputClass =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:opacity-50"

const BrandPanel = () => {
  return (
    <section
      className="relative hidden overflow-hidden bg-brand-600 p-12 text-white lg:flex lg:flex-col lg:justify-between"
      aria-label="Playin"
    >
      <PlayinLogo tone="onBrand" size={36} />
      <div className="relative flex flex-1 items-center justify-center py-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_65%,rgba(255,93,162,.45),transparent_60%),radial-gradient(circle_at_35%_30%,rgba(140,155,255,.55),transparent_62%)]"
        />
        <Image
          src="/brand/playin-icon.svg"
          alt=""
          width={224}
          height={224}
          unoptimized
          className="relative h-56 w-56 drop-shadow-[0_30px_40px_rgba(5,8,60,.45)]"
        />
      </div>
      <p className="font-display text-3xl font-bold leading-tight">
        Todas tus plataformas.
        <br />
        Un solo pago.
      </p>
    </section>
  )
}

const LoginShell = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-2">
      <BrandPanel />
      <div className="flex min-h-screen flex-col">
        <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-8">
          {children}
        </div>
        <Footer />
      </div>
    </div>
  )
}

const LoginHeading = ({ subtitle }: { subtitle: string }) => {
  return (
    <div className="mb-8 text-center lg:text-left">
      <div className="mb-6 flex justify-center lg:hidden">
        <PlayinLogo size={36} />
      </div>
      <h1 className="font-display text-2xl font-bold text-foreground">
        Iniciar sesión
      </h1>
      <p className="mt-2 text-muted-foreground">{subtitle}</p>
    </div>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const { theme, toggleTheme } = useTheme()

  const isRecovery = searchParams.get("type") === "recovery"
  const urlError = searchParams.get("error")
  const displayError = error ?? (urlError ? decodeURIComponent(urlError) : null)
  const ThemeIcon = theme === "light" ? Moon : Sun

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setIsLoading(true)

    const supabase = createClient()

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    setIsLoading(false)

    if (signInError) {
      setError(signInError.message)
      return
    }

    const next = searchParams.get("next")
    const redirectTo =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/"
    router.refresh()
    router.push(redirectTo)
  }

  return (
    <LoginShell>
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
        aria-label={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
        tabIndex={0}
      >
        <ThemeIcon className="h-5 w-5" aria-hidden />
      </button>
      <main className="w-full max-w-sm">
        <LoginHeading subtitle="Entra al panel de administración" />

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@ejemplo.com"
              required
              disabled={isLoading}
              className={inputClass}
              aria-label="Dirección de correo electrónico"
              aria-invalid={!!displayError}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Contraseña
            </label>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isRecovery ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={isLoading}
              className={inputClass}
              aria-label="Contraseña"
              aria-invalid={!!displayError}
            />
            <div className="mt-2 flex items-center">
              <input
                id="show-password"
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                disabled={isLoading}
                className="h-4 w-4 rounded border-input accent-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:opacity-50"
                aria-label="Mostrar contraseña"
              />
              <label
                htmlFor="show-password"
                className="ml-2 text-sm text-muted-foreground"
              >
                Mostrar contraseña
              </label>
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
            >
              {displayError}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="flex h-12 w-full items-center justify-center rounded-full bg-brand-600 font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50"
            aria-busy={isLoading}
            aria-label="Iniciar sesión"
          >
            {isLoading ? "Iniciando sesión…" : "Iniciar sesión"}
          </button>
        </form>
      </main>
    </LoginShell>
  )
}

function LoginFallback() {
  return (
    <LoginShell>
      <main className="w-full max-w-sm">
        <LoginHeading subtitle="Cargando…" />
      </main>
    </LoginShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  )
}
