import { hasSupabase } from "./env";
import {
  serverClient,
  supabaseAlcanzable,
  marcarSupabaseArriba,
  marcarSupabaseCaido,
} from "./supabase";
import {
  seedBrand,
  seedProducts,
  seedServices,
  type SeedBrand,
  type SeedProduct,
  type SeedService,
} from "../data/seed";

export type Product = SeedProduct & { id?: string };
export type Service = SeedService & { id?: string };
export type Brand = SeedBrand;

/** Memoria corta para no repetir consultas en la misma ráfaga de render. */
type CacheEntry = { at: number; value: unknown };
const cache = new Map<string, CacheEntry>();
const TTL = 60_000;

function readCache<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > TTL) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function writeCache(key: string, value: unknown) {
  cache.set(key, { at: Date.now(), value });
}

/**
 * Lee de Supabase y, si el proyecto no responde (pausado, sin red o sin
 * credenciales), devuelve el contenido semilla local para que el sitio
 * nunca se quede en blanco.
 */
async function fromSupabase<T>(
  key: string,
  query: (client: ReturnType<typeof serverClient>) => PromiseLike<{
    data: T | null;
    error: { message: string } | null;
  }>,
  fallback: T,
): Promise<T> {
  const cached = readCache<T>(key);
  if (cached !== undefined) return cached;

  if (!hasSupabase || !(await supabaseAlcanzable())) {
    return fallback;
  }

  try {
    const { data, error } = await query(serverClient());
    if (error) throw new Error(error.message);
    marcarSupabaseArriba();
    const value = (data ?? fallback) as T;
    writeCache(key, value);
    return value;
  } catch (error) {
    console.warn(
      "[datos] Supabase no disponible, se usa el respaldo local:",
      (error as Error).message,
    );
    marcarSupabaseCaido();
    return fallback;
  }
}

export async function getBrand(): Promise<Brand> {
  return fromSupabase<Brand>(
    "brand",
    async (client) => {
      const { data, error } = await client
        .from("site_settings")
        .select("*")
        .eq("key", "brand")
        .maybeSingle();
      return { data: (data?.value as Brand) ?? null, error };
    },
    seedBrand,
  );
}

export async function getServices(): Promise<Service[]> {
  return fromSupabase<Service[]>(
    "services",
    async (client) => {
      const { data, error } = await client
        .from("services")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });
      return { data: (data as Service[]) ?? null, error };
    },
    seedServices,
  );
}

export async function getProducts(onlyFeatured = false): Promise<Product[]> {
  return fromSupabase<Product[]>(
    onlyFeatured ? "products:featured" : "products",
    async (client) => {
      let query = client
        .from("products")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });
      if (onlyFeatured) query = query.eq("featured", true);
      const { data, error } = await query;
      return { data: (data as Product[]) ?? null, error };
    },
    onlyFeatured ? seedProducts.filter((p) => p.featured) : seedProducts,
  );
}

export async function getCategories(): Promise<{ slug: string; label: string }[]> {
  const products = await getProducts();
  const seen = new Map<string, string>();
  for (const product of products) {
    if (!seen.has(product.category)) seen.set(product.category, product.category);
  }
  return [...seen.keys()].map((slug) => ({ slug, label: categoryLabel(slug) }));
}

const CATEGORY_LABELS: Record<string, string> = {
  impresion: "Impresión",
  "gran-formato": "Gran formato",
  pop: "POP y displays",
  promocionales: "Promocionales",
  empaques: "Empaques",
  corporativo: "Marca y corporativo",
};

export function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug] ?? slug;
}

/** Formatea precios en pesos colombianos, como en el diseño. */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("es-CO").format(value);
}
