import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

/** Timeout de cada llamada a Supabase: si el proyecto está caído, no colgamos. */
const TIMEOUT = 3000;

/** Momento (ms) hasta el que Supabase se considera caído. */
let caidoHasta = 0;

function supabaseCaido(): boolean {
  return Date.now() < caidoHasta;
}

/** Corta el circuito unos minutos: evita pagar el timeout en cada petición. */
export function marcarSupabaseCaido(): void {
  caidoHasta = Date.now() + 5 * 60 * 1000;
}

export function marcarSupabaseArriba(): void {
  caidoHasta = 0;
}

/** Resultado del último chequeo de DNS, cacheado un minuto. */
let verificadoHasta = 0;
let verificadoOk = false;

/**
 * Un proyecto de Supabase pausado o sin red no responde. Comprobarlo es
 * mucho más rápido que esperar el timeout de cada consulta, y evita que
 * la primera visita espere varios segundos. El sondeo es un HEAD al API:
 * funciona igual en Node y en Cloudflare Workers.
 */
export async function supabaseAlcanzable(): Promise<boolean> {
  if (!env.url) return false;
  if (supabaseCaido()) return false;
  if (Date.now() < verificadoHasta) return verificadoOk;

  try {
    await fetch(env.url + "/rest/v1/", {
      method: "HEAD",
      signal: AbortSignal.timeout(2000),
    });
    verificadoOk = true;
  } catch {
    verificadoOk = false;
    marcarSupabaseCaido();
  }
  verificadoHasta = Date.now() + 60_000;
  return verificadoOk;
}

const fetchConTimeout: typeof fetch = (entrada, init = {}) => {
  const senal = init.signal ?? AbortSignal.timeout(TIMEOUT);
  return fetch(entrada, { ...init, signal: senal });
};

/**
 * Cliente de servidor. Usa la secret key y salta las políticas RLS,
 * por eso solo debe usarse dentro de endpoints de API.
 */
export function serverClient(): SupabaseClient {
  if (!env.url || !env.secretKey) {
    throw new Error("Faltan PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en el entorno.");
  }
  return createClient(env.url, env.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchConTimeout },
  });
}
