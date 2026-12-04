# Básico — Agencia Gráfica

Sitio público y panel de administración para **Básico**, agencia de impresión
y comunicación visual en Colombia. El diseño (paleta, tipografías, texturas y
contenido) viene del diseño entregado y se aplica tal cual.

Stack: **Astro** en modo SSR sobre **Cloudflare Workers**, **Tailwind CSS v4**
(solo utilidades), **TypeScript**, **Supabase** (base de datos, Storage y
Auth) y **Zod** para validar todo lo que entra por la API.

El proyecto se despliega como un **Worker** de Cloudflare con los archivos
estáticos como assets (`wrangler.jsonc`). No hay servidor Node: el código
del servidor solo usa APIs disponibles en el runtime de Workers.

La cadena de herramientas es **Vite+**: un solo archivo `vite.config.ts` con
los bloques de `lint` (Oxlint), `fmt` (Oxfmt), `test` (Vitest 5), `check`
(formato + lint + tipos) y `staged` (lo que se revisa antes de cada commit).
Astro sigue siendo el framework de la aplicación: `npm run dev` y
`npm run build` son de Astro.

## Puesta en marcha

```bash
npm install
cp .env.example .env      # completa las claves de tu proyecto de Supabase
npm run dev               # http://localhost:4321 (workerd, el runtime de Cloudflare)
npm run preview           # sirve la compilación como lo hace Cloudflare
```

El desarrollo usa **workerd**, el mismo runtime que ejecuta el Worker en
producción: lo que ves en local es lo que se despliega.

La secret key se puede pasar por `.env` (se incrusta al compilar) o por
`.dev.vars` (binding de runtime, como en producción). El segundo camino es el
que reproduce el despliegue:

```bash
echo "SUPABASE_SECRET_KEY=<tu secret key>" > .dev.vars
npm run preview:cloudflare   # levanta el Worker con ese binding
```

`.dev.vars` está en `.gitignore`: nunca se versiona.

Variables de entorno:

| Variable                          | Para qué sirve                        | Dónde vive                 |
| --------------------------------- | ------------------------------------- | -------------------------- |
| `PUBLIC_SUPABASE_URL`             | URL del proyecto (llega al navegador) | GitHub (CI) y `.env` local |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (llega al navegador) | GitHub (CI) y `.env` local |
| `SUPABASE_SECRET_KEY`             | Secret key: solo la usa el servidor   | Cloudflare (secret)        |

Las dos variables `PUBLIC_` son públicas por diseño (viajan al navegador) y
se incrustan al compilar: por eso el flujo de integración continua las
necesita. La secret key nunca sale del servidor y se lee en runtime del
binding de Cloudflare, así que el CI no la necesita.

La clave publicable también se puede llamar `PUBLIC_SUPABASE_ANON_KEY` (el
nombre antiguo): el sitio acepta cualquiera de los dos.

## Rutas

| Ruta         | Contenido                                                            |
| ------------ | -------------------------------------------------------------------- |
| `/`          | Portada: propuesta de valor, servicios, catálogo destacado y proceso |
| `/servicios` | Las seis líneas de negocio con sus fichas técnicas                   |
| `/catalogo`  | Catálogo filtrable con buscador, orden y cotización al carrito       |
| `/nosotros`  | Quiénes somos, nuestra historia y el proceso                         |
| `/contacto`  | Cotizador en cuatro pasos y datos de contacto                        |
| `/admin`     | Panel de administración (Supabase Auth)                              |
| `/404`       | Página de error                                                      |

### API

