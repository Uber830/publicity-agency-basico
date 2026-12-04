import { experimental_AstroContainer as AstroContainer } from "astro/container";

type Componente = Parameters<AstroContainer["renderToString"]>[0];

export type OpcionesRender = {
  /** URL de la petición: la usan `Astro.url` y `Astro.request`. */
  url?: string;
  /** Props del componente. */
  props?: Record<string, unknown>;
  /** Contenido de los slots. */
  slots?: Record<string, unknown>;
};

/**
 * Renderiza un componente o una página con la API de contenedores de Astro
 * y devuelve el HTML generado. No necesita navegador ni servidor.
 */
export async function renderizar(
  componente: Componente,
  opciones: OpcionesRender = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(componente, {
    request: new Request(opciones.url ?? "http://localhost/"),
    props: opciones.props,
    slots: opciones.slots,
  });
}
