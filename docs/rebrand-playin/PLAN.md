# Plan: aplicar el brandkit de **playin** a la app

> Este plan es para que un agente de código (Grok Build u otro) lo ejecute fase por fase.
> Brandkit de referencia: https://claude.ai/artifact/2JX2c43Lxkd6SEQ2jzsTBQ
> Assets listos en `docs/rebrand-playin/assets/`.

## Objetivo

Cambiar la identidad visual de **DAIEGO Streaming** a **playin** en toda la app de administración (Next.js 16 + Tailwind v4 + Supabase): nombre, logo, colores, tipografía y metadatos. **No** se cambia ninguna lógica, consulta a Supabase, ruta ni texto funcional.

## Reglas para el agente

1. Trabaja en una rama nueva desde `develop`: `feat/rebrand-playin`.
2. Haz **un commit por fase**, con el estilo del repo: `🎨 style(brand): ...` o `🚀 feat(brand): ...`.
3. No toques: `sql/`, `supabase/`, `lib/` (salvo que importe colores), `utils/supabase/`, `.env*`, `proxy.ts`.
4. El footer **sigue diciendo `DAIEGO LLC © 2026`**: es la razón social y se queda así.
5. Al final de cada fase corre `npm run lint` y `npm run build`. Si alguno falla, arregla el error antes de seguir.
6. Si no estás seguro de si un `emerald-*` indica un estado de pago o es decorativo, **déjalo en verde** y anótalo en la lista de dudas al final del PR.

---

## Datos de marca (fuente de verdad)

| Token | HEX | Uso |
|---|---|---|
| Cobalto | `#2433F0` | Principal: botones, links, foco, logo |
| Cobalto claro | `#5B67FF` | Principal en modo oscuro |
| Tinta | `#0D0F1F` | Texto y fondos oscuros (sidebar) |
| Rosa pop | `#FF5DA2` | Acento: como máximo el 10% de la pantalla (indicador activo, punto de la “i”, badges) |
| Hielo | `#EEF0FF` | Fondos suaves, hovers |
| Al día | `#12B76A` | **Solo** para el estado de pago “al día / pagado / activo” |
| Pendiente | `#F5A524` | Solo para el estado “pendiente” |
| Vencido | `#E5484D` | Solo para el estado “vencido”, error o destructivo |

Tipografía: **Unbounded** 700/800 para títulos y el logotipo, **Inter** 400–600 para todo lo demás. Reemplaza a Poppins.

Nombre: siempre en minúsculas, `playin`. En `<title>` y en oraciones va con mayúscula inicial: “Playin”.

---

## Fase 1: Assets del logo

**Archivos fuente:** `docs/rebrand-playin/assets/`

| Archivo | Destino | Para qué |
|---|---|---|
| `playin-icon.svg` | `public/brand/playin-icon.svg` | Ícono con volumen (sidebar, login, header) |
| `playin-icon-flat.svg` | `public/brand/playin-icon-flat.svg` y **también** `app/icon.svg` | Tamaños pequeños y favicon |
| `playin-icon-white.svg` | `public/brand/playin-icon-white.svg` | Sobre fondo cobalto |
| `playin-icon-mono.svg` | `public/brand/playin-icon-mono.svg` | Una tinta (usa `currentColor`) |
| `playin-icon-512.png` | `public/brand/playin-icon-512.png` | Open Graph / compartir |
| `apple-icon.png` | `app/apple-icon.png` | Ícono para iOS (180×180) |
| `icon-32.png` | `app/icon.png` | Respaldo del favicon |

Pasos:
1. Copia los archivos a los destinos.
2. Borra `app/favicon.ico`: Next usará `app/icon.svg`, `app/icon.png` y `app/apple-icon.png` automáticamente.
3. **No** borres todavía `public/DAIEGO.png`; se borra en la fase 7.

**Listo cuando:** `npm run build` pasa y la pestaña del navegador muestra el ícono nuevo.

---

## Fase 2: Tokens de color en `app/globals.css`

1. Reemplaza los valores de `:root` y `:root.dark` con estos (mantén los nombres de las variables):

