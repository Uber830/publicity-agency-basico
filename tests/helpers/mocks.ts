import { vi } from "vite-plus/test";

/**
 * Los datos del sitio salen del contenido semilla y nunca de la red: así las
 * pruebas no dependen de Supabase ni de que el proyecto esté disponible.
 */
vi.mock("../../src/lib/data", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/lib/data")>();
  const { seedBrand, seedProducts, seedServices } = await import("../../src/data/seed");

  return {
    ...real,
    getBrand: vi.fn(async () => seedBrand),
    getProducts: vi.fn(async (soloDestacados = false) =>
      soloDestacados ? seedProducts.filter((item) => item.featured) : seedProducts,
    ),
    getServices: vi.fn(async () => seedServices),
    getCategories: vi.fn(async () => {
      const slugs = [...new Set(seedProducts.map((item) => item.category))];
      return slugs.map((slug) => ({ slug, label: real.categoryLabel(slug) }));
    }),
  };
});
