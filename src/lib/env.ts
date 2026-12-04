/**
 * Configuración de entorno.
 *
 * Las variables PUBLIC_ viajan también al navegador (la URL y la clave
 * publicable de Supabase son públicas por diseño); la secret key nunca sale
 * del servidor.
 */
const url = import.meta.env.PUBLIC_SUPABASE_URL ?? import.meta.env.SUPABASE_URL ?? "";
const publishableKey =
  import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.SUPABASE_PUBLISHABLE_KEY ??
  "";
const secretKey = import.meta.env.SUPABASE_SECRET_KEY ?? "";
const siteUrl = import.meta.env.PUBLIC_SITE_URL ?? "http://localhost:4321";
const whatsapp = import.meta.env.PUBLIC_WHATSAPP_NUMBER ?? "573001234567";

export const env = {
  url,
  publishableKey,
  secretKey,
  siteUrl,
  whatsapp,
  /** Datos que el navegador puede conocer. */
  public: { url, publishableKey, siteUrl, whatsapp },
};

export const hasSupabase = Boolean(url && publishableKey);
export const hasSupabaseSecret = Boolean(url && secretKey);
