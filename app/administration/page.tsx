"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Building2,
  CalendarClock,
  CreditCard,
  Landmark,
  LayoutDashboard,
  Mail,
  ChevronRight,
  Radio,
  RefreshCw,
  Users,
  Wallet,
  Link2,
} from "lucide-react"
import { FaWhatsapp } from "react-icons/fa"

import { TableScrollArea } from "@/components/admin/table-scroll-area"
import { TableSearchInput } from "@/components/admin/table-search-input"
import { useAdminPeriod } from "@/components/providers/admin-period-provider"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { fetchDashboardAllProfiles } from "./dashboard-profiles-action"
import { fetchDashboardPendingSubscriptions } from "./dashboard-subscriptions-action"
import { rowMatchesSearch } from "@/lib/table-search"
import { hasPaidCalendarMonthForSubscription } from "@/lib/payment-confirmation"
import { isCompanyInFinancialScope } from "@/lib/monthly-finance"
import { createClient } from "@/lib/supabase/client"
import {
  monthKeyFromHtmlMonth,
  normalizeSubscriptionPeriodMonths,
  subscriptionCalendarPaymentDueYmd,
  subscriptionDebtAppliesToCalendarMonthKey,
  subscriptionPaymentDueSortYmdInPendingMonth,
} from "@/lib/subscription-dates"

interface DashboardStats {
  accounts: number
  clients: number
  companies: number
  cards: number
  emails: number
  bankAccounts: number
  subscriptions: number
  payments: number
}

const EMPTY_STATS: DashboardStats = {
  accounts: 0,
  clients: 0,
  companies: 0,
  cards: 0,
  emails: 0,
  bankAccounts: 0,
  subscriptions: 0,
  payments: 0,
}

type ProfileQueryRow = {
  id_subscription: number
  id_account?: number | null
  user?: string | null
  pin?: string | null
  accounts?:
    | {
        id_account?: number | null
        account_name?: string | null
        pin_included?: boolean | null
      }
    | {
        id_account?: number | null
        account_name?: string | null
        pin_included?: boolean | null
      }[]
    | null
  clients?:
    | {
        name?: string | null
        lastName?: string | null
        phoneNumber?: string | null
      }
    | {
        name?: string | null
        lastName?: string | null
        phoneNumber?: string | null
      }[]
    | null
}

type ProfileRow = {
  id_subscription: number
  id_account: number
  clientLabel: string
  accountName: string
  phone: string
  user: string
  pin: string
  pinIncluded: boolean
}

type UpcomingPaymentRow = {
  id_subscription: number
  id_account: number
  clientLabel: string
  accountName: string
  /** Mes del período activo (misma etiqueta que la pestaña Periodo del sidebar). */
  pendingMonthLabel: string
  /** Precio al cliente de la cuenta (`account_price_by_client`), pago mensual esperado. */
  monthlyPriceDue: number | null
  /** Día de cobro anclado al mes pendiente (`YYYY-MM-DD`); sin día usable: `9999-12-31`. */
  dueInPendingMonthIso: string
  /**
   * Fecha de cobro en el mes pendiente del panel (mismo día del mes que
   * inicio+período o `accounts.payment_date`). Null si no hay día usable.
   */
  fechaDePagoIso: string | null
  fechaDePagoLabel: string
  phone: string
  /** WhatsApp o mailto con mensaje de recordatorio; null si no hay contacto usable. */
  notifyUrl: string | null
}

type SubscriptionPaymentRow = {
  paid_month?: string | null
  amount?: number | null
  months_covered?: number | null
  payment_reference?: string | null
  receipt_storage_path?: string | null
}

