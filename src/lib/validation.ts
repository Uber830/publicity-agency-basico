import { z } from "zod";

/** Slug seguro para URLs y claves de almacenamiento. */
export const slugSchema = z
  .string()
  .min(2, "El identificador es muy corto")
  .max(80, "El identificador es muy largo")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones");

/** Producto del catálogo. */
export const productSchema = z.object({
  name: z.string().trim().min(3, "El nombre es obligatorio").max(120),
  slug: slugSchema.optional(),
  category: z.string().trim().min(2, "Elige una categoría").max(60),
  price: z.coerce.number().int().min(0, "El precio no puede ser negativo").max(99_999_999),
  detail: z.string().trim().max(160).optional().default(""),
  description: z.string().trim().max(600).optional().default(""),
  image_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || v.startsWith("/") || v.startsWith("https://"),
      "La imagen debe ser una ruta local o una URL https",
    )
    .optional()
    .default(""),
  images: z
    .array(
      z
        .string()
        .trim()
        .max(500)
        .refine(
          (v) => v.startsWith("/") || v.startsWith("https://"),
          "Las imágenes deben ser rutas locales o URLs https",
        ),
    )
    .max(12)
    .optional()
    .default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  featured: z.coerce.boolean().optional().default(false),
  active: z.coerce.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0),
});
export type ProductInput = z.infer<typeof productSchema>;

/** Servicio de la agencia. */
export const serviceSchema = z.object({
  title: z.string().trim().min(3, "El título es obligatorio").max(120),
  slug: slugSchema.optional(),
  index_label: z.string().trim().max(40).optional().default(""),
  summary: z.string().trim().min(10, "Describe el servicio en un par de frases").max(600),
  body: z.string().trim().max(2000).optional().default(""),
  chips: z.array(z.string().trim().min(1).max(60)).max(12).optional().default([]),
  checklist: z.array(z.string().trim().min(1).max(160)).max(12).optional().default([]),
  meta: z
    .array(
      z.object({
        value: z.string().trim().max(40).default(""),
        label: z.string().trim().max(60).default(""),
      }),
    )
    .max(6)
    .optional()
    .default([]),
  image_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || v.startsWith("/") || v.startsWith("https://"),
      "La imagen debe ser una ruta local o una URL https",
    )
    .optional()
    .default(""),
  active: z.coerce.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).optional().default(0),
});
export type ServiceInput = z.infer<typeof serviceSchema>;

/** Datos de la empresa, editables desde el panel. */
export const brandSchema = z.object({
  nombre: z.string().trim().min(1).max(60),
  claim: z.string().trim().max(180).default(""),
  telefono: z.string().trim().max(40).default(""),
  telefonoHref: z.string().trim().max(40).default(""),
  whatsapp: z.string().trim().max(40).default(""),
  whatsappTexto: z.string().trim().max(40).default(""),
  email: z.email("Correo inválido").max(120),
  direccion: z.string().trim().max(200).default(""),
  direccionCorta: z.string().trim().max(80).default(""),
  horario: z.string().trim().max(120).default(""),
  instagram: z.string().trim().max(200).default(""),
  facebook: z.string().trim().max(200).default(""),
  whatsappMensaje: z.string().trim().max(300).default(""),
});
export type BrandInput = z.infer<typeof brandSchema>;

/**
 * Línea del catálogo agregada a la cotización.
 * product_id admite el UUID del producto o su slug (el carrito del navegador
 * funciona con los dos según la fuente de datos activa).
 */
export const cartLineSchema = z.object({
  product_id: z.string().trim().max(80).default(""),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().max(60).default(""),
  detail: z.string().trim().max(160).default(""),
  price: z.coerce.number().int().min(0).max(99_999_999).default(0),
  quantity: z.coerce.number().int().min(1, "Mínimo 1 unidad").max(100_000).default(1),
});
export type CartLine = z.infer<typeof cartLineSchema>;

/** Cotización completa que llega al endpoint. */
export const quoteSchema = z.object({
  tipo: z.string().trim().min(2, "Elige el tipo de trabajo").max(80),
  cantidad: z.string().trim().min(2, "Indica la cantidad").max(60),
  fecha: z.string().trim().min(2, "Indica cuándo lo necesitas").max(60),
  detalle: z.string().trim().max(2000).default(""),
  producto: z.string().trim().max(120).default(""),
  adicionales: z.array(z.string().trim().max(60)).max(12).default([]),
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  empresa: z.string().trim().max(140).default(""),
  email: z.email("Correo inválido").max(120),
  telefono: z.string().trim().max(40).default(""),
  ciudad: z.string().trim().max(120).default(""),
  notas: z.string().trim().max(2000).default(""),
  lineas: z.array(cartLineSchema).max(60).default([]),
  newsletter: z.coerce.boolean().optional().default(false),
});
export type QuoteInput = z.infer<typeof quoteSchema>;

/** Estados posibles de una cotización. */
export const quoteStatusSchema = z.enum(["nueva", "en_proceso", "cotizada", "descartada"]);
export type QuoteStatus = z.infer<typeof quoteStatusSchema>;

/** Formato de error que consumen los endpoints y el panel. */
export function flattenIssues(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { ok: false as const, fieldErrors };
}
