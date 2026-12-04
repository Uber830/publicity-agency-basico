import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  // Cloudflare Workers: el proyecto se despliega como un Worker con los
  // archivos estáticos como assets. No usamos el servicio de imágenes de
  // Cloudflare porque las fotos del catálogo se sirven tal cual.
  adapter: cloudflare({ imageService: "passthrough" }),
  site: "https://basicoagencia.co",
  // La sesión la maneja Supabase Auth, no Astro: sin sesiones no hace falta
  // ningún binding de KV.
  session: false,
  vite: {
    plugins: [tailwindcss()],
  },
});
