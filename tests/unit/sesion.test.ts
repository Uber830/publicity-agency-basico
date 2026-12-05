import { describe, expect, it } from "vite-plus/test";
import { cerrarSesion } from "../../src/lib/sesion";

describe("cierre de sesión", () => {
  it("cierra la sesión en Supabase y sale del panel", async () => {
    let cerrado = false;
    const cliente = {
      auth: {
        signOut: async () => {
          cerrado = true;
          return { error: null };
        },
      },
    };

    let salio = false;
    await cerrarSesion(cliente, () => {
      salio = true;
    });

    expect(cerrado).toBe(true);
    expect(salio).toBe(true);
  });

  it("sale del panel aunque no haya cliente configurado", async () => {
    let salio = false;
    await cerrarSesion(null, () => {
      salio = true;
    });
    expect(salio).toBe(true);
  });

  it("sale del panel aunque la sesión no se pueda cerrar", async () => {
    const cliente = {
      auth: {
        signOut: async () => {
          throw new Error("sin red");
        },
      },
    };

    let salio = false;
    await expect(
      cerrarSesion(cliente, () => {
        salio = true;
      }),
    ).rejects.toThrow("sin red");
    expect(salio).toBe(true);
  });
});
