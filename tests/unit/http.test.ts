import { describe, expect, it } from "vite-plus/test";
import { json } from "../../src/lib/http";

describe("json", () => {
  it("responde 200 por defecto", () => {
    expect(json({ ok: true }).status).toBe(200);
  });

  it("responde con el estado que se le pide", () => {
    expect(json({ ok: false }, 422).status).toBe(422);
  });

  it("devuelve el cuerpo serializado", async () => {
    const respuesta = json({ ok: true, referencia: "BAG-2026-0001" });
    await expect(respuesta.json()).resolves.toEqual({
      ok: true,
      referencia: "BAG-2026-0001",
    });
  });

  it("envía JSON en UTF-8 y no lo cachea", () => {
    const respuesta = json({ ok: true });
    expect(respuesta.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
  });
});