type SubscriptionQueryRow = {
  id_subscription: number
  id_account?: number | null
  service_start_date?: string | null
  period_in_months?: number | null
  payments?: SubscriptionPaymentRow[] | null
  accounts?:
    | {
        id_account?: number | null
        account_name?: string | null
        account_price_by_client?: number | null
        /** Día de cobro de la cuenta (Postgres `date`); se usa el día del mes dentro del período pendiente. */
        payment_date?: string | null
        companies?:
          | { membership_monthly_cost?: number | null }
          | { membership_monthly_cost?: number | null }[]
          | null
      }
    | {
        id_account?: number | null
        account_name?: string | null
        account_price_by_client?: number | null
        payment_date?: string | null
        companies?:
          | { membership_monthly_cost?: number | null }
          | { membership_monthly_cost?: number | null }[]
          | null
      }[]
    | null
  clients?:
    | {
        name?: string | null
        lastName?: string | null
        phoneNumber?: string | null
        email?: string | null
      }
    | {
        name?: string | null
        lastName?: string | null
        phoneNumber?: string | null
        email?: string | null
      }[]
    | null
}

const pickNested = <T,>(value: T | T[] | null | undefined): T | null => {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value[0] ?? null
  return value
}

function formatShortDate(dateIso: string): string {
  if (!dateIso) return "—"
  const d = new Date(`${dateIso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return "—"
  return new Intl.DateTimeFormat("es", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(d)
}

const formatMoney = (n: number): string =>
  new Intl.NumberFormat("es", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0)

function digitsOnlyPhone(value: string): string {
  return value.replace(/\D/g, "")
}

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function buildPaymentReminderNotifyUrl(input: {
  phoneRaw: string
  emailRaw: string | null | undefined
  clientLabel: string
  accountName: string
  monthlyPriceDue: number | null
  /** Mes que debe cerrarse (período activo del panel). */
  pendingMonthLabel: string
  fechaDePagoLabel: string
  /** Hay fecha calculada (inicio + período en meses); si no, el mensaje indica configurar inicio. */
  tieneFechaDePago: boolean
}): string | null {
  const greeting =
    input.clientLabel.trim() !== ""
      ? input.clientLabel.trim()
      : "cliente"
  const priceSentence =
    input.monthlyPriceDue !== null && !Number.isNaN(input.monthlyPriceDue)
      ? `Monto mensual: ${formatMoney(input.monthlyPriceDue)}. `
      : ""
  const fechaSentence = input.tieneFechaDePago
    ? `Fecha de pago: ${input.fechaDePagoLabel}. `
    : `Registra la fecha de inicio de servicio en Suscripciones para ver la fecha de pago en el panel. `
  const message = `Hola ${greeting}, te recordamos un pago pendiente correspondiente a ${input.pendingMonthLabel}. Cuenta: ${input.accountName}. ${priceSentence}${fechaSentence}Gracias.`

  const waDigits = digitsOnlyPhone(input.phoneRaw)
  if (waDigits.length >= 8) {
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`
  }

  const mail = input.emailRaw?.trim() ?? ""
  if (mail && looksLikeEmail(mail)) {
    const subject = encodeURIComponent("Recordatorio de pago")
    const body = encodeURIComponent(
      `${message}\n\n(Enviado desde tu panel de administración.)`
    )
    return `mailto:${mail}?subject=${subject}&body=${body}`
  }

  return null
}

function buildProfileRows(list: ProfileQueryRow[]): ProfileRow[] {
  const mapped: ProfileRow[] = []

  for (const sub of list) {
    const account = pickNested(sub.accounts)
    const client = pickNested(sub.clients)

    const idAccount =
      typeof account?.id_account === "number"
        ? account.id_account
        : typeof sub.id_account === "number"
          ? sub.id_account
          : null
    if (idAccount === null) continue

    const firstName = client?.name?.trim() ?? ""
    const lastName = client?.lastName?.trim() ?? ""
    const clientLabel = [firstName, lastName].filter(Boolean).join(" ")
    const accountName = account?.account_name?.trim() || `Cuenta ${idAccount}`
    const phone = client?.phoneNumber?.trim() || "—"
    const user = sub.user?.trim() || "—"
    const pin = sub.pin?.trim() || "—"
    const pinIncluded = Boolean(account?.pin_included)

    mapped.push({
      id_subscription: sub.id_subscription,
      id_account: idAccount,
      clientLabel: clientLabel || "Cliente sin nombre",
      accountName,
      phone,
      user,
      pin,
      pinIncluded,
    })
  }

  mapped.sort((a, b) => {
    const byAccount = a.accountName.localeCompare(b.accountName, "es")
    if (byAccount !== 0) return byAccount
    return a.clientLabel.localeCompare(b.clientLabel, "es")
  })

  return mapped
}

