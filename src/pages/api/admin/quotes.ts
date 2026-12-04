import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin";
import { quoteStatusSchema } from "../../../lib/validation";
import { listarCotizaciones, actualizarEstadoCotizacion } from "../../../lib/quotes";
import { json } from "../../../lib/http";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  try {
    const { cotizaciones, source } = await listarCotizaciones();
    return json({ ok: true, cotizaciones, source });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const cuerpo = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof cuerpo?.id === "string" ? cuerpo.id : "";
  const estado = quoteStatusSchema.safeParse(cuerpo?.status);
  if (!id || !estado.success) {
    return json({ ok: false, error: "Indica la cotización y el estado nuevo" }, 400);
  }

  try {
    const cotizacion = await actualizarEstadoCotizacion(id, estado.data);
    if (!cotizacion) return json({ ok: false, error: "La cotización no existe" }, 404);
    return json({ ok: true, cotizacion });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};
