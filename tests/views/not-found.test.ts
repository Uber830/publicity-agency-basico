import { describe, expect, it } from "vite-plus/test";
import NoEncontrado from "../../src/pages/404.astro";
import { renderizar } from "../helpers/render";

describe("página 404", () => {
  it("explica que la página no existe", async () => {
    const html = await renderizar(NoEncontrado);
    expect(html).toContain("Esta página no salió en la prensa");
  });

  it("ofrece volver al inicio", async () => {
    const html = await renderizar(NoEncontrado);
    expect(html).toContain('href="/"');
  });
});
