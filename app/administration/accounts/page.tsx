"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

import { LuPlus, LuPencil, LuTrash2, LuRefreshCw } from "react-icons/lu";

import {
  AccountFormDialog,
  type AccountFormAccount,
} from "@/components/admin/account-form-dialog";
import { TableScrollArea } from "@/components/admin/table-scroll-area";
import { TableSearchInput } from "@/components/admin/table-search-input";
import { DEFAULT_MAX_CLIENTS } from "@/lib/account-max-clients";
import { canAccessAccountSubscriptionsPage } from "@/lib/account-subscriptions-access";
import { formatRecurringPaymentDayLabel } from "@/lib/subscription-dates";
import { formatSupabaseError } from "@/lib/format-supabase-error";
import { rowMatchesSearch } from "@/lib/table-search";

/**
 * Orden de filas en Cuentas por servicio (coincidencia en `company_name`).
 * 1 Disney → 2 Prime Video → 3 Netflix → 4 Crunchyroll → 5 Spotify → 6 Gmail; resto al final.
 */
const ACCOUNT_TABLE_SERVICE_ORDER = [
  "disney",
  "prime video",
  "netflix",
  "crunchyroll",
  "spotify",
  "gmail",
] as const;

function getCompanyNameFromAccount(acc) {
  return (
    (Array.isArray(acc.companies)
      ? acc.companies[0]?.company_name
      : acc.companies?.company_name) ?? ""
  );
}