function buildUpcomingPaymentRows(
  list: SubscriptionQueryRow[],
  selectedMonthKey: string,
  pendingMonthLabel: string
): UpcomingPaymentRow[] {
  const mapped: UpcomingPaymentRow[] = []

  for (const sub of list) {
    const account = pickNested(sub.accounts)
    const client = pickNested(sub.clients)

    const idAccount =
      typeof account?.id_account === "number"
        ? account.id_account
        : typeof sub.id_account === "number"
          ? sub.id_account
          : null
    if (idAccount === null) continue

    if (!isCompanyInFinancialScope(account?.companies)) {
      continue
    }

    const accountPriceRaw = account?.account_price_by_client
    const accountPrice =
      accountPriceRaw !== null && accountPriceRaw !== undefined
        ? Number(accountPriceRaw)
        : null

    if (
      !subscriptionDebtAppliesToCalendarMonthKey(
        sub.service_start_date,
        selectedMonthKey
      )
    ) {
      continue
    }

    const payments = sub.payments ?? []
    const hasPaidAmountForMonth = hasPaidCalendarMonthForSubscription(
      payments,
      selectedMonthKey,
      accountPrice,
      sub.period_in_months
    )

    if (hasPaidAmountForMonth) continue

    const periodMonths = normalizeSubscriptionPeriodMonths(sub.period_in_months)

    const serviceStartRaw =
      sub.service_start_date != null && sub.service_start_date !== undefined
        ? String(sub.service_start_date).trim()
        : ""

    // Día de cobro (inicio + período); se ancla al mes pendiente del panel.
    const nextCycleFromStartYmd = subscriptionCalendarPaymentDueYmd(
      serviceStartRaw || null,
      periodMonths
    )

    const dueInPendingMonthIso = subscriptionPaymentDueSortYmdInPendingMonth(
      selectedMonthKey,
      nextCycleFromStartYmd,
      account?.payment_date ?? null
    )

    const tieneFechaDePago = dueInPendingMonthIso !== "9999-12-31"
    const fechaDePagoIso = tieneFechaDePago ? dueInPendingMonthIso : null
    const fechaDePagoLabel = fechaDePagoIso
      ? formatShortDate(fechaDePagoIso)
      : "Sin inicio"

    const firstName = client?.name?.trim() ?? ""
    const lastName = client?.lastName?.trim() ?? ""
    const clientLabel = [firstName, lastName].filter(Boolean).join(" ")
    const accountName = account?.account_name?.trim() || `Cuenta ${idAccount}`

    const monthlyPriceDue =
      accountPrice !== null &&
      accountPrice !== undefined &&
      !Number.isNaN(accountPrice)
        ? accountPrice
        : null

    const phoneDisplay = client?.phoneNumber?.trim() || "—"
    const notifyUrl = buildPaymentReminderNotifyUrl({
      phoneRaw: client?.phoneNumber?.trim() ?? "",
      emailRaw: client?.email,
      clientLabel: clientLabel || "Cliente sin nombre",
      accountName,
      monthlyPriceDue,
      pendingMonthLabel,
      fechaDePagoLabel,
      tieneFechaDePago,
    })

    mapped.push({
      id_subscription: sub.id_subscription,
      id_account: idAccount,
      clientLabel: clientLabel || "Cliente sin nombre",
      accountName,
      pendingMonthLabel,
      monthlyPriceDue,
      dueInPendingMonthIso,
      fechaDePagoIso,
      fechaDePagoLabel,
      phone: phoneDisplay,
      notifyUrl,
    })
  }

  mapped.sort((a, b) => {
    const byDueDay = a.dueInPendingMonthIso.localeCompare(b.dueInPendingMonthIso)
    if (byDueDay !== 0) return byDueDay

    const fullA = a.fechaDePagoIso ?? ""
    const fullB = b.fechaDePagoIso ?? ""
    if (fullA !== fullB) return fullA.localeCompare(fullB)

    return a.clientLabel.localeCompare(b.clientLabel, "es")
  })

  return mapped
}

