# Ajuste visual de playin: segunda pasada

> Rama: `feat/rebrand-playin` (continúa sobre ella). Un commit por sección (A–I).
> **No cambies** lógica, consultas a Supabase, rutas, valores `kind` de estados, ni textos funcionales (salvo mayúsculas/minúsculas donde se indique).
> Después de cada sección: `npm run lint` y `npm run build`.

## Por qué hay una segunda pasada

La primera pasada cambió verde por azul, pero la app sigue viéndose como antes con otro color. Estos son los problemas concretos:

1. **El sidebar real nunca se cambió.** `components/interface/AdminSidebar.tsx` **no se usa en ninguna parte**: el sidebar que se ve está en `app/administration/layout.tsx` (`NavContent` + `<aside>`), y sigue blanco.
2. **El punto rosa de la “i” flota muy arriba.** El wordmark hereda `line-height: 1.5` y el punto usa `top`.
3. **El footer es una franja cobalto pesada** que compite con el contenido.
4. **La tarjeta “Periodo” tiene un degradado que termina en verde azulado** (`to-teal-700` / `to-teal-950`), que sobró del verde anterior.
5. **El azul está en todos lados**: links de nombres, dos columnas de links por fila, el badge “Sin comprobante” (sky) y los números. Nada destaca.
6. **Etiquetas en MAYÚSCULAS con tracking**, mezcladas con etiquetas en minúsculas en otras páginas.
7. **Tarjetas con borde y sombra a la vez**, sobre un fondo blanco plano.
8. **En modo oscuro el ítem activo y los íconos quedan apagados** (`dark:bg-card dark:text-muted-foreground`).
9. **El indicador de Next.js (“N”) tapa “Cerrar sesión”**, y queda un anillo de foco pegado después de hacer clic (se usa `focus:` en vez de `focus-visible:`).

