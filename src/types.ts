/**
 * Tipos de dominio del proyecto.
 *
 * Este archivo es la fuente única: librerías, componentes, panel y pruebas
 * importan los tipos desde aquí. Los esquemas zod viven en
 * `src/lib/validation.ts` (capa de runtime) y de ellos se derivan los tipos
 * de entrada, de modo que validación y tipos nunca se desincronizan.
 */
import type { z } from "zod";
import {
  brandSchema,
  cartLineSchema,
  productSchema,
  quoteSchema,
  quoteStatusSchema,
  serviceSchema,
} from "./lib/validation";

/* ------------------------------------------------------------------ */
/* Tipos de entrada (derivados de los esquemas zod)                   */
/* ------------------------------------------------------------------ */

/** Producto tal como lo envía el panel. */
export type ProductInput = z.infer<typeof productSchema>;
/** Servicio tal como lo envía el panel. */
export type ServiceInput = z.infer<typeof serviceSchema>;
/** Datos de la empresa tal como los envía el panel. */
export type BrandInput = z.infer<typeof brandSchema>;
/** Cotización completa que llega al endpoint público. */
export type QuoteInput = z.infer<typeof quoteSchema>;
/** Línea del carrito dentro de una cotización. */
export type CartLine = z.infer<typeof cartLineSchema>;
/** Estados posibles de una cotización. */
export type QuoteStatus = z.infer<typeof quoteStatusSchema>;

/* ------------------------------------------------------------------ */
/* Tipos de dominio                                                    */
/* ------------------------------------------------------------------ */

/** Dato clave de la ficha de un servicio (valor + etiqueta). */
export type MetaItem = { value: string; label: string };

/** Datos de la empresa, editables desde el panel. */
export type Brand = {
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

/** Producto del catálogo. `id` falta cuando viene del contenido semilla. */
export type Product = ProductInput & { id?: string };
/** Producto persistido en la base de datos. */
export type ProductRow = Product & { id: string };

/** Servicio de la agencia. `id` falta cuando viene del contenido semilla. */
export type Service = ServiceInput & { id?: string };
/** Servicio persistido en la base de datos. */
export type ServiceRow = Service & { id: string };

/** Línea de una cotización guardada. */
export type QuoteLine = CartLine;

/** Cotización registrada, tal como la listan el panel y la API. */
export type Quote = {
  id: string;
  reference: string;
  status: QuoteStatus;
  created_at: string;
  tipo: string;
  cantidad: string;
  fecha: string;
  detalle: string;
  producto: string;
  adicionales: string[];
  nombre: string;
  empresa: string;
  email: string;
  telefono: string;
  ciudad: string;
  notas: string;
  newsletter: boolean;
  total_estimate: number;
  lineas: QuoteLine[];
};

/** Imagen subida al almacenamiento de Supabase. */
export type MediaAsset = {
  id: string;
  url: string;
  path: string;
  alt: string;
  size_bytes: number;
  created_at: string;
};

/** Categoría del catálogo con su etiqueta legible. */
export type Category = { slug: string; label: string };

/** Estado completo que el panel mantiene en memoria. */
export type AdminState = {
  productos: ProductRow[];
  servicios: ServiceRow[];
  cotizaciones: Quote[];
  medios: MediaAsset[];
  marca: Brand;
  fuente: string;
};

/** Sesión de un administrador validado. */
export type AdminSession = { userId: string; email: string };

/** Resultado de comprobar la sesión de un administrador. */
export type AdminCheck =
  | { ok: true; session: AdminSession }
  | { ok: false; status: number; error: string };