| Endpoint              | Método                   | Qué hace                                                   |
| --------------------- | ------------------------ | ---------------------------------------------------------- |
| `/api/cotizacion`     | POST                     | Recibe el cotizador, valida con zod y guarda la cotización |
| `/api/admin/products` | GET, POST, PATCH, DELETE | CRUD del catálogo                                          |
| `/api/admin/services` | GET, POST, PATCH, DELETE | CRUD de servicios                                          |
| `/api/admin/quotes`   | GET, PATCH               | Lista cotizaciones y cambia su estado                      |
| `/api/admin/settings` | GET, PATCH               | Datos de la empresa (`site_settings`)                      |
| `/api/admin/upload`   | GET, POST                | Lista y sube imágenes al bucket `productos`                |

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
export SUPABASE_ACCESS_TOKEN="<tu token personal>"
supabase login                         # o exporta el token de arriba
supabase link --project-ref urtxdmaumlghwgstpwse
supabase db push --remote              # la CLI v3 pide --remote para proyectos alojados
# o pega el contenido en el SQL Editor del panel de Supabase
```

La migración `0001_schema.sql` incluye los permisos de `anon`, `authenticated` y
`service_role`: la CLI aplica las migraciones con un rol propio que, sin ellos,
deja las tablas sin lectura ni escritura y la API responde `permission denied`.

Proyecto de Supabase: **web-basico** (`urtxdmaumlghwgstpwse`, región
`us-west-2`).

Después de aplicar el esquema, el usuario de administración se crea en
**Authentication → Users** y se registra en la tabla de administradores:

```sql
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'basicoagenciama@gmail.com'
on conflict (user_id) do nothing;
```

Ya existe un administrador con ese correo. Para crear otro, usa la API de
administración de Supabase o el panel de Authentication.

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
- Si Supabase no responde, el sitio sigue funcionando con el contenido de
  `src/data/seed.json`; las cotizaciones, en cambio, solo se guardan cuando la
  base de datos está disponible (en Cloudflare no hay sistema de archivos).
- `src/lib/supabase.ts` corta el circuito cuando el proyecto no resuelve por
  DNS (un proyecto pausado no resuelve), así la primera visita no espera.
- «Cerrar sesión» del panel borra la sesión de Supabase del navegador y
  devuelve al usuario a la portada, que es lo que ve un cliente: el flujo
  queda cerrado y no se puede volver al panel con el botón «atrás».

## Despliegue en Cloudflare

El proyecto es un Worker de Cloudflare con los estáticos como assets. La
configuración está en `wrangler.jsonc` (`main` apunta al entrypoint del
adaptador y `assets` a la carpeta de archivos estáticos).

```bash
npm run build                 # compila (dist/client + dist/server)
npm run preview:cloudflare    # levanta el Worker en local
npm run deploy                # publica el Worker
```

Para desplegar desde la terminal hacen falta un **API token** de Cloudflare y el
**ID de la cuenta**:

```bash
npx wrangler login                    # o exporta CLOUDFLARE_API_TOKEN
npx wrangler deploy
```

La secret key de Supabase se lee en **runtime** (binding `SUPABASE_SECRET_KEY`)
y, si no está, del entorno de compilación:

```bash
npx wrangler secret put SUPABASE_SECRET_KEY
```

Ese secret es lo único que hay que definir en Cloudflare: las dos variables
públicas llegan en la compilación que hace el flujo de integración continua.

### ¿Por qué un Worker y no Pages?

Cloudflare Pages se-oriented a sitios estáticos. Este proyecto es SSR: tiene
endpoints `/api/*`, el panel de administración y lectura de la base de
datos en cada petición, así que necesita un runtime que ejecute código. El
adaptador de Astro genera un **Worker** con los archivos estáticos como
assets, que es exactamente lo que pide este sitio. En Pages habría que
reescribir el proyecto como un sitio estático con funciones aparte.

## CI/CD

`.github/workflows/ci-cd.yml` define dos trabajos:

| Trabajo     | Cuándo corre                         | Qué hace                                           |
| ----------- | ------------------------------------ | -------------------------------------------------- |
| `calidad`   | Cada push y pull request             | `vp check`, `vp test`, `astro check` y compilación |
| `desplegar` | Push a `main` (tras pasar `calidad`) | Compila y publica el Worker con `wrangler deploy`  |

En GitHub hay que configurar:

- **Variables** del repositorio (`Settings → Secrets and variables → Actions →
  Variables`): solo `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (o `PUBLIC_SUPABASE_ANON_KEY`, el mismo valor con el nombre antiguo).
- **Secretos**: `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.
- El entorno `produccion` (opcional, sirve para pedir aprobación antes de
  desplegar).

La secret key de Supabase **no** está en GitHub: es un secret del Worker
(`npx wrangler secret put SUPABASE_SECRET_KEY`) y el servidor la lee en
runtime. Si las variables se definen en el entorno `produccion` en lugar del
repositorio, solo el trabajo de despliegue las ve: el de calidad compila
igual, porque no prerenderiza ninguna página.

El repositorio aún no tiene remoto: los flujos solo se ejecutarán cuando se
conecte con GitHub (`git remote add origin ...`).

## Comandos

```bash
npm run dev        # servidor de desarrollo
npm run build      # build SSR en dist/
npm run preview    # sirve el build
npm run check      # astro check (tipos de los archivos .astro)
npm run lint       # oxlint
npm run fmt        # oxfmt (formatea el código)
npm test           # vitest (modo nodo)
npm run test:watch # vitest en modo interactivo
npm run verify     # vp check (formato + lint + tipos) + pruebas
npm run deploy      # despliega el Worker (wrangler deploy)
npm run preview:cloudflare  # levanta el Worker en local (wrangler dev)
npm run seed       # regenera la migración de contenido
npm run og         # genera public/img/og.png (necesita CHROME_BIN)
npm run shots      # capturas de todas las vistas en shots/
```

### Pruebas

La suite corre en modo nodo, sin navegador ni servidor:

| Suite         | Qué cubre                                                                 |
| ------------- | ------------------------------------------------------------------------- |
| `tests/unit`  | `slugify`, respuestas JSON, esquemas zod, marca y etiquetas de categoría  |
| `tests/views` | Renderizado de las seis páginas, el 404, el panel y los componentes       |
| `tests/api`   | Cotización pública (201, 400, 422 y 429) y endpoints del panel (401, 403) |

Los datos salen del contenido semilla (`src/data/seed.json`) y Supabase está
simulado, así que la suite funciona sin red y sin base de datos.

### Commits

El hook de pre-commit (`.vite-hooks/pre-commit`) ejecuta `vp staged`, que
revisa formato, lint y tipos de los archivos que se van a versionar. Los
mensajes siguen [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/).

### Validación con Playwright

Los scripts de QA usan `playwright-core` y el Chromium ya instalado; si falta
alguna biblioteca del sistema, ejecuta el navegador con:

```bash
export LD_LIBRARY_PATH=/tmp/chromedeps/extracted/usr/lib/x86_64-linux-gnu
```

| Script                   | Qué valida                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `node scripts/shoot.mjs` | Todas las vistas (escritorio y móvil): errores de consola, elementos `.reveal` sin mostrar y desbordamiento horizontal |