Dirección: **sidebar tinta (#0D0F1F) como ancla de marca, contenido claro sobre un fondo apenas tintado, un solo azul por zona, títulos en Unbounded y estados de pago con un sistema propio.**

---

## A. Logo: punto de la “i” y nuevo tono `onDark`

Archivo: `components/brand/playin-logo.tsx`

1. En el `<span>` del wordmark agrega `lineHeight: 1` (o `leading-none`).
2. En `<span className="relative inline-block">` agrega `leading-none`.
3. En el punto, cambia `top: "0.03em"` por `bottom: "0.80em"` y el tamaño a `0.21em` × `0.21em`. Valores medidos con Unbounded 800: el punto queda a la altura del punto real de la “i”.
4. Agrega `tone: "onDark"`: usa el ícono **con volumen** (`/brand/playin-icon.svg`) y el texto `text-white`, con el punto rosa. (`onBrand` sigue igual, para fondo cobalto.)

**Listo cuando:** en el login y en el sidebar el punto queda justo encima del palito de la “ı”, con un espacio visible pero chico.

---

## B. Tokens de fondo y tarjetas

Archivo: `app/globals.css`

1. Agrega `--canvas: #F6F7FC;` en `:root` y `--canvas: #0B0C18;` en `:root.dark`. En `@theme inline`, agrega `--color-canvas: var(--canvas);`.
2. Agrega `--sidebar: #0D0F1F;` en los dos temas (en oscuro también: `#0D0F1F`, con el `--background` del contenido en `hsl(234 37% 7%)`) y `--color-sidebar: var(--sidebar);`.

Archivo: `components/ui/card.tsx`

3. Clase base de `Card`: cambia `rounded-xl border py-6 shadow-sm` por `rounded-2xl border border-border py-6 shadow-none`.
4. En `app/administration/**` quita `shadow-sm`, `shadow-md` y `shadow-lg` de tarjetas y contenedores (hay unos 21). **No** los quites de `Dialog`, `Popover`, `Select` ni de menús flotantes.

---

## C. Shell: sidebar tinta (el cambio más visible)

Archivo: `app/administration/layout.tsx`

1. **Fondo general:** `<div className="fixed inset-0 flex overflow-hidden bg-white dark:bg-zinc-950">` → `bg-canvas`.
2. **`<aside>`:** cambia `border-r border-zinc-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900` por `bg-sidebar text-white border-r border-white/5`. Aplica igual en escritorio y en el drawer móvil.
3. **Cabecera del logo** (`NavContent`): `border-b border-white/10`. Logo: `<PlayinLogo tone="onDark" size={30} />`. Actualiza `BrandLogoLink` para aceptar `tone`.
4. **Ítems del nav:** agrega un ícono de `lucide-react` (`h-[18px] w-[18px]`) a cada ítem. Usa los **mismos íconos** que el dashboard (`STAT_CONFIG` en `app/administration/page.tsx`); para Dashboard usa `LayoutDashboard` y para Finanzas, `ChartNoAxesCombined` (o `TrendingUp`). Clases:
   - Base: `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pop-500/60`
   - Inactivo: `text-white/65 hover:bg-white/5 hover:text-white`
   - Activo: `bg-white/10 text-white before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-pop-500`
   - **Quita todos los `focus:ring-*`** del nav; solo `focus-visible:`.
5. **Zona inferior:** `border-t border-white/10`.
   - **Usuario:** `text-xs text-white/50 truncate px-3`.
   - **Toggle de tema:** quita el emoji y la tarjeta con borde. Botón fantasma: `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white`, con el ícono `Moon` / `Sun` de lucide.
   - **Cerrar sesión:** el mismo estilo fantasma, con el ícono `LogOut`.
6. **Encabezado móvil:** `bg-canvas/90 border-b border-border`. Cambia el `☰` por el ícono `Menu` y el `✕` por `X` (lucide). El drawer usa el mismo `bg-sidebar`.
7. **Borra `components/interface/AdminSidebar.tsx`** (no se usa). Antes confirma con `grep -rn "AdminSidebar" app components`. Borra también `LogoutButton.tsx` si solo lo importaba ese archivo.

Archivo: `next.config.mjs`

8. Agrega `devIndicators: { position: "bottom-right" }` para que la “N” no tape el sidebar.

---

## D. Tarjeta “Periodo”

Archivo: `components/admin/admin-period-toolbar.tsx` (~línea 73–90)

- Botón: quita el degradado completo (`bg-linear-to-br from-… via-… to-teal-…` y sus `dark:`) y el `shadow-[…rgba(6,78,59…)]`. Usa `rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/10 text-white px-3 py-2.5`. Va sobre el sidebar tinta, así que no necesita un color propio.
- Etiqueta: `Periodo` en minúsculas normales, sin `uppercase`: `text-xs font-medium text-white/55`.
- Mes: `text-sm font-semibold text-white`. Ícono: `text-pop-500`.

---

## E. Footer discreto

Archivo: `components/footer.tsx`

Reemplaza la franja cobalto por una línea discreta:

```tsx
<footer role="contentinfo" aria-label="Pie de página"
  className="flex w-full items-center justify-between gap-4 border-t border-border px-4 py-5 text-xs text-muted-foreground md:px-8">
  <PlayinLogo variant="icon" size={18} />
  <span>DAIEGO LLC © 2026</span>
</footer>
```

Borra la constante `BRAND_COBALT` y las clases `tablet:` / `desktop:` (esos breakpoints no existen).

---

## F. Tipografía y etiquetas

1. **H1 de cada página** (`Dashboard`, `Finanzas del mes`, `Cuenta 1 Disney+`, etc.): `font-display text-[26px] md:text-[30px] font-bold tracking-tight text-foreground`.
2. **Números de las métricas** (tarjetas del dashboard, finanzas y cupos): `font-display text-3xl font-bold tabular-nums tracking-tight`.
3. **Títulos de sección** (`Métricas`, `Resumen`, `Cobros pendientes…`): Inter, `text-lg font-semibold`. **No** uses Unbounded aquí.
4. **Sin MAYÚSCULAS con tracking:** quita `uppercase` + `tracking-wide` / `tracking-[…]` de las etiquetas de tarjetas, encabezados de tabla, etiquetas de campos (“CORREO”, “FECHA DE PAGO”…) y badges (hay unos 34). Estilo de etiqueta: `text-[13px] font-medium text-muted-foreground`. Encabezado de tabla: `text-xs font-medium text-muted-foreground`, en oraciones (“Pago mensual”, “Fecha de pago”).
5. **Ícono del encabezado de página** (el cuadradito lila junto al H1): `bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300`. Cambia **todas** las ocurrencias de `dark:bg-card dark:text-muted-foreground` (hay 5 en `layout.tsx`, `page.tsx` ×2, `subscriptions/[id]/page.tsx` y `monthly-finance/page.tsx`).
6. **Ícono pequeño de cada métrica:** `h-8 w-8 rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300 grid place-items-center`.

---

## G. Sistema de estados (un solo componente)

Crea `components/ui/status-badge.tsx`:

```tsx
type Tone = "success" | "neutral" | "warning" | "danger" | "muted"
// Clase base: inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset
// Antes del texto: un punto <span className="h-1.5 w-1.5 rounded-full bg-current" />
```

| Tone | Light | Dark | Uso |
|---|---|---|---|
| `success` | `bg-emerald-50 text-emerald-700 ring-emerald-600/20` | `bg-emerald-500/10 text-emerald-300 ring-emerald-400/20` | Confirmado, pagado, al día |
| `neutral` | `bg-zinc-100 text-zinc-700 ring-zinc-500/20` | `bg-white/5 text-zinc-300 ring-white/10` | **Sin comprobante** (hoy es `sky`, se confunde con los links) |
| `warning` | `bg-amber-50 text-amber-800 ring-amber-600/20` | `bg-amber-500/10 text-amber-300 ring-amber-400/20` | Pendiente |
| `danger` | `bg-red-50 text-red-700 ring-red-600/20` | `bg-red-500/10 text-red-300 ring-red-400/20` | Vencido |
| `muted` | `bg-zinc-50 text-zinc-500 ring-zinc-400/20` | `bg-white/5 text-zinc-400 ring-white/10` | No aplica |

Aplícalo en:
- `components/interface/SubscriptionRow.tsx` (~línea 720, `statusClass`) → `StatusBadge`. Cambia **solo el `label` mostrado** a mayúscula inicial: `"CONFIRMADO"` → `"Confirmado"`, `"PENDIENTE"` → `"Pendiente"`. Los valores `kind` no se tocan.
- `components/admin/account-subscriptions-panel.tsx`: el número de “Sin comprobante” (`text-sky-700 dark:text-sky-300`) → `text-foreground`. Confirmados → `text-emerald-700 dark:text-emerald-400`. Pendientes → `text-amber-700 dark:text-amber-400`.
- `app/administration/monthly-finance/page.tsx`:
  - **Montos negativos** (`-57,39 US$`, `-3,99 US$`…): `text-red-600 dark:text-red-400`, no naranja/marrón.
  - Tarjeta “Resultado del mes”: quita el borde amarillo; usa el borde normal. El color va **solo** en el número y en el ícono de tendencia.
  - “Clientes pendientes”: el número en `text-amber-700 dark:text-amber-400`.
- Badge de mes “MES: DICIEMBRE DE 2026” del dashboard → `StatusBadge tone="neutral"` con el texto “Diciembre 2026”.
- Badge de plataforma (“Disney+”, “Netflix”) → `tone="neutral"`, sin azul.

---

## H. Un solo azul por fila en las tablas

Archivo: `app/administration/page.tsx` (tabla de Cobros pendientes). Aplica el mismo patrón en otras tablas con acciones parecidas.

1. **Columna “Enviar notificación”:** quita el link azul. Pon un botón chico con contorno: `inline-flex items-center gap-1.5 h-8 rounded-full border border-border px-3 text-xs font-medium text-foreground hover:bg-muted`, con el ícono de WhatsApp (`FaWhatsapp` de `react-icons/fa`, en `text-emerald-600`) y el texto “Notificar”. Cambia el encabezado a “Notificar”.
2. **Columna “Acción” → “Ver suscripción”:** se queda como el **único** link azul de la fila: `inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300`, con un `ChevronRight` de `h-4 w-4`.
3. **Nombres de clientes como link** (página de suscripción, “Juan Aragon”, etc.): `font-semibold text-foreground hover:text-brand-600 hover:underline underline-offset-4`. Ya no son azules por defecto.
4. **Filas:** `hover:bg-muted/50`. Encabezado de tabla: `bg-muted/40`, sin `sticky` con fondo blanco duro.
5. **Botones “Actualizar” y “Editar cuenta”:** `rounded-full h-9 px-4 border-border text-sm font-medium`. Quita el borde negro grueso.

---

## I. Login con presencia de marca

Archivo: `app/login/page.tsx` (y `LoginFallback` con el mismo layout)

1. **Fondo:** cambia el gris por `bg-canvas`.
2. **Escritorio (`lg:` en adelante):** grid de 2 columnas a pantalla completa.
   - **Izquierda, panel de marca:** `bg-brand-600 text-white relative overflow-hidden p-12 flex flex-col justify-between`.
     - Arriba: `<PlayinLogo tone="onBrand" size={36} />`.
     - Centro: el ícono `/brand/playin-icon.svg` grande (`w-56 h-56`) con `drop-shadow-[0_30px_40px_rgba(5,8,60,.45)]`. Detrás, dos manchas de luz: un `div` absoluto con `bg-[radial-gradient(circle_at_60%_65%,rgba(255,93,162,.45),transparent_60%),radial-gradient(circle_at_35%_30%,rgba(140,155,255,.55),transparent_62%)]`.
     - Abajo: `font-display text-3xl font-bold leading-tight` con “Todas tus plataformas.<br/>Un solo pago.”
   - **Derecha:** el formulario centrado, `max-w-sm`, **sin tarjeta** (sin borde ni sombra). Título `font-display text-2xl font-bold` “Iniciar sesión” y subtítulo `text-muted-foreground` “Entra al panel de administración”.
3. **Móvil:** solo el formulario, con `<PlayinLogo size={36} />` arriba y centrado.
4. **Inputs:** `h-12 rounded-xl`. Botón: `h-12 rounded-full bg-brand-600 hover:bg-brand-700 font-semibold`.
5. **Footer:** el mismo footer discreto de la sección E, sin franja de color.

---

## Verificación final (con capturas)

Corre `npm run dev` y revisa **en claro y en oscuro**:

- [ ] Sidebar tinta, con íconos, el ítem activo con barra rosa a la izquierda, y sin anillo de foco al hacer clic.
- [ ] El punto de la “i” queda pegado a la letra (login, sidebar y móvil).
- [ ] La tarjeta “Periodo” no tiene verde.
- [ ] `grep -rn "teal-\|sky-" app components` → 0 resultados.
- [ ] `grep -rn "dark:bg-card dark:text-muted-foreground" app components` → 0 resultados.
- [ ] `grep -rn "uppercase" app components` → solo casos justificados (idealmente 0).
- [ ] Cobros pendientes: un solo link azul por fila.
- [ ] Finanzas: los negativos en rojo y ninguna tarjeta con borde amarillo.
- [ ] Footer discreto y la “N” de Next abajo a la derecha.
- [ ] Login: panel cobalto + formulario en escritorio; solo el formulario en móvil (375 px).
- [ ] `npm run lint` y `npm run build` sin errores.

Entrega capturas de: login, dashboard, finanzas y detalle de suscripción, en claro y oscuro.
