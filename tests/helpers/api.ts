import type { APIContext } from "astro";

/** Contexto mínimo para invocar un handler de la API sin levantar el servidor. */
export function contexto(request: Request): APIContext {
  return {
    request,
    params: {},
    props: {},
    locals: {},
  } as unknown as APIContext;
}

/** Petición POST con cuerpo JSON e IP concreta (para el límite de envíos). */
export function peticionJson(cuerpo: unknown, ip = "203.0.113.1"): Request {
  return new Request("http://localhost/api/cotizacion", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(cuerpo),
  });
}

/** Petición GET con token de administrador. */
export function peticionAdmin(ruta: string, token = "token-valido"): Request {
  return new Request("http://localhost" + ruta, {
    headers: { Authorization: "Bearer " + token },
  });
}
