import { describe, expect, it } from "vite-plus/test";
import "../helpers/mocks";
import Home from "../../src/pages/index.astro";
import { renderizar } from "../helpers/render";
import { productos, servicios } from "../helpers/fixtures";

const destacado = productos.find((item) => item.featured) ?? productos[0];

describe("portada", () => {
  it("muestra el nombre y el claim de la marca", async () => {
    const html = await renderizar(Home);
    expect(html).toContain("Básico");
    expect(html).toContain("Todo lo que tu marca necesita");
  });

  it("enlaza al catálogo y al cotizador", async () => {
    const html = await renderizar(Home);
    expect(html).toContain('href="/catalogo"');
    expect(html).toContain('href="/contacto#cotizador"');
  });

  it("presenta las seis líneas de servicio", async () => {
    const html = await renderizar(Home);
    expect(servicios).toHaveLength(6);
    for (const servicio of servicios) {
      expect(html).toContain(servicio.title);
    }
  });

  it("muestra los productos destacados con su precio", async () => {
    const html = await renderizar(Home);
    expect(html).toContain(destacado.name);
    expect(html).toContain("12.900");
  });

  it("muestra el carrusel del hero con sus tres fotos y controles", async () => {
    const html = await renderizar(Home);
    expect(html).toContain("data-carousel");
    expect(html).toContain("/img/hero-taller.jpg");
    expect(html).toContain("/img/taller.jpg");
    expect(html).toContain("/img/gran-formato.jpg");
    expect(html).toContain("data-carousel-prev");
    expect(html).toContain("data-carousel-next");
    expect(html.match(/data-carousel-dot=/g) ?? []).toHaveLength(3);
    // La nota y la ficha siguen fijas sobre el carrusel.
    expect(html).toContain("Entrega en 48 h");
    expect(html).toContain("Offset 4/4 + barniz selectivo");
  });

  it("explica el proceso en cinco pasos", async () => {
    const html = await renderizar(Home);
    expect(html).toContain("Cinco pasos, cero sorpresas");
    expect(html).toContain("Brief y cotización");
    expect(html).toContain("Entrega e instalación");
  });
});
