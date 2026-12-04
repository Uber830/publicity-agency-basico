import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin";
import { brandSchema, flattenIssues } from "../../../lib/validation";
import { serverClient } from "../../../lib/supabase";
import { seedBrand } from "../../../data/seed";
import { json } from "../../../lib/http";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  try {
    const { data, error } = await serverClient()
      .from("site_settings")
      .select("value")
      .eq("key", "brand")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return json({ ok: true, marca: data?.value ?? seedBrand });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};

export const PATCH: APIRoute = async ({ request }) => {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ ok: false, error: check.error }, check.status);

  const parsed = brandSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const { fieldErrors } = flattenIssues(parsed.error);
    return json({ ok: false, error: "Revisa los datos de la empresa", fieldErrors }, 422);
  }

  try {
    const client = serverClient();
    const { data: actual } = await client
      .from("site_settings")
      .select("value")
      .eq("key", "brand")
      .maybeSingle();

    const marca = { ...seedBrand, ...(actual?.value ?? {}), ...parsed.data };
    const { data, error } = await client
      .from("site_settings")
      .upsert({ key: "brand", value: marca }, { onConflict: "key" })
      .select("value")
      .single();
    if (error) throw new Error(error.message);

    return json({ ok: true, marca: data.value });
  } catch (error) {
    return json({ ok: false, error: (error as Error).message }, 503);
  }
};