const STAT_CONFIG: {
  key: keyof DashboardStats
  label: string
  icon: typeof Radio
}[] = [
  { key: "accounts", label: "Cuentas de streaming", icon: Radio },
  { key: "clients", label: "Clientes", icon: Users },
  { key: "subscriptions", label: "Suscripciones activas", icon: Link2 },
  { key: "payments", label: "Registros de pago", icon: Wallet },
  { key: "companies", label: "Empresas", icon: Building2 },
  { key: "cards", label: "Tarjetas", icon: CreditCard },
  { key: "emails", label: "Correos", icon: Mail },
  { key: "bankAccounts", label: "Cuentas bancarias", icon: Landmark },
]

export default function AdministrationDashboardPage() {
  const { htmlMonth, monthLabel } = useAdminPeriod()
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS)
  const [loading, setLoading] = useState(true)
  const [hasMounted, setHasMounted] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [subscriptionRowsForUpcoming, setSubscriptionRowsForUpcoming] = useState<
    SubscriptionQueryRow[]
  >([])
  const [profileRowsRaw, setProfileRowsRaw] = useState<ProfileQueryRow[]>([])
  const [profilesError, setProfilesError] = useState<string | null>(null)
  const [profilesSearch, setProfilesSearch] = useState("")
  const [upcomingError, setUpcomingError] = useState<string | null>(null)

  const isLoadingUi = !hasMounted || loading

  const selectedMonthKey = useMemo(
    () => monthKeyFromHtmlMonth(htmlMonth),
    [htmlMonth]
  )

  const profileRows = useMemo(
    () => buildProfileRows(profileRowsRaw),
    [profileRowsRaw]
  )

  const filteredProfileRows = useMemo(() => {
    if (!profilesSearch.trim()) return profileRows
    return profileRows.filter((row) =>
      rowMatchesSearch(
        [row.clientLabel, row.accountName, row.phone, row.user],
        profilesSearch
      )
    )
  }, [profileRows, profilesSearch])

  const showPinColumn = useMemo(
    () => profileRows.some((row) => row.pinIncluded),
    [profileRows]
  )

  const upcomingRows = useMemo(
    () =>
      buildUpcomingPaymentRows(
        subscriptionRowsForUpcoming,
        selectedMonthKey,
        monthLabel
      ),
    [subscriptionRowsForUpcoming, selectedMonthKey, monthLabel]
  )

  const loadStats = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    setUpcomingError(null)
    setProfilesError(null)
    const supabase = createClient()

    const countTable = async (table: string) => {
      const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true })

      if (error) {
        console.error(`[dashboard] count ${table}`, error)
        return 0
      }

      return count ?? 0
    }

    try {
      const [
        accounts,
        clients,
        companies,
        cards,
        emails,
        bankAccounts,
        subscriptions,
        payments,
      ] = await Promise.all([
        countTable("accounts"),
        countTable("clients"),
        countTable("companies"),
        countTable("cards"),
        countTable("emails"),
        countTable("bank_accounts"),
        countTable("subscriptions"),
        countTable("payments"),
      ])

      const [upcomingRes, profilesRes] = await Promise.all([
        fetchDashboardPendingSubscriptions(),
        fetchDashboardAllProfiles(),
      ])
      const subscriptionRows = upcomingRes.data
      const upcomingQueryError = upcomingRes.error
      const profilesQueryError = profilesRes.error

      setStats({
        accounts,
        clients,
        companies,
        cards,
        emails,
        bankAccounts,
        subscriptions,
        payments,
      })

      if (upcomingQueryError !== null) {
        console.error("[dashboard] upcoming subscriptions", upcomingQueryError)
        setUpcomingError(
          "No se pudo cargar la lista de próximos cobros. Intenta de nuevo."
        )
        setSubscriptionRowsForUpcoming([])
      } else {
        const list = (subscriptionRows ?? []) as SubscriptionQueryRow[]
        setSubscriptionRowsForUpcoming(list)
      }

      if (profilesQueryError !== null) {
        console.error("[dashboard] profiles", profilesQueryError)
        setProfilesError(
          "No se pudo cargar la lista de perfiles. Intenta de nuevo."
        )
        setProfileRowsRaw([])
      } else {
        setProfileRowsRaw((profilesRes.data ?? []) as ProfileQueryRow[])
      }
    } catch (e) {
      console.error("[dashboard] loadStats", e)
      setLoadError("No se pudieron cargar las métricas. Intenta de nuevo.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setHasMounted(true)
    void loadStats()
  }, [loadStats])

  return (
    <div className="mx-auto flex flex-col gap-8">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
            <LayoutDashboard className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="font-display text-[26px] font-bold tracking-tight text-foreground md:text-[30px]">
              Dashboard
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Resumen de tu operación.
            </p>
          </div>
        </div>
      </header>

      <section aria-labelledby="metrics-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="metrics-heading"
              className="text-lg font-semibold text-foreground"
            >
              Métricas
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Totales en base de datos (se actualizan al cargar la página).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadStats()}
            disabled={hasMounted && loading}
            className="h-9 gap-2 rounded-full border-border px-4 text-sm font-medium"
            aria-label="Actualizar métricas"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingUi ? "animate-spin" : ""}`}
              aria-hidden
            />
            Actualizar
          </Button>
        </div>

        {loadError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {loadError}
          </p>
        )}

        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-busy={isLoadingUi}
          aria-live="polite"
        >
          {STAT_CONFIG.map(({ key, label, icon: Icon }) => (
            <Card
              key={key}
              className="border-zinc-200/80 dark:border-zinc-800"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardDescription className="text-[13px] font-medium text-muted-foreground">
                    {label}
                  </CardDescription>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <CardTitle className="font-display text-3xl font-bold tabular-nums tracking-tight text-foreground">
                  {isLoadingUi ? (
                    <span className="inline-block h-9 w-16 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-700" />
                  ) : (
                    stats[key].toLocaleString("es")
                  )}
                </CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="upcoming-payments-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              <CalendarClock className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 gap-y-2">
                <h2
                  id="upcoming-payments-heading"
                  className="text-lg font-semibold text-foreground"
                >
                  Cobros pendientes (próximas fechas)
                </h2>
                <StatusBadge
                  tone="neutral"
                  className="shrink-0"
                  aria-label={`Período activo para esta tabla: ${monthLabel}`}
                >
                  {monthLabel
                    .replace(/\s+de\s+/i, " ")
                    .replace(/^\p{L}/u, (char) => char.toUpperCase())}
                </StatusBadge>
              </div>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Solo cuentas cuya empresa tiene costo de membresía configurado;
                el resto no entra en esta vista de cobros.
              </p>
            </div>
          </div>
        </div>

        {upcomingError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {upcomingError}
          </p>
        )}

        <TableScrollArea>
          <table className="w-full border-collapse text-left text-sm min-w-[max(100%,36rem)]">
            <thead className="border-b border-border bg-muted/40">
              <tr className="text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3.5">Cliente</th>
                <th className="px-4 py-3.5">Cuenta</th>
                <th className="px-4 py-3.5">Teléfono</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right">
                  Pago mensual
                </th>
                <th className="whitespace-nowrap px-4 py-3.5">Mes pendiente</th>
                <th
                  className="whitespace-nowrap px-4 py-3.5"
                  title="Día de cobro dentro del mes pendiente del panel (mismo día del mes que inicio de servicio + período, o el día de pago de la cuenta)."
                >
                  Fecha de pago
                </th>
                <th className="px-4 py-3.5 text-center">
                  Notificar
                </th>
                <th className="px-4 py-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingUi ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm">
                    <span className="inline-flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                      <RefreshCw
                        className="h-4 w-4 animate-spin"
                        aria-hidden
                      />
                      Cargando…
                    </span>
                  </td>
                </tr>
              ) : upcomingRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400"
                  >
                    No hay cobros pendientes en alcance financiero para{" "}
                    {monthLabel}, o todos los clientes ya tienen el monto
                    completo ese mes.
                  </td>
                </tr>
              ) : (
                upcomingRows.map((row) => (
                  <tr
                    key={row.id_subscription}
                    className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-50">
                      {row.clientLabel}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {row.accountName}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {row.phone}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums font-medium text-zinc-900 dark:text-zinc-50">
                      {row.monthlyPriceDue === null
                        ? "—"
                        : formatMoney(row.monthlyPriceDue)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-800 dark:text-foreground">
                      <span className="font-medium">{row.pendingMonthLabel}</span>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 tabular-nums font-medium ${
                        row.fechaDePagoIso
                          ? "text-zinc-900 dark:text-foreground"
                          : "text-amber-800 dark:text-amber-200"
                      }`}
                    >
                      {row.fechaDePagoLabel}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.notifyUrl ? (
                        <a
                          href={row.notifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
                          aria-label={`Enviar notificación de pago a ${row.clientLabel}`}
                        >
                          <FaWhatsapp className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                          Notificar
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400 dark:text-zinc-500">
                          Sin teléfono ni correo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/administration/subscriptions/${row.id_account}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:text-brand-300"
                      >
                        Ver suscripción
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableScrollArea>
      </section>

      <section aria-labelledby="profiles-heading" className="space-y-4">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="profiles-heading"
              className="text-lg font-semibold text-foreground"
            >
              Perfiles de todas las cuentas
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Todos los perfiles activos en suscripciones. Busca por nombre del
              cliente, cuenta o teléfono.
            </p>
          </div>
        </div>

        {profilesError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {profilesError}
          </p>
        )}

        <TableSearchInput
          id="dashboard-profiles-search"
          value={profilesSearch}
          onChange={setProfilesSearch}
          placeholder="Buscar por cliente, cuenta o teléfono…"
          aria-label="Buscar perfiles por cliente, cuenta o teléfono"
        />

        <TableScrollArea>
          <table className="w-full border-collapse text-left text-sm min-w-[max(100%,36rem)]">
            <thead className="border-b border-border bg-muted/40">
              <tr className="text-xs font-medium text-muted-foreground">
                <th className="px-4 py-3.5">Cliente</th>
                <th className="px-4 py-3.5">Cuenta</th>
                <th className="px-4 py-3.5">Teléfono</th>
                <th className="px-4 py-3.5">Usuario</th>
                {showPinColumn && <th className="px-4 py-3.5">PIN</th>}
                <th className="px-4 py-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingUi ? (
                <tr>
                  <td
                    colSpan={showPinColumn ? 6 : 5}
                    className="px-4 py-10 text-center text-sm"
                  >
                    <span className="inline-flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                      <RefreshCw
                        className="h-4 w-4 animate-spin"
                        aria-hidden
                      />
                      Cargando…
                    </span>
                  </td>
                </tr>
              ) : profileRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showPinColumn ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400"
                  >
                    No hay perfiles registrados en suscripciones.
                  </td>
                </tr>
              ) : filteredProfileRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showPinColumn ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400"
                  >
                    No hay resultados para &quot;{profilesSearch.trim()}&quot;.
                  </td>
                </tr>
              ) : (
                filteredProfileRows.map((row) => (
                  <tr
                    key={row.id_subscription}
                    className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-50">
                      {row.clientLabel}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {row.accountName}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {row.phone}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {row.user}
                    </td>
                    {showPinColumn && (
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {row.pinIncluded ? row.pin : "—"}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/administration/subscriptions/${row.id_account}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:text-brand-300"
                      >
                        Ver suscripción
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableScrollArea>
      </section>
    </div>
  )
}
