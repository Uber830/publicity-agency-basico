import { describe, expect, it } from "vite-plus/test";
import "../helpers/mocks";
import Servicios from "../../src/pages/servicios.astro";
import { renderizar } from "../helpers/render";
import { servicios } from "../helpers/fixtures";

describe("página de servicios", () => {
  it("detalla las seis líneas con su encabezado", async () => {
    const html = await renderizar(Servicios);
    expect(servicios).toHaveLength(6);
    for (const servicio of servicios) {
      expect(html).toContain(servicio.index_label);
      expect(html).toContain(servicio.title);
    }
  });

  it("enlaza cada línea con su ancla", async () => {
    const html = await renderizar(Servicios);
    for (const servicio of servicios) {
      expect(html).toContain('href="/servicios#' + servicio.slug + '"');
    }
  });
});
