"use client"

import { PlayinLogo } from "@/components/brand/playin-logo"

export function Footer() {
  return (
    <footer
      role="contentinfo"
      aria-label="Pie de página"
      className="flex w-full items-center justify-between gap-4 border-t border-border py-5 ps-4 pe-16 text-xs text-muted-foreground md:ps-8 md:pe-16"
    >
      <PlayinLogo variant="icon" size={18} />
      <span>DAIEGO LLC © 2026</span>
    </footer>
  )
}
