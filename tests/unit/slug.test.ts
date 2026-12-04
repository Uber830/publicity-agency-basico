import { describe, expect, it } from "vite-plus/test";
import { slugify } from "../../src/lib/slug";

describe("slugify", () => {
  it("pasa el texto a minúsculas", () => {
    expect(slugify("Tarjetas de Presentación")).toBe("tarjetas-de-presentacion");
  });

  it("quita los acentos", () => {
    expect(slugify("Diseño Gráfico")).toBe("diseno-grafico");
  });

  it("convierte los signos en guiones", () => {
    expect(slugify("Papel 300g / Offset & Barniz")).toBe("papel-300g-offset-barniz");
  });

  it("no deja guiones al principio ni al final", () => {
    expect(slugify("  ¡Hola!  ")).toBe("hola");
  });

  it("devuelve una cadena vacía cuando no queda texto útil", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("recorta el resultado a 80 caracteres", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });
});
