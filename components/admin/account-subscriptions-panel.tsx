"use client"

import { useMemo } from "react"

import { AccountSubscriptionsTable } from "@/components/admin/account-subscriptions-table"
import { useAdminPeriod } from "@/components/providers/admin-period-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  buildSubscriptionTableRows,
  type SubscriptionPayloadRow,
} from "@/lib/build-subscription-table-rows"
import { monthKeyFromHtmlMonth } from "@/lib/subscription-dates"

type BankAccountOption = {
  id_bank_account: number
  bank_name: string
}

type ClientOption = {
  id_client: number
  name: string
  lastName: string
  email: string | null
  phoneNumber: string | null
}

type AccountSubscriptionsPanelProps = {
  accountId: number
  maxClients: number
  subscriptionsPayload: SubscriptionPayloadRow[]
  clientsList: ClientOption[]
  bankAccounts: BankAccountOption[]
  accountPrice: number | null
  pinIncluded: boolean
  /** Nombre del servicio (compañía) o de la cuenta, para WhatsApp. */
  serviceLabel: string
  /** Contraseña de la cuenta (streaming), para el aviso por WhatsApp. */
  accountPassword: string
}

export const AccountSubscriptionsPanel = ({
  accountId,
  maxClients,
  subscriptionsPayload,
  clientsList,
  bankAccounts,
  accountPrice,
  pinIncluded,
  serviceLabel,
  accountPassword,
}: AccountSubscriptionsPanelProps) => {
  const { htmlMonth, monthLabel } = useAdminPeriod()

  const selectedMonthKey = useMemo(
    () => monthKeyFromHtmlMonth(htmlMonth),
    [htmlMonth]
  )

  const { rows, confirmedCount, registeredCount, pendingCount } = useMemo(
    () =>
      buildSubscriptionTableRows(
        subscriptionsPayload,
        selectedMonthKey,
        accountPrice
      ),
    [subscriptionsPayload, selectedMonthKey, accountPrice]
  )

  const subscriptionCount = subscriptionsPayload.length
  const emptySlots = Math.max(maxClients - subscriptionCount, 0)

  return (
    <>
      <div
        role="status"
        className="rounded-xl border border-brand-200/80 bg-brand-50/90 px-4 py-3 text-sm text-brand-950 dark:border-border dark:bg-card/40 dark:text-foreground"
      >
        <p className="font-semibold">Viendo {monthLabel}</p>
        <p className="mt-1 text-brand-900/90 dark:text-muted-foreground">
          El período restante y el estado se calculan por cobertura prepaga. Cambia
          el Periodo en el menú lateral para revisar otro mes.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-[13px] font-medium text-muted-foreground">
            Cupos usados
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {subscriptionCount}/{maxClients}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-[13px] font-medium text-muted-foreground">
            Confirmados
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
            Monto + comprobante
          </p>
          <p className={`mt-1 font-display text-3xl font-bold tabular-nums tracking-tight ${confirmedCount > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground"}`}>
            {confirmedCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-[13px] font-medium text-muted-foreground">
            Sin comprobante
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
            Monto registrado
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {registeredCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-[13px] font-medium text-muted-foreground">
            Pendientes
          </p>
          <p className={`mt-1 font-display text-3xl font-bold tabular-nums tracking-tight ${pendingCount > 0 ? "text-amber-700 dark:text-amber-400" : "text-foreground"}`}>
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <p className="text-[13px] font-medium text-muted-foreground">
            Cupos libres
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {emptySlots}
          </p>
        </div>
      </div>

      <Card className="border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
        <CardHeader>
          <CardTitle className="text-base">Clientes y control de pagos</CardTitle>
          <CardDescription>
            Registra un pago único con monto, banco, fecha y comprobante. Si
            cubres varios meses, el período restante baja al cambiar el Periodo
            (ej. 2 en junio → 1 en julio). Sin cobertura, el cliente queda
            pendiente para desvincular. Eliminar una suscripción también elimina
            sus pagos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AccountSubscriptionsTable
            accountId={accountId}
            paidMonthHtml={htmlMonth}
            rows={rows}
            emptySlots={emptySlots}
            maxClients={maxClients}
            subscriptionCount={subscriptionCount}
            clientsList={clientsList}
            bankAccounts={bankAccounts}
            accountPrice={accountPrice}
            pinIncluded={pinIncluded}
            serviceLabel={serviceLabel}
            accountPassword={accountPassword}
          />
        </CardContent>
      </Card>
    </>
  )
}
