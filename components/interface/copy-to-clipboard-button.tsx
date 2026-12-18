"use client"

import { useCallback, useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"

type CopyToClipboardButtonProps = {
  text: string
  label: string
  ariaLabel: string
  iconOnly?: boolean
  disabled?: boolean
  className?: string
}

export const CopyToClipboardButton = ({
  text,
  label,
  ariaLabel,
  iconOnly = false,
  disabled = false,
  className,
}: CopyToClipboardButtonProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (disabled || text.trim() === "") return

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      window.alert(
        "No se pudo copiar al portapapeles. Copia manualmente o revisa permisos del navegador."
      )
    }
  }, [disabled, text])

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={handleCopy}
        disabled={disabled}
        className={
          className ??
          "h-11 w-11 shrink-0 cursor-pointer border-zinc-300 text-zinc-800 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-600 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
        }
        aria-label={copied ? `${ariaLabel} (copiado)` : ariaLabel}
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden />
        ) : (
          <Copy className="h-4 w-4" aria-hidden />
        )}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      disabled={disabled}
      className={
        className ??
        "cursor-pointer border-zinc-300 text-zinc-800 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-600 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
      }
      aria-label={ariaLabel}
    >
      {copied ? (
        <>
          <Check className="mr-2 h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden />
          Copiado
        </>
      ) : (
        <>
          <Copy className="mr-2 h-4 w-4" aria-hidden />
          {label}
        </>
      )}
    </Button>
  )
}
