/**
 * Cliente de Supabase falso para las pruebas: responde a las consultas que
 * hacen los endpoints sin tocar la red.
 */
export type EstadoCliente = {
  /** El usuario existe en la tabla de administradores. */
  admin: boolean;
  /** Token que se considera válido. */
  tokenValido: string;
  /** Usuario autenticado. */
  usuario: { id: string; email: string } | null;
  /** Filas que devuelve cada tabla. */
  datos: Record<string, unknown[]>;
  /** Slugs de productos que ya existen (para probar el slug único). */
  slugsExistentes: string[];
};

export const estadoCliente: EstadoCliente = {
  admin: false,
  tokenValido: "token-valido",
  usuario: { id: "usuario-1", email: "admin@basico.co" },
  datos: {},
  slugsExistentes: [],
};

/** Vuelve al estado inicial antes de cada prueba. */
export function reiniciarCliente(): void {
  estadoCliente.admin = false;
  estadoCliente.tokenValido = "token-valido";
  estadoCliente.usuario = { id: "usuario-1", email: "admin@basico.co" };
  estadoCliente.datos = {};
  estadoCliente.slugsExistentes = [];
}

type ConsultaFalsa = {
  select: () => ConsultaFalsa;
  eq: (campo: string, valor: unknown) => ConsultaFalsa;
  in: () => ConsultaFalsa;
  order: () => ConsultaFalsa;
  limit: () => ConsultaFalsa;
  update: (cambios: Record<string, unknown>) => ConsultaFalsa;
  delete: () => ConsultaFalsa;
  insert: (fila: Record<string, unknown>) => ConsultaFalsa;
  maybeSingle: () => Promise<{ data: unknown; error: null }>;
  single: () => Promise<{ data: unknown; error: null }>;
  then?: (resolver: (valor: { data: unknown[]; error: null }) => unknown) => Promise<unknown>;
};

export function clienteFalso() {
  function consulta(tabla: string): ConsultaFalsa {
    const fila: Record<string, unknown> = {};
    const filtros: Record<string, unknown> = {};

    const api: ConsultaFalsa = {
      select: () => api,
      eq: (campo, valor) => {
        filtros[campo] = valor;
        return api;
      },
      in: () => api,
      order: () => api,
      limit: () => api,
      update: (cambios) => {
        Object.assign(fila, cambios);
        return api;
      },
      delete: () => api,
      insert: (nueva) => {
        Object.assign(fila, nueva);
        return api;
      },
      maybeSingle: async () => {
        if (tabla === "admins") {
          return {
            data:
              estadoCliente.admin && estadoCliente.usuario
                ? {
                    user_id: estadoCliente.usuario.id,
                    email: estadoCliente.usuario.email,
                  }
                : null,
            error: null,
          };
        }
        const slug = filtros.slug;
        if (typeof slug === "string" && estadoCliente.slugsExistentes.includes(slug)) {
          return { data: { id: "producto-existente", slug }, error: null };
        }
        return { data: null, error: null };
      },
      single: async () => ({
        data: {
          id: "registro-nuevo",
          created_at: "2026-01-01T00:00:00.000Z",
          ...fila,
        },
        error: null,
      }),
    };

    // La consulta se espera con `await`: el objeto se comporta como thenable.
    Object.defineProperty(api, "then", {
      enumerable: false,
      value: (resolver: (valor: { data: unknown[]; error: null }) => unknown) =>
        Promise.resolve(resolver({ data: estadoCliente.datos[tabla] ?? [], error: null })),
    });

    return api;
  }

  return {
    auth: {
      getUser: async (token: string) =>
        token === estadoCliente.tokenValido && estadoCliente.usuario
          ? { data: { user: { ...estadoCliente.usuario } }, error: null }
          : { data: { user: null }, error: { message: "Sesión inválida" } },
    },
    from: (tabla: string) => consulta(tabla),
  };
}
