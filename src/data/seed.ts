/**
 * Contenido semilla — idéntico al diseño entregado.
 *
 * La fuente de verdad es seed.json: la consume esta aplicación y también
 * scripts/generate-seed-sql.mjs, que genera la migración 0002. Así el
 * catálogo nunca se desincroniza entre el código y la base de datos.
 */
import seed from "./seed.json";

export type SeedMeta = { value: string; label: string };

export type SeedProduct = {
  name: string;
  slug: string;
  category: string;
  price: number;
  detail: string;
  description: string;
  image_url: string;
  /** Varias imágenes por producto: la primera es la principal. */
  images: string[];
  tags: string[];
  featured: boolean;
  active: boolean;
  sort_order: number;
};

export type SeedService = {
  slug: string;
  index_label: string;
  title: string;
  summary: string;
  body: string;
  chips: string[];
  checklist: string[];
  meta: SeedMeta[];
  image_url: string;
  active: boolean;
  sort_order: number;
};

export type SeedBrand = {
  nombre: string;
  nombreCorto: string;
  claim: string;
  telefono: string;
  telefonoHref: string;
  whatsapp: string;
  whatsappTexto: string;
  email: string;
  direccion: string;
  direccionCorta: string;
  horario: string;
  instagram: string;
  facebook: string;
  whatsappMensaje: string;
  anio: string;
};

export const seedProducts = seed.products as SeedProduct[];
export const seedServices = seed.services as SeedService[];
export const seedBrand = seed.brand as SeedBrand;
export const categoryLabels = seed.categoryLabels as Record<string, string>;
export const marqueeItems = seed.marqueeItems as string[];
