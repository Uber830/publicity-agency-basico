/**
 * Configuración de entorno.
 *
 * Solo hay dos variables públicas: la URL y la clave publicable de Supabase.
 * Ambas viajan al navegador (el sitio público y el panel las necesitan) y se
 * incrustan al compilar, así que el CI tiene que tenerlas.
 *
 * La secret key nunca sale del servidor: se lee en runtime del binding
 * SUPABASE_SECRET_KEY de Cloudflare y, si no está, del entorno de compilación.
 * Por eso en el despliegue solo el Worker necesita ese secret: no pasa por
 * el flujo de integración continua.
 */
import { getSecret } from "astro:env/server";

const url = import.meta.env.PUBLIC_SUPABASE_URL ?? import.meta.env.SUPABASE_URL ?? "";
const publishableKey =
  import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY ??
  import.meta.env.SUPABASE_PUBLISHABLE_KEY ??
  "";
const secretKey = getSecret("SUPABASE_SECRET_KEY") ?? import.meta.env.SUPABASE_SECRET_KEY ?? "";

export const env = {
  url,
  publishableKey,
  secretKey,
};

export const hasSupabase = Boolean(url && publishableKey);
