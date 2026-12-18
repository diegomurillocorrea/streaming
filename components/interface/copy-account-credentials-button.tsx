"use client"

import { CopyToClipboardButton } from "@/components/interface/copy-to-clipboard-button"

type CopyAccountCredentialsButtonProps = {
  email: string
  password: string
}

export const CopyAccountCredentialsButton = ({
  email,
  password,
}: CopyAccountCredentialsButtonProps) => {
  const emailLine = email && email !== "-" ? email : "(sin correo)"
  const passLine =
    password && password.trim() !== "" ? password : "(sin contraseña)"
  const text = `Correo: ${emailLine}\nContraseña: ${passLine}`

  return (
    <CopyToClipboardButton
      text={text}
      label="Copiar correo y contraseña"
      ariaLabel="Copiar correo y contraseña de la cuenta al portapapeles"
      className="mt-2 cursor-pointer border-zinc-300 text-zinc-800 hover:bg-zinc-100 dark:border-emerald-600 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
    />
  )
}
