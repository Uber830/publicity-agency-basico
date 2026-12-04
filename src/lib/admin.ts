import { serverClient } from "./supabase";

export type AdminSession = { userId: string; email: string };

export type AdminCheck =
  | { ok: true; session: AdminSession }
  | { ok: false; status: number; error: string };

/**
 * Valida el token de Supabase Auth que envía el panel y comprueba que el
 * usuario esté en la tabla de administradores. La secret key solo se usa
 * aquí, en el servidor.
 */
export async function requireAdmin(request: Request): Promise<AdminCheck> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { ok: false, status: 401, error: "Inicia sesión para continuar" };
  }

  try {
    const client = serverClient();
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) {
      return { ok: false, status: 401, error: "La sesión expiró. Vuelve a entrar." };
    }

    const { data: admin, error: adminError } = await client
      .from("admins")
      .select("user_id, email")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (adminError) {
      return { ok: false, status: 500, error: adminError.message };
    }
    if (!admin) {
      return {
        ok: false,
        status: 403,
        error: "Esta cuenta no tiene permisos de administración",
      };
    }

    return {
      ok: true,
      session: { userId: data.user.id, email: admin.email ?? data.user.email ?? "" },
    };
  } catch (error) {
    return {
      ok: false,
      status: 503,
      error: "No pudimos validar la sesión: " + (error as Error).message,
    };
  }
}
