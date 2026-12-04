import { describe, expect, it } from "vite-plus/test";
import {
  brandSchema,
  cartLineSchema,
  flattenIssues,
  productSchema,
  quoteSchema,
  quoteStatusSchema,
  serviceSchema,
  slugSchema,
} from "../../src/lib/validation";

const PRODUCTO = { name: "Tarjetas de presentación", category: "impresion", price: 12900 };

describe("slugSchema", () => {
  it("acepta minúsculas, números y guiones", () => {
    expect(slugSchema.safeParse("tarjetas-de-visita-2026").success).toBe(true);
  });

  it("rechaza mayúsculas y espacios", () => {
    expect(slugSchema.safeParse("Tarjetas de visita").success).toBe(false);
  });
});

describe("productSchema", () => {
  it("completa los campos opcionales", () => {
    const producto = productSchema.parse(PRODUCTO);
    expect(producto.detail).toBe("");
    expect(producto.images).toEqual([]);
    expect(producto.featured).toBe(false);
    expect(producto.active).toBe(true);
  });

  it("convierte el precio a número", () => {
    expect(productSchema.parse({ ...PRODUCTO, price: "12900" }).price).toBe(12900);
  });

  it("rechaza precios negativos", () => {
    expect(productSchema.safeParse({ ...PRODUCTO, price: -1 }).success).toBe(false);
  });

  it("acepta imágenes locales y https", () => {
    const producto = productSchema.parse({
      ...PRODUCTO,
      images: ["/img/papeleria.jpg", "https://ejemplo.co/foto.jpg"],
    });
    expect(producto.images).toHaveLength(2);
  });

  it("rechaza imágenes que no son rutas locales ni https", () => {
    expect(
      productSchema.safeParse({ ...PRODUCTO, images: ["http://inseguro.co/foto.jpg"] }).success,
    ).toBe(false);
  });

  it("acepta como máximo doce imágenes", () => {
    const imagenes = Array.from({ length: 13 }, (_, i) => "/img/foto-" + i + ".jpg");
    expect(productSchema.safeParse({ ...PRODUCTO, images: imagenes }).success).toBe(false);
  });
});

describe("serviceSchema", () => {
  it("exige un resumen de al menos diez caracteres", () => {
    const servicio = { title: "Impresión offset", summary: "Corto" };
    expect(serviceSchema.safeParse(servicio).success).toBe(false);
  });

  it("completa chips y listas vacías", () => {
    const servicio = serviceSchema.parse({
      title: "Impresión offset",
      summary: "Impresión offset y digital para tirajes de cualquier tamaño.",
    });
    expect(servicio.chips).toEqual([]);
    expect(servicio.checklist).toEqual([]);
    expect(servicio.meta).toEqual([]);
  });
});

describe("brandSchema", () => {
  it("rechaza correos que no son válidos", () => {
    expect(brandSchema.safeParse({ nombre: "Básico", email: "correo-malo" }).success).toBe(false);
  });

  it("acepta los datos de la empresa", () => {
    const marca = brandSchema.parse({ nombre: "Básico", email: "hola@basico.co" });
    expect(marca.claim).toBe("");
    expect(marca.telefono).toBe("");
  });
});

describe("cartLineSchema", () => {
  it("exige al menos una unidad", () => {
    expect(cartLineSchema.safeParse({ name: "Tarjetas", quantity: 0 }).success).toBe(false);
  });

  it("acepta una línea válida", () => {
    const linea = cartLineSchema.parse({ name: "Tarjetas", price: 12900, quantity: 500 });
    expect(linea.quantity).toBe(500);
    expect(linea.product_id).toBe("");
  });
});

describe("quoteSchema", () => {
  it("exige nombre, tipo, cantidad, fecha y correo", () => {
    expect(quoteSchema.safeParse({}).success).toBe(false);
  });

  it("acepta una cotización completa", () => {
    const cotizacion = quoteSchema.parse({
      tipo: "Impresión offset",
      cantidad: "500",
      fecha: "2026-01-15",
      nombre: "Ana Torres",
      email: "ana@empresa.com",
    });
    expect(cotizacion.lineas).toEqual([]);
    expect(cotizacion.newsletter).toBe(false);
  });
});

describe("quoteStatusSchema", () => {
  it("acepta los cuatro estados del panel", () => {
    for (const estado of ["nueva", "en_proceso", "cotizada", "descartada"]) {
      expect(quoteStatusSchema.safeParse(estado).success).toBe(true);
    }
  });

  it("rechaza estados desconocidos", () => {
    expect(quoteStatusSchema.safeParse("archivada").success).toBe(false);
  });
});

describe("flattenIssues", () => {
  it("devuelve un solo mensaje por campo", () => {
    const resultado = quoteSchema.safeParse({});
    expect(resultado.success).toBe(false);
    if (resultado.success) return;

    const { fieldErrors } = flattenIssues(resultado.error);
    expect(fieldErrors.email).toBeTruthy();
    expect(fieldErrors.nombre).toBeTruthy();
    expect(fieldErrors.tipo).toBeTruthy();
  });
});
