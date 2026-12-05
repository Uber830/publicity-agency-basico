# Básico — Agencia Gráfica

Sitio público y panel de administración de **Básico**, agencia de impresión
y comunicación visual en Colombia. **Astro** en SSR sobre **Cloudflare
Workers**, **Tailwind CSS v4** (solo utilidades), **TypeScript**, **Supabase**
(base de datos, Storage y Auth) y **Zod**. La cadena de herramientas es
**Vite+**: formato, lint, tipos y pruebas en `vite.config.ts`.

## Puesta en marcha

```bash
npm install
cp .env.example .env      # completa las claves de Supabase
npm run dev               # http://localhost:4321 (workerd, el runtime de Cloudflare)
```

| Variable                          | Para qué sirve                        | Dónde vive                 |
| --------------------------------- | ------------------------------------- | -------------------------- |
| `PUBLIC_SUPABASE_URL`             | URL del proyecto (llega al navegador) | GitHub (CI) y `.env` local |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (llega al navegador) | GitHub (CI) y `.env` local |
| `SUPABASE_SECRET_KEY`             | Secret key: solo la usa el servidor   | Cloudflare (secret)        |

Las dos variables `PUBLIC_` se incrustan al compilar, por eso las necesita el
CI. La secret key nunca sale del servidor: se lee en runtime del binding de
Cloudflare. La clave publicable también admite el nombre antiguo
`PUBLIC_SUPABASE_ANON_KEY`.

En local, la secret key puede ir en `.env` (se incrusta al compilar) o en
`.dev.vars` (binding de runtime, como en producción):

```bash
echo "SUPABASE_SECRET_KEY=<tu secret key>" > .dev.vars
npm run preview:cloudflare
```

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

Las migraciones viven en `supabase/migrations/`: `0001_schema.sql` (tablas,
RLS, función `is_admin()` y bucket `productos`) y `0002_seed.sql` (marca,
servicios y catálogo). `src/data/seed.json` es la fuente de verdad del
contenido: la consumen la aplicación y `scripts/generate-seed-sql.mjs`, así el
catálogo nunca se desincroniza.

```bash
npm run seed                                    # regenera 0002_seed.sql
export SUPABASE_ACCESS_TOKEN="<tu token personal>"
supabase link --project-ref urtxdmaumlghwgstpwse
supabase db push --remote                       # la CLI v3 pide --remote
```

La migración `0001_schema.sql` incluye los permisos de `anon`, `authenticated`
y `service_role`: la CLI aplica las migraciones con un rol propio que, sin
ellos, deja las tablas sin lectura ni escritura y la API responde `permission
denied`.

Proyecto de Supabase: **web-basico** (`urtxdmaumlghwgstpwse`, región
`us-west-2`). El administrador se crea en **Authentication → Users** y se
registra en la tabla de administradores:

```sql
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'basicoagenciama@gmail.com'
on conflict (user_id) do nothing;
```

## Despliegue en Cloudflare

El proyecto es un Worker con los estáticos como assets (`wrangler.jsonc`).

```bash
npm run build                 # compila (dist/client + dist/server)
npm run preview:cloudflare    # levanta el Worker en local
npm run deploy                # publica el Worker
npx wrangler secret put SUPABASE_SECRET_KEY
```

Para desplegar desde la terminal hacen falta un **API token** de Cloudflare y el
**ID de la cuenta** (`npx wrangler login` o `CLOUDFLARE_API_TOKEN`). El
secret `SUPABASE_SECRET_KEY` es lo único que hay que definir en Cloudflare: las
dos variables públicas llegan en la compilación que hace el CI.

**¿Por qué un Worker y no Pages?** Pages se orienta a sitios estáticos. Este
proyecto es SSR: tiene endpoints `/api/*`, el panel y lectura de la base de
datos en cada petición, así que necesita un runtime que ejecute código. En
Pages habría que rehacerlo como sitio estático con funciones aparte.

## CI/CD

`.github/workflows/ci-cd.yml` define dos trabajos: `calidad` (push y pull
request: `vp check`, `vp test`, `astro check` y compilación) y `desplegar`
(push a `main`, tras pasar `calidad`: compila y publica el Worker).

En GitHub hay que configurar:

- **Variables** del repositorio (`Settings → Secrets and variables → Actions →
  Variables`): solo `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (o `PUBLIC_SUPABASE_ANON_KEY`).
- **Secretos**: `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.
- El entorno `produccion` (opcional, sirve para pedir aprobación antes de
  desplegar).

Si las variables se definen en el entorno `produccion` en lugar del
repositorio, solo el trabajo de despliegue las ve: el de calidad compila igual,
porque no prerenderiza ninguna página.

## Comandos

```bash
npm run dev        # servidor de desarrollo
npm run build      # build SSR en dist/
npm run verify     # vp check (formato + lint + tipos) + pruebas
npm test           # vitest (modo nodo)
npm run deploy     # despliega el Worker (wrangler deploy)
npm run seed       # regenera la migración de contenido
npm run shots      # capturas de todas las vistas en shots/
```

## Notas

- La suite corre en modo nodo, sin navegador ni servidor: `tests/unit`,
  `tests/views` y `tests/api`. Supabase está simulado, así que corre sin red.
- El hook de pre-commit ejecuta `vp staged` (formato, lint y tipos de lo que
  se versiona). Los mensajes siguen [Conventional
  Commits](https://www.conventionalcommits.org/es/v1.0.0/).
- `scripts/shoot.mjs` valida las vistas con Playwright (errores de consola,
  elementos `.reveal` sin mostrar y desbordamiento horizontal).
- Si Supabase no responde, el sitio sigue con el contenido de
  `src/data/seed.json`; las cotizaciones solo se guardan cuando la base de
  datos está disponible (en Cloudflare no hay sistema de archivos).
- «Cerrar sesión» del panel borra la sesión de Supabase del navegador y
  devuelve al usuario a la portada, que es lo que ve un cliente.
