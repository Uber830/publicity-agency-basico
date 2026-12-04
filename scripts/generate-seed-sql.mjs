/**
 * Genera supabase/migrations/0002_seed.sql a partir de src/data/seed.json.
 *
 * Uso:  node scripts/generate-seed-sql.mjs
 *
 * seed.json es la fuente de verdad: la consume la aplicación y también este
 * script, así el catálogo nunca se desincroniza entre el código y la base
 * de datos.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const seed = JSON.parse(readFileSync(join(raiz, "src/data/seed.json"), "utf8"));

const texto = (valor) => "'" + String(valor ?? "").replace(/'/g, "''") + "'";
const lista = (valores) => "ARRAY[" + (valores ?? []).map(texto).join(", ") + "]::text[]";
const jsonb = (valor) => texto(JSON.stringify(valor ?? null)) + "::jsonb";
const booleano = (valor) => (valor ? "true" : "false");

const lineas = [];

lineas.push("-- 0002_seed.sql · contenido inicial del catálogo");
lineas.push("-- Generado desde src/data/seed.json con scripts/generate-seed-sql.mjs");
lineas.push("-- No editar a mano: regenera el archivo con el script.");
lineas.push("");
lineas.push(
  "insert into public.site_settings (key, value) values ('brand', " + jsonb(seed.brand) + ")",
);
lineas.push("on conflict (key) do update set value = excluded.value;");
lineas.push("");

const serviciosSql = (seed.services ?? [])
  .map(
    (servicio) =>
      "(" +
      [
        texto(servicio.slug),
        texto(servicio.index_label),
        texto(servicio.title),
        texto(servicio.summary),
        texto(servicio.body),
        lista(servicio.chips),
        lista(servicio.checklist),
        jsonb(servicio.meta ?? []),
        texto(servicio.image_url),
        booleano(servicio.active),
        String(servicio.sort_order ?? 0),
      ].join(", ") +
      ")",
  )
  .join(",\n");

lineas.push(
  "insert into public.services (slug, index_label, title, summary, body, chips, checklist, meta, image_url, active, sort_order) values",
);
lineas.push(serviciosSql);
lineas.push(
  "on conflict (slug) do update set index_label = excluded.index_label, title = excluded.title,",
);
lineas.push("  summary = excluded.summary, body = excluded.body, chips = excluded.chips,");
lineas.push(
  "  checklist = excluded.checklist, meta = excluded.meta, image_url = excluded.image_url,",
);
lineas.push("  active = excluded.active, sort_order = excluded.sort_order;");
lineas.push("");

const productosSql = (seed.products ?? [])
  .map(
    (producto) =>
      "(" +
      [
        texto(producto.name),
        texto(producto.slug),
        texto(producto.category),
        String(producto.price),
        texto(producto.detail),
        texto(producto.description),
        texto(producto.image_url),
        lista(producto.images ?? []),
        lista(producto.tags),
        booleano(producto.featured),
        booleano(producto.active),
        String(producto.sort_order ?? 0),
      ].join(", ") +
      ")",
  )
  .join(",\n");

lineas.push(
  "insert into public.products (name, slug, category, price, detail, description, image_url, images, tags, featured, active, sort_order) values",
);
lineas.push(productosSql);
lineas.push("on conflict (slug) do update set name = excluded.name, category = excluded.category,");
lineas.push(
  "  price = excluded.price, detail = excluded.detail, description = excluded.description,",
);
lineas.push(
  "  image_url = excluded.image_url, images = excluded.images, tags = excluded.tags, featured = excluded.featured,",
);
lineas.push("  active = excluded.active, sort_order = excluded.sort_order;");
lineas.push("");

writeFileSync(join(raiz, "supabase/migrations/0002_seed.sql"), lineas.join("\n"), "utf8");
console.log(
  "0002_seed.sql generado: " +
    (seed.services ?? []).length +
    " servicios, " +
    (seed.products ?? []).length +
    " productos.",
);
