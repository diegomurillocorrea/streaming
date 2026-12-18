import type { ElementType } from "react"

interface PageHeaderProps {
  icon: ElementType<{ className?: string }>
  title: string
  description?: string
}

export const PageHeader = ({ icon: Icon, title, description }: PageHeaderProps) => {
  return (
    <header className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-foreground md:text-[30px]">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {description}
            </p>
          )}
        </div>
      </div>
    </header>
  )
}
