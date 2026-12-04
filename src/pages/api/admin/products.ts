import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin";
import { productSchema, flattenIssues } from "../../../lib/validation";
import { serverClient } from "../../../lib/supabase";
import { slugify } from "../../../lib/slug";
import { json } from "../../../lib/http";

export const prerender = false;

async function slugUnico(
  client: ReturnType<typeof serverClient>,
  base: string,
  ignorarId?: string,
): Promise<string> {
  const raiz = base || "producto";
  let candidato = raiz;
  let intento = 1;
  for (;;) {
    const { data } = await client
      .from("products")
      .select("id")
      .eq("slug", candidato)
      .maybeSingle();
    if (!data || data.id === ignorarId) return candidato;
    intento += 1;
    candidato = raiz + "-" + intento;
  }
}

export const GET: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  try {
    const { data, error } = await serverClient()
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return json({ ok: true, productos: data ?? [] });
  } catch (error) {
    return json(
      { ok: false, error: "No pudimos leer el catálogo: " + (error as Error).message },
      503,
    );
  }
};

export const POST: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json({ ok: false, error: "Revisa el formulario del producto", fieldErrors }, 422);
  }

  try {
    const client = serverClient();
    const slug = await slugUnico(client, parsed.data.slug ?? slugify(parsed.data.name));
    const { data, error } = await client
      .from("products")
      .insert({ ...parsed.data, slug })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return json({ ok: true, producto: data }, 201);
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const cuerpo = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!cuerpo || typeof cuerpo.id !== "string") {
    return json({ ok: false, error: "Falta el identificador del producto" }, 400);
  }
  const id = cuerpo.id;
  delete cuerpo.id;

  const parsed = productSchema.partial().safeParse(cuerpo);
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json({ ok: false, error: "Revisa el formulario del producto", fieldErrors }, 422);
  }

  try {
    const client = serverClient();
    const cambios: Record<string, unknown> = { ...parsed.data };
    if (typeof cambios.slug === "string" && cambios.slug) {
      cambios.slug = await slugUnico(client, cambios.slug, id);
    }
    const { data, error } = await client
      .from("products")
      .update(cambios)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return json({ ok: true, producto: data });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  if (!id) return json({ ok: false, error: "Falta el identificador del producto" }, 400);

  try {
    const { error } = await serverClient().from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return json({ ok: true });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};
