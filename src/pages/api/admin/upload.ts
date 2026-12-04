import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin";
import { serverClient } from "../../../lib/supabase";
import { slugify } from "../../../lib/slug";
import { json } from "../../../lib/http";

export const prerender = false;

const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];
const MAXIMO = 10 * 1024 * 1024;

export const GET: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  try {
    const { data, error } = await serverClient()
      .from("media_assets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(120);
    if (error) throw new Error(error.message);
    return json({ ok: true, medios: data ?? [] });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const form = await request.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "No pudimos leer el archivo" }, 400);

  const adjunto = form.get("archivo");
  if (!adjunto || typeof adjunto === "string") {
    return json({ ok: false, error: "Selecciona una imagen" }, 400);
  }

  const archivo = adjunto as File;
  if (!TIPOS.includes(archivo.type)) {
    return json({ ok: false, error: "Formato no permitido. Usa JPG, PNG, WEBP, AVIF o SVG." }, 422);
  }
  if (archivo.size > MAXIMO) {
    return json({ ok: false, error: "La imagen supera el límite de 10 MB" }, 422);
  }

  const sinExtension = archivo.name.replace(/\.[^.]+$/, "");
  const nombreForm = form.get("nombre");
  const nombre = typeof nombreForm === "string" ? nombreForm : sinExtension;
  const base = slugify(nombre) || "imagen";
  const extension =
    (archivo.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const carpeta = new Date().toISOString().slice(0, 7);
  const path =
    "productos/" + carpeta + "/" + base + "-" + Date.now().toString(36) + "." + extension;

  try {
    const client = serverClient();
    const { error: errorSubida } = await client.storage
      .from("productos")
      .upload(path, archivo, { contentType: archivo.type, upsert: false });
    if (errorSubida) throw new Error(errorSubida.message);

    const { data: urlData } = client.storage.from("productos").getPublicUrl(path);
    const url = urlData.publicUrl;
    const altForm = form.get("alt");
    const alt = (typeof altForm === "string" ? altForm : "").trim();

    const { data: registro, error: errorRegistro } = await client
      .from("media_assets")
      .insert({
        bucket: "productos",
        path,
        url,
        alt,
        size_bytes: archivo.size,
        content_type: archivo.type,
        uploaded_by: check.session.userId,
      })
      .select("*")
      .single();
    if (errorRegistro) throw new Error(errorRegistro.message);

    return json({ ok: true, medio: registro, url }, 201);
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};
