"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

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

import { Landmark, RefreshCw } from "lucide-react";
import { LuPlus, LuPencil, LuTrash2, LuCopy } from "react-icons/lu";

import { PageHeader } from "@/components/admin/page-header";

import { TableScrollArea } from "@/components/admin/table-scroll-area";
import { TableSearchInput } from "@/components/admin/table-search-input";
import { rowMatchesSearch } from "@/lib/table-search";

export default function BankAccountsAdminPage() {
    const supabase = useMemo(() => createBrowserClient(), []);

    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [globalError, setGlobalError] = useState("");

    const [createOpen, setCreateOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const [currentAccount, setCurrentAccount] = useState(null);

    const [formAccountName, setFormAccountName] = useState("");
    const [formAccountNumber, setFormAccountNumber] = useState("");
    const [formBankName, setFormBankName] = useState("");

    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [tableSearch, setTableSearch] = useState("");

    /** Evita mismatch de hidratación SSR/cliente en el botón Actualizar (disabled / spinner). */
    const [hasMounted, setHasMounted] = useState(false);

    useEffect(() => {
        setHasMounted(true);
    }, []);

    const filteredBankAccounts = useMemo(() => {
        if (!tableSearch.trim()) return accounts;
        return accounts.filter((row) =>
            rowMatchesSearch(
                [
                    row.id_bank_account,
                    row.account_name,
                    row.bank_name,
                    row.account_number,
                    row.created_at,
                ],
                tableSearch
            )
        );
    }, [accounts, tableSearch]);

    // ---------- Load data ----------
    const loadAccounts = async () => {
        setLoading(true);
        setGlobalError("");

        const { data, error } = await supabase
            .from("bank_accounts")
            .select("*")
            .order("id_bank_account", { ascending: true });

        if (error) {
            console.error(error);
            setGlobalError(error.message || "No se pudieron cargar las cuentas bancarias.");
        } else {
            setAccounts(data || []);
        }

        setLoading(false);
        setHasLoadedOnce(true);
    };

    useEffect(() => {
        loadAccounts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ---------- Helpers ----------
    const resetForm = () => {
        setFormAccountName("");
        setFormAccountNumber("");
        setFormBankName("");
        setGlobalError("");
    };

    const formatAccountNumber = (value) => {
        if (!value) return "-";
        const str = String(value).replace(/\s+/g, "");
        if (str.length <= 4) return str;
        return `••••••${str.slice(-4)}`;
    };

    const handleCopyAccountDetails = async (row) => {
        const copyText = `Banco: ${row.bank_name || "-"}
Nombre de cuenta: ${row.account_name || "-"}
Numero de cuenta: ${row.account_number || "-"}
Tipo de cuenta: Ahorro`;

        try {
            await navigator.clipboard.writeText(copyText);
            setGlobalError("");
        } catch (error) {
            console.error(error);
            setGlobalError("No se pudo copiar la información de la cuenta.");
        }
    };

    // ---------- Create ----------
    const openCreateModal = () => {
        setCurrentAccount(null);
        resetForm();
        setCreateOpen(true);
    };

    const handleCreate = async () => {
        if (!formAccountName.trim() || !formAccountNumber.trim() || !formBankName.trim()) {
            setGlobalError("Nombre, número y banco son obligatorios.");
            return;
        }

        setGlobalError("");
        setSaving(true);

        const payload = {
            account_name: formAccountName.trim(),
            account_number: formAccountNumber.trim(),
            bank_name: formBankName.trim(),
        };

        const { data, error } = await supabase
            .from("bank_accounts")
            .insert(payload)
            .select()
            .single();

        setSaving(false);

        if (error) {
            console.error(error);
            setGlobalError(error.message || "No se pudo crear la cuenta bancaria.");
            return;
        }

        setAccounts((prev) => [data, ...prev]);
        setCreateOpen(false);
    };

    // ---------- Edit ----------
    const openEditModal = (row) => {
        setCurrentAccount(row);
        setFormAccountName(row.account_name || "");
        setFormAccountNumber(row.account_number || "");
        setFormBankName(row.bank_name || "");
        setGlobalError("");
        setEditOpen(true);
    };

    const handleUpdate = async () => {
        if (!currentAccount) return;

        if (!formAccountName.trim() || !formAccountNumber.trim() || !formBankName.trim()) {
            setGlobalError("Nombre, número y banco son obligatorios.");
            return;
        }

        setGlobalError("");
        setSaving(true);

        const payload = {
            account_name: formAccountName.trim(),
            account_number: formAccountNumber.trim(),
            bank_name: formBankName.trim(),
        };

        const { data, error } = await supabase
            .from("bank_accounts")
            .update(payload)
            .eq("id_bank_account", currentAccount.id_bank_account)
            .select()
            .single();

        setSaving(false);

        if (error) {
            console.error(error);
            setGlobalError(error.message || "No se pudo actualizar la cuenta bancaria.");
            return;
        }

        setAccounts((prev) =>
            prev.map((item) =>
                item.id_bank_account === data.id_bank_account ? data : item
            )
        );
        setEditOpen(false);
    };

    // ---------- Delete ----------
    const openDeleteModal = (row) => {
        setCurrentAccount(row);
        setDeleteOpen(true);
    };

    const handleDelete = async () => {
        if (!currentAccount) return;

        setDeleting(true);
        setGlobalError("");

        const { error } = await supabase
            .from("bank_accounts")
            .delete()
            .eq("id_bank_account", currentAccount.id_bank_account);

        setDeleting(false);

        if (error) {
            console.error(error);
            setGlobalError(error.message || "No se pudo eliminar la cuenta bancaria.");
            return;
        }

        setAccounts((prev) =>
            prev.filter((item) => item.id_bank_account !== currentAccount.id_bank_account)
        );
        setDeleteOpen(false);
    };

    // ---------- Render ----------
    const isInitialLoading = !hasLoadedOnce;
    const isTableLoading = isInitialLoading || loading;

    return (
        <main className="mx-auto space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <PageHeader
                    icon={Landmark}
                    title="Cuentas bancarias"
                    description="Administra las cuentas bancarias de tu negocio."
                />

                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={loadAccounts}
                        disabled={hasMounted && isTableLoading}
                        className="h-9 gap-2 rounded-full border-border px-4 text-sm font-medium"
                        aria-label="Actualizar cuentas bancarias"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${hasMounted && isTableLoading ? "animate-spin" : ""}`}
                            aria-hidden
                        />
                        Actualizar
                    </Button>

                    <Button
                        variant="outline"
                        className="cursor-pointer border-zinc-300 hover:bg-zinc-50 dark:border-border"
                        asChild
                    >
                        <Link
                            href="/administration/bank-accounts/share"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Abrir la vista pública para clientes en una pestaña nueva"
                        >
                            Vista para clientes
                        </Link>
                    </Button>

                    <Button
                        className="cursor-pointer bg-brand-600 text-white hover:bg-brand-700"
                        onClick={openCreateModal}
                    >
                        <LuPlus className="mr-2 h-4 w-4" />
                        Nueva cuenta bancaria
                    </Button>
                </div>
            </div>

            {globalError && (
                <p className="text-sm text-red-600 dark:text-red-400">{globalError}</p>
            )}

            <Card className="border border-zinc-200 bg-white dark:border-border dark:bg-card">
                <CardHeader>
                    <CardTitle className="text-base">Lista de cuentas bancarias</CardTitle>
                    <CardDescription>
                        Todas las cuentas bancarias registradas.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <TableSearchInput
                        id="bank-accounts-table-search"
                        value={tableSearch}
                        onChange={setTableSearch}
                        placeholder="Buscar por nombre, banco o número de cuenta…"
                        aria-label="Buscar en la lista de cuentas bancarias"
                    />
                    <TableScrollArea>
                        <table className="w-full min-w-max border-collapse text-sm">
                            <thead className="border-b border-border bg-muted/40">
                                <tr className="text-left text-xs font-medium text-muted-foreground">
                                    <th className="py-3.5 px-4">ID</th>
                                    <th className="py-3.5 px-4">Nombre de cuenta</th>
                                    <th className="py-3.5 px-4">Banco</th>
                                    <th className="py-3.5 px-4">Número de cuenta</th>
                                    <th className="py-3.5 px-4">Creado el</th>
                                    <th className="py-3.5 px-4 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isTableLoading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground"
                                        >
                                            Cargando cuentas bancarias...
                                        </td>
                                    </tr>
                                ) : accounts.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground"
                                        >
                                            No se encontraron cuentas bancarias. Haz clic en
                                            &quot;Nueva cuenta bancaria&quot; para agregar una.
                                        </td>
                                    </tr>
                                ) : filteredBankAccounts.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-muted-foreground"
                                        >
                                            No hay resultados para &quot;{tableSearch.trim()}&quot;.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredBankAccounts.map((row) => (
                                        <tr
                                            key={row.id_bank_account}
                                            className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/50"
                                        >
                                            <td className="py-3.5 px-4 align-middle text-zinc-700 dark:text-foreground">
                                                {row.id_bank_account}
                                            </td>
                                            <td className="py-3.5 px-4 align-middle text-zinc-900 dark:text-foreground">
                                                {row.account_name}
                                            </td>
                                            <td className="py-3.5 px-4 align-middle text-zinc-900 dark:text-foreground">
                                                {row.bank_name}
                                            </td>
                                            <td className="py-3.5 px-4 align-middle text-zinc-600 dark:text-muted-foreground">
                                                {formatAccountNumber(row.account_number)}
                                            </td>
                                            <td className="py-3.5 px-4 align-middle text-zinc-600 dark:text-muted-foreground">
                                                {row.created_at
                                                    ? new Date(row.created_at).toLocaleString()
                                                    : "-"}
                                            </td>
                                            <td className="py-3.5 px-4 align-middle">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="icon"
                                                        variant="outline"
                                                        className="cursor-pointer border-zinc-300 hover:bg-zinc-50 dark:border-border"
                                                        onClick={() => handleCopyAccountDetails(row)}
                                                        aria-label="Copiar información de la cuenta"
                                                        title="Copiar"
                                                    >
                                                        <LuCopy className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="outline"
                                                        className="cursor-pointer border-zinc-300 hover:bg-zinc-50 dark:border-border"
                                                        onClick={() => openEditModal(row)}
                                                    >
                                                        <LuPencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="cursor-pointer text-zinc-400 hover:border hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                                                        onClick={() => openDeleteModal(row)}
                                                    >
                                                        <LuTrash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </TableScrollArea>
                </CardContent>
            </Card>

            {/* ---------- Create modal ---------- */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:bg-card dark:border-border dark:text-white">
                    <DialogHeader>
                        <DialogTitle>Nueva cuenta bancaria</DialogTitle>
                        <DialogDescription>
                            Agrega una nueva cuenta bancaria al sistema.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-2">
                        <div className="space-y-1">
                            <Label htmlFor="new-account-name">Nombre de cuenta</Label>
                            <Input
                                id="new-account-name"
                                type="text"
                                placeholder="Nombre de cuenta"
                                value={formAccountName}
                                onChange={(e) => setFormAccountName(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="new-bank-name">Banco</Label>
                            <Input
                                id="new-bank-name"
                                type="text"
                                placeholder="Nombre del banco"
                                value={formBankName}
                                onChange={(e) => setFormBankName(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="new-account-number">Número de cuenta</Label>
                            <Input
                                id="new-account-number"
                                type="text"
                                placeholder="Número de cuenta"
                                value={formAccountNumber}
                                onChange={(e) => setFormAccountNumber(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        {globalError && (
                            <p className="text-sm text-red-600 dark:text-red-400">{globalError}</p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                            disabled={saving}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={saving}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            {saving ? "Guardando..." : "Crear"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ---------- Edit modal ---------- */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:bg-card dark:border-border dark:text-white">
                    <DialogHeader>
                        <DialogTitle>Editar cuenta bancaria</DialogTitle>
                        <DialogDescription>
                            Actualiza la cuenta bancaria seleccionada.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-2">
                        <div className="space-y-1">
                            <Label htmlFor="edit-account-name">Nombre de cuenta</Label>
                            <Input
                                id="edit-account-name"
                                type="text"
                                value={formAccountName}
                                onChange={(e) => setFormAccountName(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="edit-bank-name">Banco</Label>
                            <Input
                                id="edit-bank-name"
                                type="text"
                                value={formBankName}
                                onChange={(e) => setFormBankName(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="edit-account-number">Número de cuenta</Label>
                            <Input
                                id="edit-account-number"
                                type="text"
                                value={formAccountNumber}
                                onChange={(e) => setFormAccountNumber(e.target.value)}
                                disabled={saving}
                            />
                        </div>

                        {globalError && (
                            <p className="text-sm text-red-600 dark:text-red-400">{globalError}</p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(false)}
                            disabled={saving}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleUpdate}
                            disabled={saving}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            {saving ? "Guardando..." : "Guardar cambios"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ---------- Delete modal ---------- */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent className="border-zinc-200 bg-white text-zinc-900 dark:bg-card dark:border-border dark:text-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Eliminar cuenta bancaria</AlertDialogTitle>
                        <AlertDialogDescription>
                            ¿Seguro que deseas eliminar{" "}
                            <span className="font-mono text-zinc-700 dark:text-muted-foreground">
                                {currentAccount?.account_name}
                            </span>
                            ? Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {deleting ? "Eliminando..." : "Eliminar"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}