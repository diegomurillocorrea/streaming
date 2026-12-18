"use client";

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { usePathname } from "next/navigation"
import { LuSun } from "react-icons/lu"

import { PlayinLogo } from "@/components/brand/playin-logo"
import { createClient as createBrowserClient } from "@/lib/supabase/client"
import LogoutButton from "@/components/interface/LogoutButton"

const navItems = [
    {
        label: "Resumen",
        href: "/administration",
    },
    {
        label: "Correos",
        href: "/administration/emails",
    },
    {
        label: "Empresas",
        href: "/administration/companies",
    },
    {
        label: "Tarjetas",
        href: "/administration/cards",
    },
    {
        label: "Clientes",
        href: "/administration/clients",
    },
    {
        label: "Cuentas bancarias",
        href: "/administration/bank-accounts",
    },
    {
        label: "Cuentas",
        href: "/administration/accounts",
    },
];

export default function AdminSidebar() {
    const pathname = usePathname()
    const supabase = useMemo(() => createBrowserClient(), [])
    const [userEmail, setUserEmail] = useState<string | null>(null)

    useEffect(() => {
        let mounted = true

        supabase.auth.getUser().then(({ data }) => {
            if (!mounted) return
            setUserEmail(data?.user?.email ?? null)
        })

        return () => {
            mounted = false
        }
    }, [supabase])

    return (
        <aside className="h-screen sticky top-0 w-[240px] min-w-[240px] flex flex-col bg-ink border-r border-[#23263D]">
            <div className="px-4 py-5 border-b border-[#23263D]">
                <Link
                    href="/"
                    className="inline-flex items-center cursor-pointer"
                    aria-label="Playin — Inicio"
                >
                    <PlayinLogo tone="onBrand" size={28} />
                </Link>
                <p className="text-sm text-brand-200 mt-1">Administración</p>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1">
                {navItems.map((item) => {
                    const isActive = pathname === item.href

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={
                                isActive
                                    ? "block rounded-md bg-brand-900 text-white pl-2 pr-3 py-2 border-l-4 border-pop-500"
                                    : "block rounded-md text-brand-200 px-3 py-2 hover:bg-[#23263D] hover:text-white transition-colors"
                            }
                        >
                            <span className="text-sm font-medium">{item.label}</span>
                        </Link>
                    )
                })}
            </nav>

            <div className="px-4 pb-5 pt-4 border-t border-[#23263D] space-y-3">
                <div className="flex items-center gap-2 text-xs text-brand-200">
                    <LuSun className="h-4 w-4" />
                    <span>Modo claro</span>
                </div>

                <p className="text-[11px] text-brand-200 break-all">
                    {userEmail ?? ""}
                </p>

                <LogoutButton />
            </div>
        </aside>
    );
}
