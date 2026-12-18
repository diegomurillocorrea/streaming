"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import {
  Building2,
  ChartNoAxesCombined,
  CreditCard,
  Landmark,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  Radio,
  Sun,
  Users,
  X,
} from "lucide-react"
import { AdminPeriodToolbar } from "@/components/admin/admin-period-toolbar"
import { PlayinLogo } from "@/components/brand/playin-logo"
import { Footer } from "@/components/footer"
import { useBreakpoint } from "@/hooks/use-breakpoint"
import { useTheme } from "@/hooks/use-theme"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  { href: "/administration", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/administration/monthly-finance",
    label: "Finanzas del mes",
    icon: ChartNoAxesCombined,
  },
  { href: "/administration/accounts", label: "Cuentas", icon: Radio },
  { href: "/administration/clients", label: "Clientes", icon: Users },
  { href: "/administration/companies", label: "Empresas", icon: Building2 },
  { href: "/administration/cards", label: "Tarjetas", icon: CreditCard },
  { href: "/administration/emails", label: "Correos", icon: Mail },
  {
    href: "/administration/bank-accounts",
    label: "Cuentas bancarias",
    icon: Landmark,
  },
]

const sidebarGhostClass =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pop-500/60"

function useUserName() {
  const [userName, setUserName] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        setUserName(null)
        return
      }

      const metadata = user.user_metadata ?? {}
      setUserName(metadata.full_name ?? metadata.name ?? user.email ?? "Usuario")
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      if (!user) {
        setUserName(null)
        return
      }

      const metadata = user.user_metadata ?? {}
      setUserName(metadata.full_name ?? metadata.name ?? user.email ?? "Usuario")
    })

    return () => subscription.unsubscribe()
  }, [])

  return userName
}

function BrandLogoLink({
  href,
  onClick,
  size = 32,
  tone = "default",
}: {
  href: string
  onClick?: () => void
  size?: number
  tone?: "default" | "onBrand" | "onDark" | "mono"
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pop-500/60"
      aria-label="Playin — Inicio"
    >
      <PlayinLogo tone={tone} size={size} />
    </Link>
  )
}

function ThemeToggleButton({
  mobile = false,
}: {
  mobile?: boolean
}) {
  const { theme, toggleTheme } = useTheme()
  const Icon = theme === "light" ? Moon : Sun
  const label = theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"

  if (mobile) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
        aria-label={label}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={sidebarGhostClass}
      aria-label={label}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
      <span>{theme === "light" ? "Modo oscuro" : "Modo claro"}</span>
    </button>
  )
}

function BankAccountsSharePublicChrome({
  children,
  isMobile,
}: {
  children: React.ReactNode
  isMobile: boolean
}) {
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-canvas">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur-sm">
        <BrandLogoLink
          href="/administration/bank-accounts/share"
          size={isMobile ? 24 : 32}
        />
        <ThemeToggleButton mobile />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8">
          {children}
        </div>
      </div>
      <div className="shrink-0">
        <Footer />
      </div>
    </div>
  )
}

function SignOutButton() {
  const router = useRouter()

  const handleSignOut = useCallback(async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
    router.push("/login")
  }, [router])

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={sidebarGhostClass}
      aria-label="Cerrar sesión"
    >
      <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden />
      Cerrar sesión
    </button>
  )
}

function NavContent({
  pathname,
  onNavClick,
  hideLogo,
  hideThemeToggle,
}: {
  pathname: string
  onNavClick?: () => void
  hideLogo?: boolean
  hideThemeToggle?: boolean
}) {
  const userName = useUserName()

  return (
    <>
      {!hideLogo && (
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <BrandLogoLink
            href="/administration"
            onClick={onNavClick}
            size={30}
            tone="onDark"
          />
        </div>
      )}

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3" role="navigation">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/administration" && pathname.startsWith(item.href))
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pop-500/60",
                isActive
                  ? "bg-white/10 text-white before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-pop-500"
                  : "text-white/65 hover:bg-white/5 hover:text-white"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <AdminPeriodToolbar />
        <div className="mt-2 flex flex-col gap-1">
          {userName && (
            <p className="truncate px-3 text-xs text-white/50">{userName}</p>
          )}
          {!hideThemeToggle && <ThemeToggleButton />}
          <SignOutButton />
        </div>
      </div>
    </>
  )
}

export default function AdministrationLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const breakpoint = useBreakpoint()
  const isMobile = breakpoint === "mobile"
  const isTablet = breakpoint === "tablet"
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), [])

  const isBankAccountsShareRoute =
    pathname?.startsWith("/administration/bank-accounts/share") ?? false

  if (isBankAccountsShareRoute) {
    return (
      <BankAccountsSharePublicChrome isMobile={isMobile}>
        {children}
      </BankAccountsSharePublicChrome>
    )
  }

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-canvas">
      {isMobile && (
        <header className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
              aria-label="Abrir menú"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <BrandLogoLink
              href="/administration"
              onClick={closeMobileMenu}
              size={24}
            />
          </div>
          <ThemeToggleButton mobile />
        </header>
      )}

      {isMobile && mobileMenuOpen && (
        <button
          type="button"
          onClick={closeMobileMenu}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          aria-label="Cerrar menú"
        />
      )}

      <aside
        className={cn(
          "flex h-full min-h-0 w-64 shrink-0 flex-col border-r border-white/5 bg-sidebar text-white",
          isMobile &&
            "fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-out",
          isMobile && !mobileMenuOpen && "-translate-x-full",
          isMobile && mobileMenuOpen && "translate-x-0"
        )}
      >
        {isMobile && (
          <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
            <span className="text-base font-semibold text-white">Menú</span>
            <button
              type="button"
              onClick={closeMobileMenu}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pop-500/60"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
        )}

        <NavContent
          pathname={pathname}
          onNavClick={isMobile ? closeMobileMenu : undefined}
          hideLogo={isMobile}
          hideThemeToggle={isMobile || isTablet}
        />
      </aside>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div
          className={`w-full flex-1 p-4 md:p-6 lg:p-8 ${isMobile ? "pt-20" : ""} ${isTablet ? "pt-10" : ""}`}
        >
          {children}
        </div>
        <div className="shrink-0">
          <Footer />
        </div>
      </main>
    </div>
  )
}
