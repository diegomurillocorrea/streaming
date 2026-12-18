import Image from "next/image"

import { cn } from "@/lib/utils"

type Props = {
  variant?: "lockup" | "icon" | "wordmark"
  tone?: "default" | "onBrand" | "mono"
  size?: number
  className?: string
}

const getIconSrc = (tone: Props["tone"], size: number) => {
  if (tone === "onBrand") return "/brand/playin-icon-white.svg"
  if (tone === "mono") return "/brand/playin-icon-mono.svg"
  if (size < 24) return "/brand/playin-icon-flat.svg"
  return "/brand/playin-icon.svg"
}

const Wordmark = ({
  size,
  tone,
}: {
  size: number
  tone: NonNullable<Props["tone"]>
}) => {
  const fontSize = size * 0.85
  const textClass =
    tone === "onBrand"
      ? "text-white"
      : tone === "mono"
        ? "text-current"
        : "text-foreground"
  const dotColor = tone === "mono" ? "currentColor" : "#FF5DA2"

  return (
    <span
      aria-hidden
      className={cn(
        "font-display font-extrabold tracking-tight lowercase",
        textClass
      )}
      style={{ fontSize }}
    >
      play
      <span className="relative inline-block">
        ı
        <span
          aria-hidden
          className="absolute rounded-full"
          style={{
            top: "0.03em",
            left: "50%",
            width: "0.19em",
            height: "0.19em",
            transform: "translateX(-50%)",
            background: dotColor,
          }}
        />
      </span>
      n
    </span>
  )
}

export const PlayinLogo = ({
  variant = "lockup",
  tone = "default",
  size = 28,
  className,
}: Props) => {
  const showIcon = variant === "lockup" || variant === "icon"
  const showWordmark = variant === "lockup" || variant === "wordmark"
  const iconSrc = getIconSrc(tone, size)

  return (
    <span
      className={cn("inline-flex items-center", className)}
      style={{ gap: showIcon && showWordmark ? "0.4em" : undefined }}
      aria-label="Playin"
    >
      {showIcon ? (
        <Image
          src={iconSrc}
          alt=""
          width={size}
          height={size}
          className="shrink-0"
          style={{ width: size, height: size }}
          unoptimized
          aria-hidden
        />
      ) : null}
      {showWordmark ? <Wordmark size={size} tone={tone} /> : null}
    </span>
  )
}
