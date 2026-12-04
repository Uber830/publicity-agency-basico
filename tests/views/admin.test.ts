import { describe, expect, it } from "vite-plus/test";
import Admin from "../../src/pages/admin/index.astro";
import { renderizar } from "../helpers/render";

describe("panel de administración", () => {
  it("pide iniciar sesión", async () => {
    const html = await renderizar(Admin);
    expect(html).toContain("Acceso restringido");
    expect(html).toContain("Panel de administración");
  });

  it("muestra el formulario de acceso", async () => {
    const html = await renderizar(Admin);
    expect(html).toContain('id="adm-login-form"');
    expect(html).toContain('id="adm-email"');
    expect(html).toContain('id="adm-password"');
  });

  it("deja el panel oculto hasta que haya sesión", async () => {
    const html = await renderizar(Admin);
    expect(html).toContain('id="adm-app"');
    expect(html).toContain('id="adm-modal"');
  });
});
