import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

type Tone = "success" | "neutral" | "warning" | "danger" | "muted"

const toneClass: Record<Tone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  neutral:
    "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-white/5 dark:text-zinc-300 dark:ring-white/10",
  warning:
    "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20",
  danger:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20",
  muted:
    "bg-zinc-50 text-zinc-500 ring-zinc-400/20 dark:bg-white/5 dark:text-zinc-400 dark:ring-white/10",
}

type StatusBadgeProps = ComponentProps<"span"> & {
  tone: Tone
}

export const StatusBadge = ({
  tone,
  children,
  className,
  ...props
}: StatusBadgeProps) => {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        toneClass[tone],
        className
      )}
      {...props}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
}
