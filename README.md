# Básico — Agencia Gráfica

Sitio público y panel de administración para **Básico**, agencia de impresión
y comunicación visual en Colombia. El diseño (paleta, tipografías, texturas y
contenido) viene del diseño entregado y se aplica tal cual.

Stack: **Astro** en modo SSR, **Tailwind CSS v4** (solo utilidades),
**TypeScript**, **Supabase** (base de datos, Storage y Auth) y **Zod** para
validar todo lo que entra por la API.

## Puesta en marcha

```bash
npm install
cp .env.example .env      # completa las claves de tu proyecto de Supabase
npm run dev               # http://localhost:4321
```

Variables de entorno:

| Variable | Para qué sirve |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | URL del proyecto (llega al navegador) |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (llega al navegador) |
| `SUPABASE_SECRET_KEY` | Secret key: solo la usa el servidor |
| `PUBLIC_SITE_URL` | URL pública del sitio |
| `PUBLIC_WHATSAPP_NUMBER` | Número con prefijo, para enlaces de WhatsApp |

## Rutas

| Ruta | Contenido |
| --- | --- |
| `/` | Portada: propuesta de valor, servicios, catálogo destacado y proceso |
| `/servicios` | Las seis líneas de negocio con sus fichas técnicas |
| `/catalogo` | Catálogo filtrable con buscador, orden y cotización al carrito |
| `/nosotros` | Quiénes somos, proceso, equipo y equipos |
| `/contacto` | Cotizador en cuatro pasos y datos de contacto |
| `/admin` | Panel de administración (Supabase Auth) |
| `/404` | Página de error |

### API

| Endpoint | Método | Qué hace |
| --- | --- | --- |
| `/api/cotizacion` | POST | Recibe el cotizador, valida con zod y guarda la cotización |
| `/api/admin/products` | GET, POST, PATCH, DELETE | CRUD del catálogo |
| `/api/admin/services` | GET, POST, PATCH, DELETE | CRUD de servicios |
| `/api/admin/quotes` | GET, PATCH | Lista cotizaciones y cambia su estado |
| `/api/admin/settings` | GET, PATCH | Datos de la empresa (`site_settings`) |
| `/api/admin/upload` | GET, POST | Lista y sube imágenes al bucket `productos` |

Todos los endpoints `/api/admin/*` exigen un token de Supabase Auth y que el
usuario esté en la tabla `public.admins`.

## Base de datos

Las migraciones viven en `supabase/migrations/`:

1. `0001_schema.sql` — tablas, RLS, función `is_admin()` y bucket `productos`.
2. `0002_seed.sql` — contenido inicial (marca, servicios y catálogo).

`src/data/seed.json` es la fuente de verdad del contenido: lo consume la
aplicación y también `scripts/generate-seed-sql.mjs`, así el catálogo nunca
se desincroniza entre el código y la base de datos.

```bash
npm run seed   # regenera supabase/migrations/0002_seed.sql
```

Para aplicarlas:

```bash
supabase db push                       # con la CLI de Supabase
# o pega el contenido en el SQL Editor del panel de Supabase
```

Después de aplicar el esquema, crea un usuario en **Authentication → Users** y
agrégalo como administrador:

```sql
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'admin@basico.co'
on conflict (user_id) do nothing;
```

## Diseño

- `src/styles/basico.css` — el CSS del diseño, verbatim (paleta tinta/ámbar,
  texturas de puntos CMYK y grano, rejillas, componentes).
- `src/styles/fonts.css` — tipografías autoalojadas con `@fontsource`:
  Anton (logotipo), Bricolage Grotesque (titulares), Inter (texto) e IBM Plex
  Mono (etiquetas y datos).
- `src/styles/tailwind.css` — Tailwind v4 en capa `utilities`, para no
  pelear con los resets del diseño.
- `src/styles/theme.css` — tema oscuro, conmutador, ajustes de espaciado y
  galería de imágenes del producto.

## Novedades del sitio

- **Tema claro/oscuro**: conmutador en la cabecera (y en el menú móvil). La
  preferencia se guarda en `localStorage` y, si el visitante no elige nada,
  sigue la del sistema. El script de arranque va en el `<head>` para que no
  haya parpadeo al cargar.
- **Varias imágenes por producto**: la columna `products.images` guarda un
  arreglo de URLs; la primera es la principal y las demás aparecen como
  miniaturas en la ficha del catálogo.
- **Datos de contacto y cobertura**: teléfono `+57 322 747 1109`, taller en
  Mosquera (Cundinamarca) y cobertura en Bogotá y toda la Sabana. Todo
  editable desde el panel (tabla `site_settings`, clave `brand`).

## Comportamiento

- Los revelados al hacer scroll usan un barrido determinista, no un
  `IntersectionObserver`: un scroll rápido nunca deja una sección en opacidad 0.
- El carrito vive en `localStorage` (`basico_cotizacion`) y se envía al
  cotizador, que a su vez lo registra con `POST /api/cotizacion`.
- Si Supabase no responde, el sitio sigue funcionando con `src/data/seed.json`
  y las cotizaciones se guardan en `var/cotizaciones.json`. El panel indica en
  qué fuente están los datos.
- `src/lib/supabase.ts` corta el circuito cuando el proyecto no resuelve por
  DNS (un proyecto pausado no resuelve), así la primera visita no espera.

## Comandos

```bash
npm run dev      # servidor de desarrollo
npm run check    # astro check (tipos)
npm run build    # build SSR en dist/
npm run preview  # sirve el build
npm run seed     # regenera la migración de contenido
npm run og       # genera public/img/og.png (necesita CHROME_BIN)
npm run shots    # capturas de todas las vistas en shots/
```

### Validación con Playwright

Los scripts de QA usan `playwright-core` y el Chromium ya instalado; si falta
alguna biblioteca del sistema, ejecuta el navegador con:

```bash
export LD_LIBRARY_PATH=/tmp/chromedeps/extracted/usr/lib/x86_64-linux-gnu
```

| Script | Qué valida |
| --- | --- |
| `node scripts/shoot.mjs` | Todas las vistas (escritorio y móvil): errores de consola, elementos `.reveal` sin mostrar y desbordamiento horizontal |
| `node scripts/review.mjs` | Capturas a tamaño ventana para revisión visual rápida |
| `node scripts/qa-wizard.mjs` | Carrito del catálogo, chips de adicionales y envío completo del cotizador |
| `node scripts/qa-admin.mjs` | Vistas internas del panel con la API interceptada (para revisar el panel sin depender de Supabase) |
| `node scripts/qa-tema.mjs` | Conmutador de tema (persistencia y navegación) y galería de imágenes del producto |
