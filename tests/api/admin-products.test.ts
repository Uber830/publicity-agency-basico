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

import { GET, POST } from "../../src/pages/api/admin/products";
import { contexto, peticionAdmin } from "../helpers/api";
import { estadoCliente, reiniciarCliente } from "../helpers/supabase";

const PRODUCTO = {
  name: "Tarjetas de presentación",
  category: "impresion",
  price: 12900,
};

function peticionPost(cuerpo: unknown): Request {
  return new Request("http://localhost/api/admin/products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + estadoCliente.tokenValido,
    },
    body: JSON.stringify(cuerpo),
  });
}

describe("GET /api/admin/products", () => {
  beforeEach(() => {
    reiniciarCliente();
    estadoCliente.admin = true;
  });

  it("devuelve el catálogo al administrador", async () => {
    estadoCliente.datos = {
      products: [{ id: "p1", name: "Tarjetas de presentación", price: 12900 }],
    };

    const respuesta = await GET(
      contexto(peticionAdmin("/api/admin/products")) as Parameters<typeof GET>[0],
    );

    expect(respuesta.status).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo.ok).toBe(true);
    expect(cuerpo.productos).toHaveLength(1);
  });
});

describe("POST /api/admin/products", () => {
  beforeEach(() => {
    reiniciarCliente();
    estadoCliente.admin = true;
  });

  it("crea el producto y responde 201", async () => {
    const respuesta = await POST(contexto(peticionPost(PRODUCTO)) as Parameters<typeof POST>[0]);

    expect(respuesta.status).toBe(201);
    const cuerpo = await respuesta.json();
    expect(cuerpo.ok).toBe(true);
    expect(cuerpo.producto.name).toBe("Tarjetas de presentación");
  });

  it("devuelve 422 si los datos no son válidos", async () => {
    const respuesta = await POST(
      contexto(peticionPost({ ...PRODUCTO, price: -5 })) as Parameters<typeof POST>[0],
    );

    expect(respuesta.status).toBe(422);
    const cuerpo = await respuesta.json();
    expect(cuerpo.ok).toBe(false);
    expect(cuerpo.fieldErrors.price).toBeTruthy();
  });

  it("genera un slug único cuando el producto ya existe", async () => {
    estadoCliente.slugsExistentes = ["tarjetas-de-presentacion"];

    const respuesta = await POST(contexto(peticionPost(PRODUCTO)) as Parameters<typeof POST>[0]);

    expect(respuesta.status).toBe(201);
    const cuerpo = await respuesta.json();
    expect(cuerpo.producto.slug).toBe("tarjetas-de-presentacion-2");
  });
});