```css
:root {
  color-scheme: light dark;
  --radius: 0.875rem;
  --background: hsl(0 0% 100%);
  --foreground: hsl(233 41% 9%);
  --card: hsl(0 0% 100%);
  --card-foreground: hsl(233 41% 9%);
  --popover: hsl(0 0% 100%);
  --popover-foreground: hsl(233 41% 9%);
  --primary: hsl(236 87% 54%);
  --primary-foreground: hsl(0 0% 100%);
  --secondary: hsl(233 100% 97%);
  --secondary-foreground: hsl(233 41% 9%);
  --muted: hsl(233 30% 96%);
  --muted-foreground: hsl(232 16% 35%);
  --accent: hsl(233 100% 97%);
  --accent-foreground: hsl(236 87% 40%);
  --destructive: hsl(358 75% 59%);
  --border: hsl(232 33% 91%);
  --input: hsl(232 33% 91%);
  --ring: hsl(236 87% 54%);
}

:root.dark {
  color-scheme: dark;
  --background: hsl(234 37% 7%);
  --foreground: hsl(233 33% 96%);
  --card: hsl(233 37% 12%);
  --card-foreground: hsl(233 33% 96%);
  --popover: hsl(233 37% 12%);
  --popover-foreground: hsl(233 33% 96%);
  --primary: hsl(236 100% 68%);
  --primary-foreground: hsl(0 0% 100%);
  --secondary: hsl(233 27% 19%);
  --secondary-foreground: hsl(233 33% 96%);
  --muted: hsl(233 27% 19%);
  --muted-foreground: hsl(232 20% 71%);
  --accent: hsl(233 27% 19%);
  --accent-foreground: hsl(233 33% 96%);
  --destructive: hsl(358 75% 59%);
  --border: hsl(233 27% 19%);
  --input: hsl(233 27% 19%);
  --ring: hsl(236 100% 68%);
}
```

> Nota: `--accent` de shadcn se usa para hovers, así que va en hielo y no en rosa. El rosa vive en las clases `pop-*`.

2. Dentro del bloque `@theme inline { ... }` agrega las escalas de marca, para poder usar clases como `bg-brand-600`, `text-pop-500` o `bg-ink`:

```css
  --color-brand-50: #EEF0FF;
  --color-brand-100: #DFE2FF;
  --color-brand-200: #C3C8FF;
  --color-brand-300: #9BA4FF;
  --color-brand-400: #6F7BFF;
  --color-brand-500: #4A57FA;
  --color-brand-600: #2433F0;
  --color-brand-700: #1A26CC;
  --color-brand-800: #1A22A3;
  --color-brand-900: #1B2280;
  --color-brand-950: #10144A;
  --color-pop-400: #FF8CC0;
  --color-pop-500: #FF5DA2;
  --color-pop-600: #F23D8B;
  --color-ink: #0D0F1F;
  --color-success: #12B76A;
  --color-warning: #F5A524;
  --font-display: var(--font-unbounded);
```

3. Cambia `--font-sans: var(--font-poppins);` por `--font-sans: var(--font-inter);`.
4. En `body { font-family: ... }`, cambia `var(--font-poppins)` por `var(--font-inter)`.
5. En `.focus-ring`, cambia `ring-emerald-500/50` por `ring-brand-500/50` y `dark:ring-offset-zinc-900` por `dark:ring-offset-ink`.
6. Actualiza el comentario de arriba del archivo: “Light: blanco + cobalto. Dark: tinta + cobalto claro. Marca playin.”

**Listo cuando:** compila y los componentes de `components/ui/` (botones, inputs, diálogos) se ven en cobalto.

---

## Fase 3: Tipografía en `app/layout.tsx`

1. Cambia el import: `import { Geist_Mono, Inter, Unbounded } from "next/font/google"`.
2. Reemplaza `Poppins` por:
   ```ts
   const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })
   const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["700", "800"] })
   ```
3. En `<body className>` usa `${inter.variable} ${unbounded.variable} ${geistMono.variable}`.
4. Metadatos:
   ```ts
   export const metadata = {
     title: { default: "Playin", template: "%s · Playin" },
     description: "Panel de administración de Playin: cuentas, clientes, suscripciones y pagos.",
     applicationName: "Playin",
     themeColor: "#2433F0",
   }
   ```
   (Si Next 16 avisa que `themeColor` va en `export const viewport`, muévelo ahí.)
5. **Borra `tailwind.config.ts`.** Con Tailwind v4 no se carga, porque `globals.css` no tiene `@config`. Hoy no tiene efecto y confunde: redefine `emerald` con grises. Antes de borrarlo confirma con `grep -rn "@config" app` que de verdad no se usa.

**Listo cuando:** el texto se ve en Inter y no queda ninguna referencia a `poppins` (`grep -rni poppins app components` no devuelve nada).

