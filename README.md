# Finanzas del hogar

PWA para sustituir la hoja de cálculo mensual: gastos por banco, categorías con colores, historial, gráficos, presupuestos y seguimiento de ahorro e inversión. Funciona en PC, tablet y móvil, se puede instalar como app y los datos se comparten entre dos personas (hogar). Todo gratis.

**Stack:** React + Vite + TypeScript + Tailwind + Recharts · Supabase (Postgres + Auth) · Vercel (o Cloudflare Pages).

## Funciones

- **Mes**: tarjetas de colores por banco, totales automáticos, check de “pagado” (opcional, se activa en Ajustes; desactivado por defecto), añadir/editar/eliminar rápido, tarjetas de presupuesto fijo y sección **Ahorro e inversión** (cuánto ahorras, cuánto inviertes y en qué inversión).
- **Historial**: todos los meses con su total, botón **Copiar mes anterior** (los gastos se copian como “no pagados”) y exportación a **CSV**.
- **Gráficos**: donut por categoría, evolución mensual, presupuesto vs real, ahorro vs inversión por mes y reparto por inversión.
- **Ajustes**: idioma (Español/English), bancos, categorías (con color y tipo *reembolso*), presupuestos, inversiones y código de invitación.
- La app **no trae nada predefinido**: empiezas vacío y creas tus bancos, categorías, presupuestos e inversiones.
- Modo oscuro, instalable (PWA) y responsive.

Cómo se calcula: *Total del mes = gastos − reembolsos*. **Lo que queda = ingresos − (gastos − reembolsos) − ahorro − inversión** (en rojo si es negativo). Los **ingresos** se apuntan por mes (uno o varios, p. ej. nómina y extras) y también se copian con “Copiar mes”. Las categorías de tipo **reembolso** son dinero que te devuelven. El ahorro y la inversión se apuntan aparte y no cuentan en el total del mes. El gasto real de cada presupuesto es la suma de los gastos del mes en su categoría.

## Probar en local (modo demo)

Requiere Node 20+.

```bash
npm install
npm run dev
```

Sin variables de entorno la app arranca en **modo demo** (datos en el navegador).

Otros scripts: `npm run build`, `npm run typecheck`, `npm run lint`.

## Puesta en marcha gratuita paso a paso

### 1. Crear el proyecto en Supabase

1. Entra en <https://supabase.com>, crea cuenta (plan gratuito) y pulsa **New project**. Elige región EU y una contraseña de base de datos (guárdala).
2. Ve a **SQL Editor → New query**, pega el contenido de [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) y pulsa **Run**; después haz lo mismo con [`supabase/migrations/002_income.sql`](supabase/migrations/002_income.sql) (ingresos). Crean las tablas, las políticas de seguridad (RLS) y las funciones.
3. Ve a **Project Settings → API** y copia la **Project URL** y la clave **anon public**.
4. (Opcional) En **Authentication → Providers → Email** desactiva “Confirm email” si no quieres confirmar por correo al registrarte.
5. En **Authentication → URL Configuration** pon como *Site URL* la URL final de Vercel cuando la tengas (paso 3).

### 2. Configurar en local

```bash
cp .env.example .env     # en Windows: copy .env.example .env
```

Rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` y ejecuta `npm run dev`. Crea tu cuenta, pulsa **Crear hogar** y listo.

> La clave `anon` es pública por diseño; la seguridad la dan las políticas RLS. **No subas nunca la clave `service_role`**. El archivo `.env` está en `.gitignore`.

### 3. Desplegar en Vercel (gratis, 24 h)

1. Sube este repositorio a GitHub.
2. En <https://vercel.com> → **Add New… → Project** e importa el repositorio. Vercel detecta Vite (build `npm run build`, salida `dist`).
3. En **Environment Variables** añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Pulsa **Deploy**. Cada `git push` a `main` redespliega.

*Alternativa Cloudflare Pages:* Workers & Pages → Create → Pages → conectar Git; build command `npm run build`, directorio `dist`, y las mismas variables (Cloudflare sirve `index.html` como fallback de la SPA). También con CLI: `npx wrangler pages deploy dist --project-name simple-finances --branch main` tras `npm run build` con las variables `VITE_*` definidas.

### 4. Compartir con tu pareja

1. Tú: **Ajustes → Hogar compartido** y copia el código de invitación.
2. Tu pareja: abre la web, **Crea su cuenta** y en la pantalla “Configura tu hogar” introduce el código en **Unirme**.

Ambos veréis y editaréis los mismos datos. Otros hogares no pueden ver nada gracias a RLS.

### 5. Instalar como app

- Móvil/tablet: abre la web en Chrome/Safari → *Añadir a pantalla de inicio*.
- PC: icono de instalar en la barra de direcciones de Chrome/Edge.

## Modelo de datos y seguridad

`households` (hogar + `invite_code`) ← `household_members` (usuario ↔ hogar). Todas las tablas (`banks`, `categories`, `budgets`, `months`, `expenses`, `investments`, `savings_entries`) llevan `household_id` y sus políticas RLS usan `is_member(household_id)`. Los miembros solo se crean con las funciones `create_household` y `join_household`, por lo que nadie puede añadirse a un hogar ajeno sin el código.

## Estructura

```
src/lib        tipos, formato, repositorios (Supabase y demo local)
src/pages      Mes, Historial, Gráficos, Ajustes, acceso
src/components Shell, diálogo de gasto, selector de mes
supabase/      migración SQL con RLS (sin datos precargados)
```

Para regenerar los iconos PWA: `npm run icons`.

## Resumen y estadisticas

La pestana **Resumen** muestra totales y medias por mes de ingresos, gasto (bruto y neto de reembolsos), reembolsos, ahorro, inversion y lo que queda, con filtro Todo / Ano / Mes / Rango. Incluye desglose por categoria, banco e inversion (con porcentajes), evolucion y acumulados. Todo se calcula en el navegador con los datos ya cargados.