function getCompanyMembershipMonthlyCostFromAccount(acc) {
  const co = Array.isArray(acc.companies)
    ? acc.companies[0]
    : acc.companies;
  const v = co?.membership_monthly_cost;
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

function getAccountCompanySortRank(companyName: string) {
  const n = companyName.trim().toLowerCase();
  for (let i = 0; i < ACCOUNT_TABLE_SERVICE_ORDER.length; i++) {
    if (n.includes(ACCOUNT_TABLE_SERVICE_ORDER[i])) return i;
  }
  return ACCOUNT_TABLE_SERVICE_ORDER.length;
}

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountFormAccount | null>(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [tableSearch, setTableSearch] = useState("");

  /** Evita mismatch de hidratación SSR/cliente en el botón Actualizar (disabled vs loading). */
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const sortedAccounts = useMemo(() => {
    return [...accounts].sort((a, b) => {
      const rankA = getAccountCompanySortRank(getCompanyNameFromAccount(a));
      const rankB = getAccountCompanySortRank(getCompanyNameFromAccount(b));
      if (rankA !== rankB) return rankA - rankB;
      const idA = a.id_account ?? 0;
      const idB = b.id_account ?? 0;
      return idA - idB;
    });
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    if (!tableSearch.trim()) return sortedAccounts;
    return sortedAccounts.filter((acc) => {
      const companyName = getCompanyNameFromAccount(acc);
      const membershipCost = getCompanyMembershipMonthlyCostFromAccount(acc);
      const emailAddr =
        (Array.isArray(acc.emails)
          ? acc.emails[0]?.email_address
          : acc.emails?.email_address) ?? "";
      return rowMatchesSearch(
        [
          acc.id_account != null ? String(acc.id_account) : "",
          acc.account_name,
          companyName,
          emailAddr,
          acc.payment_date,
          membershipCost != null ? String(membershipCost) : "",
          acc.account_price_by_client != null
            ? String(acc.account_price_by_client)
            : "",
          acc.max_clients != null ? String(acc.max_clients) : "",
        ],
        tableSearch
      );
    });
  }, [sortedAccounts, tableSearch]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const supabase = createBrowserClient();

    const [
      { data: accountsData, error: accountsError },
      { data: companiesData, error: companiesError },
      { data: emailsData, error: emailsError },
    ] = await Promise.all([
      supabase
        .from("accounts")
        .select(
          `
          id_account,
          id_company,
          id_email,
          password,
          account_name,
          payment_date,
          created_at,
          account_price_by_client,
          pin_included,
          max_clients,
          companies (
            company_name,
            membership_monthly_cost
          ),
          emails (
            email_address
          )
        `
        )
        .order("id_account", { ascending: true }),
      supabase
        .from("companies")
        .select("id_company, company_name, membership_monthly_cost")
        .order("company_name", { ascending: true }),
      supabase
        .from("emails")
        .select("id_email, email_address")
        .order("email_address", { ascending: true }),
    ]);

    if (accountsError) {
      const msg = formatSupabaseError(accountsError, "No se pudieron cargar las cuentas.");
      console.error("accounts error =>", msg, accountsError);
      setLoadError(msg);
    }
    if (companiesError) {
      console.error("companies error =>", formatSupabaseError(companiesError), companiesError);
    }
    if (emailsError) {
      console.error("emails error =>", formatSupabaseError(emailsError), emailsError);
    }

    setAccounts(accountsData ?? []);
    setCompanies(companiesData ?? []);
    setEmails(emailsData ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadData();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadData]);

  function openCreateDialog() {
    setEditingAccount(null);
    setIsDialogOpen(true);
  }

  function openEditDialog(account) {
    setEditingAccount(account);
    setIsDialogOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    const supabase = createBrowserClient();

    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id_account", deleteTarget.id_account);

    if (error) {
      console.error("delete account error =>", error);
    } else {
      setDeleteTarget(null);
      await loadData();
    }

    setDeleting(false);
  }

  return (
    <main className="mx-auto space-y-4">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-foreground md:text-[30px]">Cuentas</h1>
          <p className="text-sm text-zinc-600 dark:text-muted-foreground">
            Administra todas las cuentas de streaming y su información asociada.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="cursor-pointer border-zinc-300 hover:bg-zinc-50 dark:border-border"
            onClick={loadData}
            disabled={hasMounted && loading}
            title="Actualizar"
          >
            <LuRefreshCw
              className={`h-4 w-4 ${hasMounted && loading ? "animate-spin" : ""}`}
            />
          </Button>
          <Button
            className="cursor-pointer bg-brand-600 text-white hover:bg-brand-700"
            onClick={openCreateDialog}
          >
            <LuPlus className="mr-2 h-4 w-4" />
            Nueva cuenta
          </Button>
        </div>
      </header>

      {loadError && (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
        >
          {loadError}
        </p>
      )}

      <Card className="border border-zinc-200 bg-white dark:border-border dark:bg-card">
        <CardHeader>
          <CardTitle className="text-base">Lista de cuentas</CardTitle>
          <CardDescription>
            Todas las cuentas guardadas en la tabla <code>accounts</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <TableSearchInput
            id="accounts-table-search"
            value={tableSearch}
            onChange={setTableSearch}
            placeholder="Buscar por ID, cuenta, servicio, email, cupos, costo o precio al cliente…"
            aria-label="Buscar en la lista de cuentas"
          />
          <TableScrollArea>
            <table className="w-full min-w-max border-collapse text-sm">
              <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-white dark:border-border dark:bg-card">
                <tr className="text-left text-xs font-medium text-muted-foreground">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Nombre de cuenta</th>
                  <th className="py-3.5 px-4">Servicio</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Fecha de pago</th>
                  <th className="py-3.5 px-4 text-center">Cupos</th>
                  <th
                    className="py-3.5 px-4 text-right"
                    title="Definido en Empresas por servicio"
                  >
                    Costo membresía
                  </th>
                  <th className="py-3.5 px-4 text-right">Precio al cliente</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground">
                      Cargando cuentas...
                    </td>
                  </tr>
                ) : accounts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground">
                      Aún no hay cuentas. Haz clic en &quot;Nueva cuenta&quot; para agregar la primera.
                    </td>
                  </tr>
                ) : filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground">
                      No hay resultados para &quot;{tableSearch.trim()}&quot;.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((acc) => {
                    const rowMembershipCost =
                      getCompanyMembershipMonthlyCostFromAccount(acc);
                    return (
                    <tr
                      key={acc.id_account}
                      className="border-b border-zinc-100 last:border-b-0 dark:border-border"
                    >
                      <td className="py-3.5 px-4 align-middle text-zinc-700 dark:text-foreground">
                        {acc.id_account ?? "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-zinc-900 dark:text-foreground">
                        {acc.id_account != null && acc.account_name ? (
                          canAccessAccountSubscriptionsPage(acc) ? (
                            <Link
                              href={`/administration/subscriptions/${acc.id_account}`}
                              className="font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:text-muted-foreground dark:focus-visible:outline-brand-400"
                              aria-label={`Ver clientes y pagos de la cuenta ${acc.account_name}`}
                            >
                              {acc.account_name}
                            </Link>
                          ) : (
                            <span
                              className="font-medium text-zinc-600 dark:text-muted-foreground/90"
                              title="Configura día de pago y precio al cliente en esta cuenta para abrir suscripciones"
                              aria-label={`${acc.account_name}: completa día de pago y precio al cliente para ver suscripciones`}
                            >
                              {acc.account_name}
                            </span>
                          )
                        ) : (
                          acc.account_name || "-"
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-zinc-900 dark:text-foreground">
                        {(Array.isArray(acc.companies)
                          ? acc.companies[0]?.company_name
                          : acc.companies?.company_name) ?? "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-zinc-600 dark:text-muted-foreground">
                        {(Array.isArray(acc.emails)
                          ? acc.emails[0]?.email_address
                          : acc.emails?.email_address) ?? "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-zinc-600 dark:text-muted-foreground">
                        {formatRecurringPaymentDayLabel(acc.payment_date) ?? "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-center tabular-nums text-zinc-700 dark:text-foreground">
                        {acc.max_clients ?? DEFAULT_MAX_CLIENTS}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-right text-zinc-600 dark:text-muted-foreground">
                        {rowMembershipCost != null
                          ? `$${rowMembershipCost.toFixed(2)}`
                          : "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle text-right text-zinc-600 dark:text-muted-foreground">
                        {acc.account_price_by_client !== null &&
                        acc.account_price_by_client !== undefined
                          ? `$${Number(acc.account_price_by_client).toFixed(2)}`
                          : "-"}
                      </td>
                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            className="cursor-pointer border-zinc-300 hover:bg-zinc-50 dark:border-border"
                            onClick={() => openEditDialog(acc)}
                          >
                            <LuPencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="cursor-pointer border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/60 dark:text-red-400 dark:hover:bg-red-500 dark:hover:text-white"
                            onClick={() => setDeleteTarget(acc)}
                          >
                            <LuTrash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </TableScrollArea>
        </CardContent>
      </Card>

      <AccountFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        account={editingAccount}
        companies={companies}
        emails={emails}
        onSaved={loadData}
      />

        {/* MODAL ELIMINAR */}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="border-zinc-200 bg-white text-zinc-900 dark:bg-card dark:border-border dark:text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar cuenta</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Seguro que deseas eliminar la cuenta{" "}
              <span className="font-mono text-zinc-700 dark:text-muted-foreground">
                {deleteTarget?.account_name}
              </span>
              ? Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
