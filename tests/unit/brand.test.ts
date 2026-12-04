import { describe, expect, it } from "vite-plus/test";
import { normalizeBrand } from "../../src/lib/brand";

describe("normalizeBrand", () => {
  it("rellena los campos que faltan", () => {
    const marca = normalizeBrand({ nombre: "Básico" });
    expect(marca.nombreCorto).toBe("Básico");
    expect(marca.email).toBe("");
    expect(marca.anio).toBeTruthy();
  });

  it("conserva los datos que sí llegan", () => {
    const marca = normalizeBrand({
      telefono: "+57 322 747 1109",
      claim: "Todo lo que tu marca necesita",
    });
    expect(marca.telefono).toBe("+57 322 747 1109");
    expect(marca.claim).toBe("Todo lo que tu marca necesita");
  });

  it("acepta null y undefined", () => {
    expect(normalizeBrand(null).nombre).toBe("Básico");
    expect(normalizeBrand(undefined).nombre).toBe("Básico");
  });
});
