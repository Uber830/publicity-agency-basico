import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

vi.mock("../../src/lib/supabase", async () => {
  const { clienteFalso } = await import("../helpers/supabase");
  return {
    serverClient: () => clienteFalso(),
    supabaseAlcanzable: async () => false,
    marcarSupabaseArriba: () => {},
    marcarSupabaseCaido: () => {},
  };
});

import { requireAdmin } from "../../src/lib/admin";
import { GET as GET_PRODUCTOS } from "../../src/pages/api/admin/products";
import { contexto, peticionAdmin } from "../helpers/api";
import { estadoCliente, reiniciarCliente } from "../helpers/supabase";

describe("guardia de sesión del panel", () => {
  beforeEach(() => {
    reiniciarCliente();
  });

  it("rechaza las peticiones sin token", async () => {
    const resultado = await requireAdmin(new Request("http://localhost/api/admin/products"));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.status).toBe(401);
  });

  it("rechaza un token que no corresponde a ningún usuario", async () => {
    const resultado = await requireAdmin(
      new Request("http://localhost/api/admin/products", {
        headers: { Authorization: "Bearer token-invalido" },
      }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.status).toBe(401);
  });

  it("rechaza a un usuario que no es administrador", async () => {
    estadoCliente.admin = false;

    const resultado = await requireAdmin(peticionAdmin("/api/admin/products"));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.status).toBe(403);
  });

  it("acepta a un administrador válido", async () => {
    estadoCliente.admin = true;

    const resultado = await requireAdmin(peticionAdmin("/api/admin/products"));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.session.email).toBe("admin@basico.co");
  });

  it("los endpoints del panel responden 401 sin token", async () => {
    const respuesta = await GET_PRODUCTOS(
      contexto(new Request("http://localhost/api/admin/products")) as Parameters<
        typeof GET_PRODUCTOS
      >[0],
    );

    expect(respuesta.status).toBe(401);
    await expect(respuesta.json()).resolves.toMatchObject({ ok: false });
  });
});
