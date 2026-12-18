"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { createClient as createBrowserClient } from "@/lib/supabase/client"
import {
  DEFAULT_MAX_CLIENTS,
  MAX_MAX_CLIENTS,
  MIN_MAX_CLIENTS,
  maxClientsBelowSubscriptionCountMessage,
  parseMaxClientsFormValue,
} from "@/lib/account-max-clients"
import { paymentDayOfMonthFromAccountDate } from "@/lib/subscription-dates"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select"

export type AccountFormAccount = {
  id_account: number
  account_name?: string | null
  id_company?: number | null
  id_email?: number | null
  password?: string | null
  payment_date?: string | null
  account_price_by_client?: number | null
  pin_included?: boolean | null
  max_clients?: number | null
}

export type CompanyOption = {
  id_company: number
  company_name: string
  membership_monthly_cost?: number | null
}

export type EmailOption = {
  id_email: number
  email_address: string
}

type AccountFormState = {
  account_name: string
  id_company: string
  id_email: string
  password: string
  payment_day: string
  account_price_by_client: string
  pin_included: boolean
  max_clients: string
}

const controlClass =
  "h-11 rounded-xl border-zinc-200 bg-white text-sm text-zinc-900 shadow-none placeholder:text-zinc-400 dark:border-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-50 dark:placeholder:text-emerald-300/50"

const selectTriggerClass = `${controlClass} w-full min-w-0 max-w-full justify-between overflow-hidden px-3.5 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate`

const selectContentClass =
  "max-h-72 border-zinc-200 bg-white text-zinc-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-50"

const hintClass = "text-xs leading-relaxed text-zinc-500 dark:text-emerald-300/90"

const paymentDateFromDay = (
  dayRaw: string,
  previousDate: string | null | undefined
): string | null => {
  const trimmed = dayRaw.trim()
  if (!trimmed) return null
  const day = Number(trimmed)
  if (!Number.isInteger(day) || day < 1 || day > 31) return null
  const previousDay = paymentDayOfMonthFromAccountDate(previousDate)
  if (previousDate && previousDay === day) {
    return previousDate.split("T")[0]
  }
  return `2000-01-${String(day).padStart(2, "0")}`
}

type AccountFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: AccountFormAccount | null
  companies: CompanyOption[]
  emails: EmailOption[]
  onSaved: () => void | Promise<void>
}

const buildAccountFormState = (
  account: AccountFormAccount | null
): AccountFormState => {
  if (!account) {
    return {
      account_name: "",
      id_company: "",
      id_email: "",
      password: "",
      payment_day: "",
      account_price_by_client: "",
      pin_included: true,
      max_clients: String(DEFAULT_MAX_CLIENTS),
    }
  }

  return {
    account_name: account.account_name ?? "",
    id_company: account.id_company ? String(account.id_company) : "",
    id_email: account.id_email ? String(account.id_email) : "",
    password: account.password ?? "",
    payment_day: (() => {
      const day = paymentDayOfMonthFromAccountDate(account.payment_date)
      return day === null ? "" : String(day)
    })(),
    account_price_by_client:
      account.account_price_by_client !== null &&
      account.account_price_by_client !== undefined
        ? String(account.account_price_by_client)
        : "",
    pin_included:
      account.pin_included === null || account.pin_included === undefined
        ? true
        : Boolean(account.pin_included),
    max_clients:
      account.max_clients !== null && account.max_clients !== undefined
        ? String(account.max_clients)
        : String(DEFAULT_MAX_CLIENTS),
  }
}

type AccountFormDialogBodyProps = {
  account: AccountFormAccount | null
  companies: CompanyOption[]
  emails: EmailOption[]
  onOpenChange: (open: boolean) => void
  onSaved: () => void | Promise<void>
}