---

## Fase 4: Componente de marca reutilizable

Crea `components/brand/playin-logo.tsx` con este contrato:

```tsx
type Props = {
  variant?: "lockup" | "icon" | "wordmark"   // por defecto: "lockup"
  tone?: "default" | "onBrand" | "mono"      // default: ícono con volumen y texto en foreground
                                             // onBrand: ícono blanco y texto blanco (sobre cobalto)
                                             // mono: currentColor
  size?: number                              // alto del ícono en px, por defecto 28
  className?: string
}
```

Especificaciones:
- **Ícono:** `<Image src="/brand/playin-icon.svg" … unoptimized />`. Si `size < 24`, usa `/brand/playin-icon-flat.svg`. Con `tone="onBrand"`, usa `/brand/playin-icon-white.svg`.
- **Wordmark:** texto `playin` con `font-display font-extrabold tracking-tight lowercase`, de tamaño ≈ `size * 0.85`.
  - El punto de la “i” es rosa. Usa la “ı” sin punto (U+0131) dentro de un `<span className="relative inline-block">` y un `<span aria-hidden>` absoluto encima: `top: 0.03em; left: 50%; width: 0.19em; height: 0.19em; border-radius: 9999px; transform: translateX(-50%); background: #FF5DA2`. Con `tone="mono"`, el punto usa `currentColor`.
  - Para lectores de pantalla, el contenedor lleva `aria-label="Playin"` y el texto visual lleva `aria-hidden`.
- **Separación** entre ícono y texto: `0.4em`.

**Listo cuando:** el componente renderiza las tres variantes sin warnings de lint.

---

## Fase 5: Reemplazar el logo y el nombre

| Archivo | Qué cambiar |
|---|---|
| `app/administration/layout.tsx` (función del link de marca, ~línea 60–95) | Cambia `<Image src="/DAIEGO.png">` + `<span>Streaming</span>` por `<PlayinLogo size={size === "mobile" ? 24 : 32} />`. `aria-label="Playin — Inicio"`. |
| `components/interface/AdminSidebar.tsx` (~línea 63–80) | Cambia el logo y el texto “Streaming” por `<PlayinLogo tone="onBrand" size={28} />` (con texto blanco). Mantén “Administración” debajo. `aria-label="Playin — Inicio"`. |
| `app/login/page.tsx` (2 lugares: ~línea 80 y ~línea 200, en `LoginFallback`) | Cambia el `<h1>` con imagen + “Streaming” por `<h1><PlayinLogo size={44} /></h1>` (en móvil, 36). |
| `components/footer.tsx` | Fondo `BRAND_GREEN` → `#2433F0` (renombra la constante a `BRAND_COBALT`). El logo es `<PlayinLogo variant="icon" tone="onBrand" size={28} />` sin la caja `bg-zinc-900`. Texto `DAIEGO LLC © 2026` en `text-white/85`. **El texto legal se queda.** |

**Listo cuando:** `grep -rn "DAIEGO" app components` solo devuelve el footer (`DAIEGO LLC`) y el comentario del CSS ya no menciona DAIEGO.

---

## Fase 6: Colores escritos a mano

### 6a. Hex fijos del sidebar y del logout

| Antes | Después | Rol |
|---|---|---|
| `#0b2a23` (fondo sidebar) | `#0D0F1F` (`bg-ink`) | Fondo |
| `#0f3d35` (bordes) | `#23263D` | Bordes y divisores |
| `#0f5b49` (item activo / hover) | `#1B2280` (`bg-brand-900`) | Fondo de item activo |
| `#34d399` (indicador activo) | `#FF5DA2` (`bg-pop-500`) | Barra o punto del item activo |
| `#7ddbbf` | `#9BA4FF` (`text-brand-300`) | Texto secundario |
| `#a7f3d0` | `#C3C8FF` (`text-brand-200`) | Texto de items |
| `#d1fae5` | `#C3C8FF` (`text-brand-200`) | Subtítulo “Administración” |
| `#eafff5` | `#FFFFFF` | Hover y texto activo |

Archivos: `components/interface/AdminSidebar.tsx`, `components/interface/LogoutButton.tsx`.

### 6b. Clases `emerald-*` (unas 500 en 25 archivos)

**Regla de decisión, línea por línea:**

