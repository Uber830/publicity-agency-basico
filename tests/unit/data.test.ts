import { describe, expect, it } from "vite-plus/test";
import { categoryLabel, formatPrice } from "../../src/lib/data";

describe("categoryLabel", () => {
  it("devuelve la etiqueta de la categoría", () => {
    expect(categoryLabel("impresion")).toBe("Impresión");
    expect(categoryLabel("gran-formato")).toBe("Gran formato");
  });

  it("devuelve el slug cuando la categoría no existe", () => {
    expect(categoryLabel("categoria-nueva")).toBe("categoria-nueva");
  });
});

describe("formatPrice", () => {
  it("formatea el precio con separador de miles", () => {
    expect(formatPrice(18000)).toBe("18.000");
  });

  it("formatea el precio cero", () => {
    expect(formatPrice(0)).toBe("0");
  });
});
