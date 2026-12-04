import type { APIRoute } from "astro";
import { quoteSchema, flattenIssues } from "../../lib/validation";
import { crearCotizacion } from "../../lib/quotes";
import { json } from "../../lib/http";

export const prerender = false;

/** Límite simple por IP para que el formulario no se use como spam. */
const envios = new Map<string, { momento: number; cantidad: number }>();
const VENTANA = 10 * 60 * 1000;
const MAXIMO = 5;

function excede(ip: string): boolean {
  const ahora = Date.now();
  const registro = envios.get(ip);
  if (!registro || ahora - registro.momento > VENTANA) {
    envios.set(ip, { momento: ahora, cantidad: 1 });
    return false;
  }
  registro.cantidad += 1;
  return registro.cantidad > MAXIMO;
}

export const POST: APIRoute = async ({ request }) => {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (excede(ip)) {
    return json(
      { ok: false, error: "Demasiados envíos seguidos. Escríbenos por WhatsApp y te ayudamos." },
      429,
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return json({ ok: false, error: "No pudimos leer los datos del formulario" }, 400);
  }

  const parsed = quoteSchema.safeParse(cuerpo);
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json(
      { ok: false, error: "Revisa los campos obligatorios del formulario", fieldErrors },
      422,
    );
  }

  try {
    const resultado = await crearCotizacion(parsed.data);
    return json({ ok: true, referencia: resultado.reference }, 201);
  } catch (error) {
    console.error("[api/cotizacion]", error);
    return json(
      {
        ok: false,
        error:
          "No pudimos registrar tu solicitud en este momento. Escríbenos por WhatsApp o correo y te respondemos igual de rápido.",
      },
      500,
    );
  }
};
