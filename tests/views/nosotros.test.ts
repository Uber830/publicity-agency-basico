import { describe, expect, it } from "vite-plus/test";
import "../helpers/mocks";
import Nosotros from "../../src/pages/nosotros.astro";
import { renderizar } from "../helpers/render";

describe("página nosotros", () => {
  it("cuenta la historia de la agencia desde 2022", async () => {
    const html = await renderizar(Nosotros);
    expect(html).toContain("Desde 2022");
  });

  it("muestra los indicadores de la agencia", async () => {
    const html = await renderizar(Nosotros);
    expect(html).toContain("Clientes recurrentes");
    expect(html).toContain("Ciudades atendidas");
    expect(html).toContain("Entregas a tiempo");
  });

  it("sitúa el taller en Mosquera", async () => {
    const html = await renderizar(Nosotros);
    expect(html).toContain("Mosquera");
    expect(html).toContain("Bogotá");
  });
});
