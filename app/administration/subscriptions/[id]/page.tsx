import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { createClient as createServerClient } from "@/utils/supabase/server"
import { AccountSubscriptionsPanel } from "@/components/admin/account-subscriptions-panel"
import { EditAccountButton } from "@/components/admin/edit-account-button"
import { CopyAccountCredentialsButton } from "@/components/interface/copy-account-credentials-button"
import { CopyToClipboardButton } from "@/components/interface/copy-to-clipboard-button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getMaxClients } from "@/lib/account-max-clients"
import { accountLacksPaymentDayAndPrice } from "@/lib/account-subscriptions-access"
import { formatRecurringPaymentDayLabel } from "@/lib/subscription-dates"
import type { SubscriptionPayloadRow } from "@/lib/build-subscription-table-rows"

interface AccountSubscriptionsPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({
  params,
}: AccountSubscriptionsPageProps): Promise<Metadata> {
  const routeParams = await params
  const rawAccountId = routeParams?.id

  if (!rawAccountId) {
    return { title: "Suscripciones" }
  }

  const accountId = Number(rawAccountId)
  if (Number.isNaN(accountId)) {
    return { title: "Cuenta inválida" }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("accounts")
    .select("account_name, payment_date, account_price_by_client")
    .eq("id_account", accountId)
    .maybeSingle()

  if (error || !data) {
    return { title: "Cuenta no encontrada" }
  }

  if (accountLacksPaymentDayAndPrice(data)) {
    return { title: "Día de pago y precio al cliente requeridos" }
  }

  const accountLabel =
    data.account_name?.trim() || `Cuenta ${accountId}`

  return { title: accountLabel }
}

export default async function AccountSubscriptionsPage({
  params,
}: AccountSubscriptionsPageProps) {
  const routeParams = await params
  const rawAccountId = routeParams?.id

  if (!rawAccountId) {
    return (
      <main className="mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
          Suscripciones
        </p>
        <h1 className="text-2xl font-bold">Cuenta no encontrada</h1>
        <p className="text-sm text-zinc-600 dark:text-muted-foreground">
          No se proporcionó un id de cuenta en la URL. Usa una ruta como{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs dark:bg-muted">
            /administration/subscriptions/9
          </code>
          .
        </p>
      </main>
    )
  }

  const accountId = Number(rawAccountId)

  if (Number.isNaN(accountId)) {
    return (
      <main className="mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
          Suscripciones
        </p>
        <h1 className="text-2xl font-bold">Id de cuenta inválido</h1>
        <p className="text-sm text-zinc-600 dark:text-muted-foreground">
          El id de cuenta <code>{String(rawAccountId)}</code> no es válido.
        </p>
      </main>
    )
  }

  const supabase = await createServerClient()

  const [
    { data: subscriptions, error: subscriptionsError },
    { data: accountData, error: accountError },
    { data: clientsList },
    { data: bankAccounts },
    { data: companiesList },
    { data: emailsList },
  ] = await Promise.all([
    supabase
      .from("subscriptions")
      .select(
        `
        id_subscription,
        id_client,
        user,
        pin,
        service_start_date,
        service_end_date,
        period_in_months,
        created_at,
        id_account,
        accounts (
          id_account,
          account_name,
          payment_date,
          account_price_by_client,
          companies (
            company_name
          ),
          emails (
            email_address
          )
        ),
        clients (
          id_client,
          name,
          lastName,
          email,
          phoneNumber
        ),
        payments (
          id_payment,
          id_bank_account,
          amount,
          payment_date,
          paid_month,
          months_covered,
          payment_reference,
          receipt_storage_path,
          bank_accounts (
            bank_name
          )
        )
      `
      )
      .eq("id_account", accountId)
      .order("id_subscription", { ascending: true }),

    supabase
      .from("accounts")
      .select(
        `
        id_account,
        id_company,
        id_email,
        account_name,
        password,
        payment_date,
        account_price_by_client,
        pin_included,
        max_clients,
        companies ( company_name, membership_monthly_cost ),
        emails ( email_address )
      `
      )
      .eq("id_account", accountId)
      .maybeSingle(),

    supabase
      .from("clients")
      .select("id_client, name, lastName, email, phoneNumber")
      .order("id_client", { ascending: true }),

    supabase
      .from("bank_accounts")
      .select("id_bank_account, bank_name")
      .order("id_bank_account", { ascending: true }),

    supabase
      .from("companies")
      .select("id_company, company_name, membership_monthly_cost")
      .order("company_name", { ascending: true }),

    supabase
      .from("emails")
      .select("id_email, email_address")
      .order("email_address", { ascending: true }),
  ])

  if (accountError || !accountData) {
    return (
      <main className="mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
          Suscripciones
        </p>
        <h1 className="text-2xl font-bold">Cuenta no encontrada</h1>
        <p className="text-sm text-zinc-600 dark:text-muted-foreground">
          No existe una cuenta con el id {accountId} o no tienes permiso para verla.
        </p>
        <Link
          href="/administration/accounts"
          className="inline-flex text-sm font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:text-muted-foreground dark:focus-visible:outline-brand-400"
        >
          Volver a Cuentas
        </Link>
      </main>
    )
  }

  if (accountLacksPaymentDayAndPrice(accountData)) {
    const label =
      accountData.account_name?.trim() || `Cuenta ${accountId}`
    return (
      <main className="mx-auto max-w-lg space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
          Suscripciones
        </p>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-foreground">
          Completa la cuenta para continuar
        </h1>
        <p className="text-sm text-zinc-600 dark:text-muted-foreground">
          La cuenta{" "}
          <span className="font-medium text-zinc-900 dark:text-foreground">
            {label}
          </span>{" "}
          no tiene día de pago ni precio al cliente. Configura ambos en{" "}
          <strong className="font-semibold">Cuentas</strong> para gestionar
          suscripciones y pagos.
        </p>
        <Link
          href="/administration/accounts"
          className="inline-flex text-sm font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:text-muted-foreground dark:focus-visible:outline-brand-400"
        >
          Ir a Cuentas
        </Link>
      </main>
    )
  }

  if (subscriptionsError) {
    console.error("subscriptions query error =>", subscriptionsError)
    return (
      <main className="mx-auto space-y-4">
        <h1 className="text-2xl font-bold">Error al cargar suscripciones</h1>
        <p className="text-sm text-zinc-600 dark:text-muted-foreground">
          No se pudieron cargar los datos. Intenta nuevamente más tarde.
        </p>
      </main>
    )
  }

  const list = subscriptions ?? []

  const accountInfo = accountData ?? null
  const accountCompany = Array.isArray(accountInfo?.companies)
    ? accountInfo.companies[0]
    : accountInfo?.companies
  const accountEmailInfo = Array.isArray(accountInfo?.emails)
    ? accountInfo.emails[0]
    : accountInfo?.emails
  const accountName = accountInfo?.account_name ?? `Cuenta ${accountId}`
  const serviceName = accountCompany?.company_name ?? "-"
  const accountEmail = accountEmailInfo?.email_address ?? "-"
  const accountPassword = accountInfo?.password ?? ""
  const accountPaymentDay = accountInfo?.payment_date ?? null
  const accountPrice =
    accountInfo?.account_price_by_client !== null &&
    accountInfo?.account_price_by_client !== undefined
      ? Number(accountInfo.account_price_by_client)
      : null

  const membershipMonthlyCostRaw = accountCompany?.membership_monthly_cost
  const accountCost =
    membershipMonthlyCostRaw !== null &&
    membershipMonthlyCostRaw !== undefined
      ? Number(membershipMonthlyCostRaw)
      : null

  const pinIncluded =
    accountInfo?.pin_included === null ||
    accountInfo?.pin_included === undefined
      ? true
      : Boolean(accountInfo.pin_included)

  const maxClients = getMaxClients(accountInfo)

  const subscriptionsPayload = list as SubscriptionPayloadRow[]

  const canCopyEmail = accountEmail.trim() !== "" && accountEmail !== "-"
  const canCopyPassword = accountPassword.trim() !== ""
  const passwordDisplay = canCopyPassword ? accountPassword : "—"

  const editAccount = {
    id_account: accountInfo.id_account as number,
    account_name: accountInfo.account_name ?? null,
    id_company: accountInfo.id_company ?? null,
    id_email: accountInfo.id_email ?? null,
    password: accountInfo.password ?? null,
    payment_date: accountInfo.payment_date ?? null,
    account_price_by_client:
      accountInfo.account_price_by_client !== null &&
      accountInfo.account_price_by_client !== undefined
        ? Number(accountInfo.account_price_by_client)
        : null,
    pin_included: pinIncluded,
    max_clients: maxClients,
  }

  const companiesOptions = (companiesList ?? []).map((c) => ({
    id_company: c.id_company,
    company_name: c.company_name,
    membership_monthly_cost:
      c.membership_monthly_cost !== null &&
      c.membership_monthly_cost !== undefined
        ? Number(c.membership_monthly_cost)
        : null,
  }))

  const emailsOptions = (emailsList ?? []).map((e) => ({
    id_email: e.id_email,
    email_address: e.email_address,
  }))

  return (
    <main className="mx-auto space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Link
            href="/administration/accounts"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:text-muted-foreground dark:focus-visible:outline-brand-400"
            aria-label="Volver a Cuentas"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Cuentas
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-foreground md:text-3xl">
              {accountName}
            </h1>
            {serviceName !== "-" && (
              <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800 dark:border-border dark:bg-card dark:text-muted-foreground">
                {serviceName}
              </span>
            )}
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
            Suscripción
          </p>
        </div>
        <EditAccountButton
          account={editAccount}
          companies={companiesOptions}
          emails={emailsOptions}
        />
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border border-zinc-200 bg-white shadow-sm dark:border-border dark:bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-zinc-900 dark:text-foreground">
              Credenciales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                    Correo
                  </dt>
                  <dd className="break-all text-sm font-medium text-zinc-900 dark:text-foreground">
                    {accountEmail}
                  </dd>
                </div>
                <CopyToClipboardButton
                  text={canCopyEmail ? accountEmail : ""}
                  label="Copiar correo"
                  ariaLabel="Copiar correo"
                  iconOnly
                  disabled={!canCopyEmail}
                />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                    Contraseña
                  </dt>
                  <dd className="break-all font-mono text-sm font-medium text-zinc-900 dark:text-foreground">
                    {passwordDisplay}
                  </dd>
                </div>
                <CopyToClipboardButton
                  text={canCopyPassword ? accountPassword : ""}
                  label="Copiar contraseña"
                  ariaLabel="Copiar contraseña"
                  iconOnly
                  disabled={!canCopyPassword}
                />
              </div>
            </dl>
            <CopyAccountCredentialsButton
              email={accountEmail}
              password={accountPassword}
            />
          </CardContent>
        </Card>

        <Card className="border border-zinc-200 bg-white shadow-sm dark:border-border dark:bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-zinc-900 dark:text-foreground">
              Facturación
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                  Fecha de pago
                </dt>
                <dd className="text-sm font-medium text-zinc-900 dark:text-foreground">
                  {formatRecurringPaymentDayLabel(accountPaymentDay) ?? "—"}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                  Costo membresía (mensual)
                </dt>
                <dd className="text-sm font-medium text-zinc-900 dark:text-foreground">
                  {accountCost !== null && !Number.isNaN(accountCost)
                    ? `$${accountCost.toFixed(2)}`
                    : "—"}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                  Precio al cliente
                </dt>
                <dd className="text-sm font-medium text-zinc-900 dark:text-foreground">
                  {accountPrice !== null && !Number.isNaN(accountPrice)
                    ? `$${accountPrice.toFixed(2)}`
                    : "—"}
                </dd>
                <p className="text-xs text-zinc-400 dark:text-zinc-500">
                  Umbral del prepago: precio × meses cubiertos
                </p>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-muted-foreground">
                  Cupos máximos
                </dt>
                <dd className="text-sm font-medium tabular-nums text-zinc-900 dark:text-foreground">
                  {maxClients}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <AccountSubscriptionsPanel
        accountId={accountId}
        maxClients={maxClients}
        subscriptionsPayload={subscriptionsPayload}
        clientsList={
          (clientsList ?? []).map((c) => ({
            id_client: c.id_client,
            name: c.name ?? "",
            lastName: c.lastName ?? "",
            email: c.email ?? null,
            phoneNumber: c.phoneNumber ?? null,
          }))
        }
        bankAccounts={(bankAccounts ?? []).map((b) => ({
          id_bank_account: b.id_bank_account,
          bank_name: b.bank_name,
        }))}
        accountPrice={accountPrice}
        pinIncluded={pinIncluded}
        serviceLabel={
          serviceName.trim() !== "" && serviceName !== "-"
            ? serviceName
            : accountName
        }
        accountPassword={accountPassword}
      />
    </main>
  )
}

