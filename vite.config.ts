import { defineConfig } from "vite-plus";
import { getViteConfig } from "astro/config";

/**
 * Configuración unificada de Vite+.
 *
 * La parte de Vite que necesita Astro (plugin de `.astro`, Tailwind,
 * `envPrefix`, alias) se resuelve con el helper oficial `getViteConfig()`,
 * que es lo que permite que Vitest compile los componentes. Encima se añaden
 * los bloques de Vite+: lint, formato, pruebas y archivos en staging.
 */
const astroVite = getViteConfig({});

export default defineConfig(async (env) => {
  const astro = await astroVite(env);
  return {
    ...astro,
    lint: {
      options: { typeAware: true, typeCheck: true },
      plugins: ["eslint", "oxc", "typescript", "unicorn", "import"],
      // Los imports van siempre al principio del archivo.
      rules: { "import/first": "error" },
      ignorePatterns: ["dist/**", ".astro/**", "public/**", "shots/**", ".wrangler/**"],
      overrides: [
        {
          // El cliente falso de Supabase imita el constructor de consultas,
          // que se espera con `await`: el aviso de thenable no aplica.
          files: ["tests/**"],
          rules: { "unicorn/no-thenable": "off" },
        },
      ],
    },
    fmt: {
      // src/styles/basico.css y theme.css son el diseño aplicado verbatim, y
      // src/data/seed.json es la fuente de verdad del contenido: el formateador
      // no debe tocarlos.
      ignorePatterns: [
        "dist/**",
        ".astro/**",
        "public/**",
        "shots/**",
        "src/styles/**",
        "src/data/**",
        ".wrangler/**",
      ],
    },
    test: {
      include: ["tests/**/*.test.ts"],
      environment: "node",
      globals: false,
      restoreMocks: true,
    },
    staged: { "*": "vp check --fix" },
  };
});
