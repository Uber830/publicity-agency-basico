import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin";
import { serviceSchema, flattenIssues } from "../../../lib/validation";
import { serverClient } from "../../../lib/supabase";
import { slugify } from "../../../lib/slug";
import { json } from "../../../lib/http";

export const prerender = false;

async function slugUnico(
  client: ReturnType<typeof serverClient>,
  base: string,
  ignorarId?: string,
): Promise<string> {
  const raiz = base || "servicio";
  let candidato = raiz;
  let intento = 1;
  for (;;) {
    const { data } = await client
      .from("services")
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
      .from("services")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return json({ ok: true, servicios: data ?? [] });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const POST: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const parsed = serviceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json({ ok: false, error: "Revisa el formulario del servicio", fieldErrors }, 422);
  }

  try {
    const client = serverClient();
    const slug = await slugUnico(client, parsed.data.slug ?? slugify(parsed.data.title));
    const { data, error } = await client
      .from("services")
      .insert({ ...parsed.data, slug })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return json({ ok: true, servicio: data }, 201);
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const cuerpo = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!cuerpo || typeof cuerpo.id !== "string") {
    return json({ ok: false, error: "Falta el identificador del servicio" }, 400);
  }
  const id = cuerpo.id;
  delete cuerpo.id;

  const parsed = serviceSchema.partial().safeParse(cuerpo);
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json({ ok: false, error: "Revisa el formulario del servicio", fieldErrors }, 422);
  }

  try {
    const client = serverClient();
    const cambios: Record<string, unknown> = { ...parsed.data };
    if (typeof cambios.slug === "string" && cambios.slug) {
      cambios.slug = await slugUnico(client, cambios.slug, id);
    }
    const { data, error } = await client
      .from("services")
      .update(cambios)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return json({ ok: true, servicio: data });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  if (!id) return json({ ok: false, error: "Falta el identificador del servicio" }, 400);

  try {
    const { error } = await serverClient().from("services").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return json({ ok: true });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};
