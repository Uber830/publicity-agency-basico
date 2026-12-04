import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("../../src/lib/quotes", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/lib/quotes")>();
  return {
    ...real,
    crearCotizacion: vi.fn(async () => ({
      reference: "BAG-2026-0001",
      source: "local",
    })),
  };
});

import { POST } from "../../src/pages/api/cotizacion";
import { contexto, peticionJson } from "../helpers/api";

const COTIZACION = {
  tipo: "Impresión offset",
  cantidad: "500",
  fecha: "2026-01-15",
  nombre: "Ana Torres",
  email: "ana@empresa.com",
};

describe("POST /api/cotizacion", () => {
  it("registra la cotización y devuelve la referencia", async () => {
    const respuesta = await POST(
      contexto(peticionJson(COTIZACION, "198.51.100.1")) as Parameters<typeof POST>[0],
    );

    expect(respuesta.status).toBe(201);
    await expect(respuesta.json()).resolves.toEqual({
      ok: true,
      referencia: "BAG-2026-0001",
    });
  });

  it("devuelve 422 con los errores por campo", async () => {
    const respuesta = await POST(
      contexto(peticionJson({ ...COTIZACION, email: "correo-malo" }, "198.51.100.2")) as Parameters<
        typeof POST
      >[0],
    );

    expect(respuesta.status).toBe(422);
    const cuerpo = await respuesta.json();
    expect(cuerpo.ok).toBe(false);
    expect(cuerpo.fieldErrors.email).toBeTruthy();
  });

  it("devuelve 400 cuando el cuerpo no es JSON", async () => {
    const peticion = new Request("http://localhost/api/cotizacion", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.3" },
      body: "esto no es json",
    });

    const respuesta = await POST(contexto(peticion) as Parameters<typeof POST>[0]);

    expect(respuesta.status).toBe(400);
    await expect(respuesta.json()).resolves.toMatchObject({ ok: false });
  });

  it("bloquea el sexto envío de la misma IP", async () => {
    const ip = "198.51.100.4";

    for (let intento = 1; intento <= 5; intento++) {
      const respuesta = await POST(
        contexto(peticionJson(COTIZACION, ip)) as Parameters<typeof POST>[0],
      );
      expect(respuesta.status).toBe(201);
    }

    const bloqueada = await POST(
      contexto(peticionJson(COTIZACION, ip)) as Parameters<typeof POST>[0],
    );
    expect(bloqueada.status).toBe(429);
    await expect(bloqueada.json()).resolves.toMatchObject({ ok: false });
  });
});
