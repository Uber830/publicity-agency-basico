import { describe, expect, it } from "vite-plus/test";
import CtaBand from "../../src/components/CtaBand.astro";
import PageHero from "../../src/components/PageHero.astro";
import ProductCard from "../../src/components/ProductCard.astro";
import ServiceCard from "../../src/components/ServiceCard.astro";
import { renderizar } from "../helpers/render";
import { producto, servicio } from "../helpers/fixtures";

describe("ProductCard", () => {
  it("muestra el nombre, la categoría y el precio", async () => {
    const html = await renderizar(ProductCard, { props: { product: producto } });
    expect(html).toContain(producto.name);
    expect(html).toContain("Impresión");
    expect(html).toContain("12.900");
  });

  it("ofrece el botón de cotizar con los datos del producto", async () => {
    const html = await renderizar(ProductCard, { props: { product: producto } });
    expect(html).toContain("Cotizar");
    expect(html).toContain('data-precio="' + producto.price + '"');
  });
});

describe("ServiceCard", () => {
  it("muestra el encabezado, el título y el resumen", async () => {
    const html = await renderizar(ServiceCard, { props: { service: servicio } });
    expect(html).toContain(servicio.index_label);
    expect(html).toContain(servicio.title);
    expect(html).toContain(servicio.summary);
  });

  it("enlaza con la página de servicios", async () => {
    const html = await renderizar(ServiceCard, { props: { service: servicio } });
    expect(html).toContain('href="/servicios#' + servicio.slug + '"');
  });
});

describe("PageHero", () => {
  it("muestra la migaja, el título y el enlace al inicio", async () => {
    const html = await renderizar(PageHero, {
      props: {
        breadcrumb: "Catálogo",
        eyebrow: "Qué hacemos",
        title: "Catálogo de productos",
        lead: "Precios base de referencia.",
      },
    });
    expect(html).toContain("Catálogo de productos");
    expect(html).toContain("Precios base de referencia.");
    expect(html).toContain('href="/"');
  });

  it("admite contenido adicional en el slot", async () => {
    const html = await renderizar(PageHero, {
      props: {
        breadcrumb: "Catálogo",
        eyebrow: "Qué hacemos",
        title: "Catálogo de productos",
        lead: "Precios base de referencia.",
      },
      slots: { default: "Contenido adicional" },
    });
    expect(html).toContain("Contenido adicional");
  });
});

describe("CtaBand", () => {
  it("muestra las dos llamadas a la acción", async () => {
    const html = await renderizar(CtaBand, {
      props: {
        eyebrow: "¿Empezamos?",
        title: "Cuéntanos tu idea",
        lead: "Te respondemos el mismo día.",
        primary: { href: "/contacto", label: "Cotizar ahora" },
        secondary: { href: "/catalogo", label: "Ver precios" },
      },
    });
    expect(html).toContain("Cuéntanos tu idea");
    expect(html).toContain('href="/contacto"');
    expect(html).toContain("Cotizar ahora");
    expect(html).toContain('href="/catalogo"');
    expect(html).toContain("Ver precios");
  });
});
