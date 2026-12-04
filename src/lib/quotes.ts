import { serverClient } from "./supabase";
import type { CartLine, Quote, QuoteInput, QuoteStatus } from "../types";

function totalDe(lineas: CartLine[]): number {
  return lineas.reduce((suma, linea) => suma + linea.price * linea.quantity, 0);
}

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);
}

/** Relaciona las líneas del carrito con los UUID reales de la tabla products. */
async function resolverProductos(client: ReturnType<typeof serverClient>, lineas: CartLine[]) {
  const ids = lineas.map((linea) => linea.product_id).filter((id) => id && !esUuid(id));
  if (!ids.length) {
    return lineas.map((linea) => ({
      ...linea,
      product_id: linea.product_id && esUuid(linea.product_id) ? linea.product_id : null,
    }));
  }
  const { data } = await client.from("products").select("id, slug").in("slug", ids);
  const porSlug = new Map<string, string>();
  for (const producto of data ?? []) porSlug.set(producto.slug, producto.id);
  return lineas.map((linea) => ({
    ...linea,
    product_id: esUuid(linea.product_id)
      ? linea.product_id
      : (porSlug.get(linea.product_id) ?? null),
  }));
}

async function guardarEnSupabase(datos: QuoteInput, lineas: CartLine[]): Promise<Quote> {
  const client = serverClient();
  const anio = new Date().getFullYear();
  const prefijo = "BAG-" + anio + "-";
  const resueltas = await resolverProductos(client, lineas);
  const total = totalDe(lineas);

  for (let intento = 0; intento < 6; intento++) {
    const { count } = await client
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .like("reference", prefijo + "%");
    const numero = String((count ?? 0) + 1 + intento).padStart(4, "0");
    const reference = prefijo + numero;

    const { data, error } = await client
      .from("quotes")
      .insert({
        reference,
        tipo: datos.tipo,
        cantidad: datos.cantidad,
        fecha: datos.fecha,
        detalle: datos.detalle,
        producto: datos.producto,
        adicionales: datos.adicionales,
        nombre: datos.nombre,
        empresa: datos.empresa,
        email: datos.email,
        telefono: datos.telefono,
        ciudad: datos.ciudad,
        notas: datos.notas,
        newsletter: datos.newsletter,
        status: "nueva",
        total_estimate: total,
      })
      .select("id, created_at")
      .single();

    if (error) {
      if (error.code === "23505") continue; // referencia repetida, probamos el siguiente número
      throw new Error(error.message);
    }
    if (!data) continue;

    if (resueltas.length) {
      const { error: errorItems } = await client.from("quote_items").insert(
        resueltas.map((linea) => ({
          quote_id: data.id,
          product_id: linea.product_id,
          name: linea.name,
          category: linea.category,
          detail: linea.detail,
          unit_price: linea.price,
          quantity: linea.quantity,
        })),
      );
      if (errorItems) throw new Error(errorItems.message);
    }

    return {
      id: data.id,
      reference,
      status: "nueva",
      created_at: data.created_at,
      tipo: datos.tipo,
      cantidad: datos.cantidad,
      fecha: datos.fecha,
      detalle: datos.detalle,
      producto: datos.producto,
      adicionales: datos.adicionales,
      nombre: datos.nombre,
      empresa: datos.empresa,
      email: datos.email,
      telefono: datos.telefono,
      ciudad: datos.ciudad,
      notas: datos.notas,
      newsletter: datos.newsletter,
      total_estimate: total,
      lineas: resueltas.map((linea) => ({
        product_id: linea.product_id ?? "",
        name: linea.name,
        category: linea.category,
        detail: linea.detail,
        price: linea.price,
        quantity: linea.quantity,
      })),
    };
  }

  throw new Error("No se pudo generar una referencia única para la cotización");
}

/** Crea una cotización. */
export async function crearCotizacion(
  datos: QuoteInput,
): Promise<{ reference: string; source: "supabase" }> {
  const lineas = datos.lineas ?? [];
  const cotizacion = await guardarEnSupabase(datos, lineas);
  return { reference: cotizacion.reference, source: "supabase" };
}

type QuoteRow = {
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
  quote_items?: {
    product_id: string | null;
    name: string;
    category: string;
    detail: string;
    unit_price: number;
    quantity: number;
  }[];
};

function aCotizacion(fila: QuoteRow): Quote {
  return {
    id: fila.id,
    reference: fila.reference,
    status: fila.status,
    created_at: fila.created_at,
    tipo: fila.tipo,
    cantidad: fila.cantidad,
    fecha: fila.fecha,
    detalle: fila.detalle,
    producto: fila.producto,
    adicionales: fila.adicionales ?? [],
    nombre: fila.nombre,
    empresa: fila.empresa,
    email: fila.email,
    telefono: fila.telefono,
    ciudad: fila.ciudad,
    notas: fila.notas,
    newsletter: fila.newsletter,
    total_estimate: fila.total_estimate,
    lineas: (fila.quote_items ?? []).map((item) => ({
      product_id: item.product_id ?? "",
      name: item.name,
      category: item.category,
      detail: item.detail,
      price: item.unit_price,
      quantity: item.quantity,
    })),
  };
}

/** Lista las cotizaciones guardadas. */
export async function listarCotizaciones(): Promise<{
  cotizaciones: Quote[];
  source: "supabase";
}> {
  const client = serverClient();
  const { data, error } = await client
    .from("quotes")
    .select("*, quote_items(*)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return { cotizaciones: (data as QuoteRow[]).map(aCotizacion), source: "supabase" };
}

/** Cambia el estado de una cotización. */
export async function actualizarEstadoCotizacion(
  id: string,
  status: QuoteStatus,
): Promise<Quote | null> {
  const client = serverClient();
  const { data, error } = await client
    .from("quotes")
    .update({ status })
    .eq("id", id)
    .select("*, quote_items(*)")
    .single();
  if (error) throw new Error(error.message);
  return aCotizacion(data as QuoteRow);
}
