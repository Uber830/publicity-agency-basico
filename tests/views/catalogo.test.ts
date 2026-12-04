import { describe, expect, it } from "vite-plus/test";
import "../helpers/mocks";
import Catalogo from "../../src/pages/catalogo.astro";
import { renderizar } from "../helpers/render";
import { categorias, productos } from "../helpers/fixtures";

describe("catálogo", () => {
  it("lista todos los productos del seed", async () => {
    const html = await renderizar(Catalogo);
    expect(html).toContain('data-nombre="' + productos[0].name + '"');
    expect(html.split('data-nombre="').length - 1).toBe(productos.length);
  });

  it("muestra el precio de cada producto formateado", async () => {
    const html = await renderizar(Catalogo);
    expect(html).toContain("12.900");
  });

  it("ofrece el filtro de todas las categorías", async () => {
    const html = await renderizar(Catalogo);
    expect(html).toContain('data-filtro="todos"');
    for (const categoria of categorias) {
      expect(html).toContain('data-filtro="' + categoria + '"');
    }
  });

  it("permite buscar y ordenar", async () => {
    const html = await renderizar(Catalogo);
    expect(html).toContain('placeholder="Buscar producto"');
    expect(html).toContain("data-ordenar");
  });
});