- **Es estado de pago o éxito** (pagado, al día, activo, confirmado, completado, check de éxito, monto cobrado): **se queda en `emerald-*`**. Tailwind v4 trae el emerald verde por defecto y coincide con el color “Al día”.
- **Es marca o interacción** (links, botones primarios, iconos decorativos en encabezados, focus/outline, fondos de encabezados de tabla, bordes decorativos, badges de período o mes, hovers): **cámbialo a `brand-*` con el mismo número**. Ejemplos: `text-emerald-700` → `text-brand-700`, `dark:bg-emerald-950` → `dark:bg-brand-950`, `focus-visible:outline-emerald-600` → `focus-visible:outline-brand-600`.
- **Fondos oscuros de tablas en dark** (`dark:bg-emerald-950`, `dark:border-emerald-900/60`, `dark:text-emerald-50/100`): usa `dark:bg-card`, `dark:border-border` y `dark:text-foreground` / `dark:text-muted-foreground`, para que sigan el tema.

Orden sugerido (de más a menos ocurrencias):

1. `app/administration/cards/page.tsx` (82)
2. `app/administration/subscriptions/[id]/page.tsx` (50)
3. `app/administration/page.tsx` (38)
4. `app/administration/companies/page.tsx` (33)
5. `app/administration/clients/page.tsx` (32)
6. `app/administration/bank-accounts/page.tsx` (32)
7. `app/administration/accounts/page.tsx` (30)
8. `components/admin/account-form-dialog.tsx` (28)
9. `app/administration/emails/page.tsx` (28)
10. `app/administration/bank-accounts/share/page.tsx` (21): **esta página la ven los clientes**, revísala con cuidado
11. `components/interface/SubscriptionRow.tsx` (18): aquí hay muchos estados de pago, la mayoría se quedan en verde
12. `app/login/page.tsx` (18)
13. El resto: `monthly-finance/page.tsx`, `client-search-combobox.tsx`, `admin-period-toolbar.tsx`, `copy-to-clipboard-button.tsx`, `account-subscriptions-panel.tsx`, `administration/layout.tsx`, `AddClientButton.tsx`, `FinishMonthButton.tsx`, `copy-account-credentials-button.tsx`, `edit-account-button.tsx`, `DeleteSubscriptionButton.tsx`, `table-search-input.tsx`, `table-scroll-area.tsx`

Haz **un commit cada 3–4 archivos** para poder revisar con facilidad.

**Listo cuando:** `grep -rnoE "emerald-[0-9]+" app components | wc -l` baja a solo los usos de estado y cada uno que queda se justifica como “pagado / al día / éxito”.

---

## Fase 7: Limpieza y verificación final

1. Borra `public/DAIEGO.png` (confirma antes con `grep -rn "DAIEGO.png" .` excluyendo `node_modules` y `.next`).
2. Opcional: en `package.json`, `"name": "streaming-murillo"` → `"name": "playin-admin"`. No afecta nada más.
3. `npm run lint` y `npm run build` sin errores.
4. Revisión manual con `npm run dev`, en **modo claro y oscuro**:
   - [ ] `/login` (también el estado “Cargando…”)
   - [ ] `/administration` (dashboard, tablas, pagos pendientes)
   - [ ] Sidebar: item activo con el indicador rosa
   - [ ] `/administration/subscriptions/[id]`
   - [ ] `/administration/cards`, `clients`, `accounts`, `companies`, `emails`, `monthly-finance`
   - [ ] `/administration/bank-accounts/share` (página pública)
   - [ ] Footer en cobalto, con `DAIEGO LLC © 2026`
   - [ ] Favicon y título de la pestaña: “Dashboard · Playin”
   - [ ] Móvil a 375 px: header con el logo y sin scroll horizontal
5. Contraste: texto blanco sobre `#2433F0` está bien (AA). **No** pongas texto blanco sobre `#FF5DA2`; usa `#0D0F1F`.

---

## Fuera de alcance (no lo hagas en este PR)

- Cambiar nombres de tablas o columnas en Supabase.
- Cambiar textos funcionales de la UI.
- **Observación aparte:** hay clases `tablet:` y `desktop:` en 2 archivos, pero esos breakpoints no están definidos en `@theme` (solo `sm`–`2xl`), así que hoy no hacen nada. Repórtalo en el PR, pero no lo arregles aquí.

## Entregable

Un PR `feat/rebrand-playin` → `develop` con:
- Un commit por fase.
- Capturas de login, dashboard y sidebar en claro y oscuro.
- Una lista de los `emerald-*` que se quedaron en verde y por qué, más las dudas.
