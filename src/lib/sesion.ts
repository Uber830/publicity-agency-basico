/**
 * Cierre de sesión del panel.
 *
 * "Cerrar sesión" no solo esconde el panel: borra la sesión del navegador y
 * devuelve al usuario al sitio público, que es lo que ve un cliente. Así el
 * flujo del usuario queda cerrado de verdad y no se puede volver al panel con
 * el botón "atrás" del navegador.
 */

/** Lo mínimo de Supabase que hace falta para cerrar la sesión. */
export type ClienteSesion = {
  auth: {
    signOut: () => Promise<unknown>;
  };
} | null;

/**
 * Cierra la sesión y llama a `salir` para abandonar el panel.
 *
 * La salida ocurre aunque `signOut` falle: el usuario nunca debe quedar
 * atrapado en una pantalla que ya no puede usar.
 */
export async function cerrarSesion(cliente: ClienteSesion, salir: () => void): Promise<void> {
  try {
    if (cliente) await cliente.auth.signOut();
  } finally {
    salir();
  }
}
