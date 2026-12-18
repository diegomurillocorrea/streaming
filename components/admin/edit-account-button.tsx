"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Pencil } from "lucide-react"
import {
  AccountFormDialog,
  type AccountFormAccount,
  type CompanyOption,
  type EmailOption,
} from "@/components/admin/account-form-dialog"
import { Button } from "@/components/ui/button"

type EditAccountButtonProps = {
  account: AccountFormAccount
  companies: CompanyOption[]
  emails: EmailOption[]
}

export const EditAccountButton = ({
  account,
  companies,
  emails,
}: EditAccountButtonProps) => {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const handleSaved = () => {
    setOpen(false)
    router.refresh()
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="cursor-pointer border-zinc-300 text-zinc-800 hover:bg-zinc-100 dark:border-emerald-600 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
        aria-label={`Editar cuenta ${account.account_name ?? account.id_account}`}
      >
        <Pencil className="mr-2 h-4 w-4" aria-hidden />
        Editar cuenta
      </Button>

      <AccountFormDialog
        open={open}
        onOpenChange={setOpen}
        account={account}
        companies={companies}
        emails={emails}
        onSaved={handleSaved}
      />
    </>
  )
}
