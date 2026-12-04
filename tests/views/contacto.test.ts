import { describe, expect, it } from "vite-plus/test";
import "../helpers/mocks";
import Contacto from "../../src/pages/contacto.astro";
import { renderizar } from "../helpers/render";

describe("página de contacto", () => {
  it("muestra el cotizador en cuatro pasos", async () => {
    const html = await renderizar(Contacto);
    expect(html).toContain("1 · Tipo");
    expect(html).toContain("2 · Detalle");
    expect(html).toContain("3 · Datos");
    expect(html).toContain("4 · Envío");
  });

  it("publica el teléfono de contacto", async () => {
    const html = await renderizar(Contacto);
    expect(html).toContain("+57 322 747 1109");
    expect(html).toContain("tel:+573227471109");
  });

  it("publica la cobertura en Mosquera y la Sabana", async () => {
    const html = await renderizar(Contacto);
    expect(html).toContain("Mosquera, Cundinamarca");
    expect(html).toContain("Bogotá y Sabana");
  });

  it("enlaza WhatsApp y el correo", async () => {
    const html = await renderizar(Contacto);
    expect(html).toContain("https://wa.me/573227471109");
    expect(html).toContain("mailto:basicoagenciama@gmail.com");
  });
});