const AccountFormDialogBody = ({
  account,
  companies,
  emails,
  onOpenChange,
  onSaved,
}: AccountFormDialogBodyProps) => {
  const [form, setForm] = useState<AccountFormState>(() =>
    buildAccountFormState(account)
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    const supabase = createBrowserClient()

    const maxClientsParsed = parseMaxClientsFormValue(form.max_clients)
    if (maxClientsParsed.ok === false) {
      setSaveError(maxClientsParsed.message)
      setSaving(false)
      return
    }

    if (account) {
      const { count, error: countError } = await supabase
        .from("subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("id_account", account.id_account)

      if (countError) {
        console.error("subscription count error =>", countError)
        setSaveError(
          countError.message ||
            "No se pudo verificar las suscripciones de la cuenta"
        )
        setSaving(false)
        return
      }

      const subscriptionCount = count ?? 0
      if (maxClientsParsed.value < subscriptionCount) {
        setSaveError(
          maxClientsBelowSubscriptionCountMessage(
            maxClientsParsed.value,
            subscriptionCount
          )
        )
        setSaving(false)
        return
      }
    }

    const paymentDate = paymentDateFromDay(
      form.payment_day,
      account?.payment_date
    )
    if (form.payment_day.trim() && paymentDate === null) {
      setSaveError("La fecha de pago debe ser un día del 1 al 31")
      setSaving(false)
      return
    }

    const payload = {
      account_name: form.account_name.trim(),
      id_company: form.id_company ? Number(form.id_company) : null,
      id_email: form.id_email ? Number(form.id_email) : null,
      password: form.password || "",
      payment_date: paymentDate,
      account_price_by_client:
        form.account_price_by_client === "" ||
        form.account_price_by_client === null
          ? null
          : Number.parseFloat(form.account_price_by_client),
      pin_included: Boolean(form.pin_included),
      max_clients: maxClientsParsed.value,
    }

    let error

    if (account) {
      const { error: updateError } = await supabase
        .from("accounts")
        .update(payload)
        .eq("id_account", account.id_account)
      error = updateError
    } else {
      const { error: insertError } = await supabase
        .from("accounts")
        .insert(payload)
      error = insertError
    }

    if (error) {
      console.error("save account error =>", error)
      setSaveError(error.message || "Error al guardar la cuenta")
      setSaving(false)
      return
    }

    onOpenChange(false)
    await onSaved()
    setSaving(false)
  }

  const selectedEmail =
    emails.find((item) => String(item.id_email) === form.id_email)
      ?.email_address ?? ""

  return (
    <>
      <DialogHeader className="shrink-0 space-y-1.5 px-6 pt-6 pr-14 pb-2 text-left sm:px-8 sm:pt-8">
        <DialogTitle className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
          {account ? "Editar cuenta" : "Nueva cuenta"}
        </DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-zinc-500 dark:text-emerald-200/80">
          {account
            ? "Actualiza la información de esta cuenta de streaming."
            : "Crea una nueva cuenta. El costo de membresía del servicio se define en Empresas."}
        </DialogDescription>
      </DialogHeader>

      <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSave}>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6 sm:px-8">
          <div className="space-y-2">
            <Label htmlFor="account_name">Nombre de cuenta</Label>
            <Input
              id="account_name"
              value={form.account_name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  account_name: e.target.value,
                }))
              }
              className={controlClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="id_company">Servicio (empresa)</Label>
              <Select
                value={form.id_company}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, id_company: value }))
                }
              >
                <SelectTrigger id="id_company" className={selectTriggerClass}>
                  <SelectValue placeholder="Seleccionar empresa" />
                </SelectTrigger>
                <SelectContent className={selectContentClass}>
                  {companies.map((c) => (
                    <SelectItem
                      key={c.id_company}
                      value={String(c.id_company)}
                    >
                      {c.company_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className={hintClass}>
                El costo de membresía mensual del servicio se edita en{" "}
                <Link
                  href="/administration/companies"
                  className="font-medium text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-300"
                >
                  Empresas
                </Link>
                .
              </p>
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="id_email">Email</Label>
              <Select
                value={form.id_email}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, id_email: value }))
                }
              >
                <SelectTrigger
                  id="id_email"
                  title={selectedEmail || undefined}
                  className={selectTriggerClass}
                >
                  <SelectValue placeholder="Seleccionar correo" />
                </SelectTrigger>
                <SelectContent className={selectContentClass}>
                  {emails.map((item) => (
                    <SelectItem
                      key={item.id_email}
                      value={String(item.id_email)}
                      className="break-all whitespace-normal"
                    >
                      {item.email_address}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="text"
              value={form.password}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, password: e.target.value }))
              }
              className={controlClass}
              autoComplete="off"
            />
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 dark:border-emerald-800 dark:bg-emerald-900/40">
            <input
              id="pin_included"
              type="checkbox"
              checked={form.pin_included}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  pin_included: e.target.checked,
                }))
              }
              className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 dark:border-emerald-600 dark:bg-emerald-950"
              aria-describedby="pin_included_desc"
            />
            <div className="min-w-0 space-y-1">
              <Label
                htmlFor="pin_included"
                className="cursor-pointer text-sm font-medium leading-snug"
              >
                Mostrar columna PIN (suscripciones)
              </Label>
              <p id="pin_included_desc" className={hintClass}>
                Si está activo, en la vista de clientes por cuenta se muestra la
                columna para el PIN de cada suscripción.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="payment_day">Fecha de pago</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="payment_day"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={31}
                  step={1}
                  value={form.payment_day}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      payment_day: e.target.value,
                    }))
                  }
                  className={`${controlClass} w-24 tabular-nums`}
                  placeholder="11"
                  aria-describedby="payment_day_desc"
                />
                <span className="text-sm text-zinc-600 dark:text-emerald-200">
                  de cada mes
                </span>
              </div>
              <p id="payment_day_desc" className={hintClass}>
                Se cobra ese día todos los meses, sin un mes ni un año fijos.
              </p>
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="max_clients">Cupos máximos</Label>
              <Input
                id="max_clients"
                type="number"
                min={MIN_MAX_CLIENTS}
                max={MAX_MAX_CLIENTS}
                step={1}
                value={form.max_clients}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    max_clients: e.target.value,
                  }))
                }
                className={`${controlClass} tabular-nums`}
                aria-describedby="max_clients_desc"
                required
              />
              <p id="max_clients_desc" className={hintClass}>
                Suscripciones permitidas en esta cuenta ({MIN_MAX_CLIENTS}–
                {MAX_MAX_CLIENTS}).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="account_price_by_client">Precio al cliente</Label>
            <div className="relative max-w-xs">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-zinc-500 dark:text-emerald-300">
                $
              </span>
              <Input
                id="account_price_by_client"
                type="number"
                min={0}
                step="0.01"
                value={form.account_price_by_client}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    account_price_by_client: e.target.value,
                  }))
                }
                className={`${controlClass} pl-8 tabular-nums`}
                placeholder="0.00"
                aria-describedby="account_price_by_client_desc"
              />
            </div>
            <p id="account_price_by_client_desc" className={hintClass}>
              Monto que cada cliente debe pagar por su cupo.
            </p>
          </div>

          {saveError && (
            <p className="text-sm text-red-600 dark:text-red-300" role="alert">
              {saveError}
            </p>
          )}
        </div>

        <DialogFooter className="shrink-0 gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-emerald-800 dark:bg-emerald-950/80 sm:px-8">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="h-11 rounded-xl border-zinc-200 px-5 dark:border-emerald-700 dark:bg-transparent dark:text-emerald-50 dark:hover:bg-emerald-900"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="h-11 rounded-xl bg-emerald-600 px-5 text-white hover:bg-emerald-500"
            disabled={saving}
          >
            {saving
              ? account
                ? "Guardando..."
                : "Creando..."
              : account
                ? "Guardar cambios"
                : "Crear cuenta"}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export const AccountFormDialog = ({
  open,
  onOpenChange,
  account,
  companies,
  emails,
  onSaved,
}: AccountFormDialogProps) => {
  const formKey = open
    ? `open-${account?.id_account ?? "create"}`
    : "closed"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92dvh,52rem)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl sm:max-w-3xl dark:border-emerald-800 dark:bg-emerald-950 dark:text-white">
        <AccountFormDialogBody
          key={formKey}
          account={account}
          companies={companies}
          emails={emails}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  )
}
