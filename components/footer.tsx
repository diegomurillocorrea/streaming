"use client"

import { PlayinLogo } from "@/components/brand/playin-logo"

/** Cobalto de marca playin (mismo en light / dark). */
const BRAND_COBALT = "#2433F0"

export function Footer() {
  return (
    <footer
      className="flex w-full flex-wrap items-center justify-between gap-4 border-t border-white/25 px-4 py-4 text-white tablet:px-6 desktop:px-8"
      style={{ backgroundColor: BRAND_COBALT }}
      role="contentinfo"
      aria-label="Pie de página"
    >
      <span className="inline-flex items-center gap-2 text-sm font-medium text-white">
        <PlayinLogo variant="icon" tone="onBrand" size={28} />
      </span>
      <span
        className="text-sm font-medium text-white/85"
        aria-label="DAIEGO LLC copyright 2026"
      >
        DAIEGO LLC © 2026
      </span>
    </footer>
  )
}
