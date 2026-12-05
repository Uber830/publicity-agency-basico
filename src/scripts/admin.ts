/**
 * Panel de administración de Básico.
 *
 * La sesión la maneja Supabase Auth en el navegador; las operaciones de
 * escritura pasan por la API del servidor (/api/admin/*), que valida la
 * sesión y los datos con zod antes de escribir en la base de datos.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalizeBrand } from "../lib/brand";
import { cerrarSesion } from "../lib/sesion";
import type { AdminState, Brand, MediaAsset, ProductRow, Quote, ServiceRow } from "../types";

const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.PUBLIC_SUPABASE_ANON_KEY ?? "";

const estado: AdminState = {
  productos: [],
  servicios: [],
  cotizaciones: [],
  medios: [],
  marca: normalizeBrand(null),
};

const VISTAS = ["panel", "productos", "servicios", "cotizaciones", "medios", "ajustes"] as const;
type Vista = (typeof VISTAS)[number];

const TITULOS: Record<Vista, { titulo: string; sub: string }> = {
  panel: { titulo: "Resumen", sub: "Estado general de los recursos del sitio." },
  productos: { titulo: "Productos", sub: "Alta, edición y baja del catálogo." },
  servicios: { titulo: "Servicios", sub: "Textos y listas de las líneas de negocio." },
  cotizaciones: { titulo: "Cotizaciones", sub: "Solicitudes recibidas desde el cotizador." },
  medios: { titulo: "Imágenes", sub: "Imágenes disponibles para el catálogo." },
  ajustes: { titulo: "Ajustes", sub: "Datos de contacto de la empresa." },
};

const CATEGORIAS = [
  { slug: "impresion", label: "Impresión" },
  { slug: "gran-formato", label: "Gran formato" },
  { slug: "pop", label: "POP y displays" },
  { slug: "promocionales", label: "Promocionales" },
  { slug: "empaques", label: "Empaques" },
  { slug: "corporativo", label: "Marca y corporativo" },
];

const ESTADOS = [
  { valor: "nueva", texto: "Nueva" },
  { valor: "en_proceso", texto: "En proceso" },
  { valor: "cotizada", texto: "Cotizada" },
  { valor: "descartada", texto: "Descartada" },
];

const cliente: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;

const pesos = new Intl.NumberFormat("es-CO");
const fechaCorta = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });

/* ------------------------------------------------------------------ */
/* Utilidades                                                         */
/* ------------------------------------------------------------------ */
function $<T extends Element = HTMLElement>(selector: string): T | null {
  return document.querySelector<T>(selector);
}
function $$<T extends Element = HTMLElement>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}
function crear<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  clase?: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}
function valor(id: string): string {
  const campo = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
  return campo ? campo.value.trim() : "";
}
function marcado(id: string): boolean {
  const campo = document.getElementById(id) as HTMLInputElement | null;
  return campo ? campo.checked : false;
}
const NS_SVG = "http://www.w3.org/2000/svg";

const ICONO_EDITAR = ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"];
const ICONO_BORRAR = ["M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"];

/** Icono SVG construido con nodos del DOM, sin HTML interpolado. */
function svgIcono(dibujos: string[]): SVGElement {
  const svg = document.createElementNS(NS_SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  for (const trazo of dibujos) {
    const nodo = document.createElementNS(NS_SVG, "path");
    nodo.setAttribute("d", trazo);
    svg.append(nodo);
  }
  return svg;
}

/** Convierte markup constante en nodos del DOM. Nunca interpola datos. */
function aFragmento(markup: string): DocumentFragment {
  const doc = new DOMParser().parseFromString(markup, "text/html");
  const fragmento = document.createDocumentFragment();
  for (const nodo of Array.from(doc.body.childNodes)) {
    fragmento.append(document.importNode(nodo, true));
  }
  return fragmento;
}

let temporizador: number | undefined;
function toast(mensaje: string): void {
  const caja = $("#adm-toast");
  if (!caja) return;
  caja.textContent = mensaje;
  caja.classList.add("is-visible");
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => caja.classList.remove("is-visible"), 3400);
}

function marcarEstado(texto: string, alerta = false): void {
  const caja = $("#adm-state");
  if (!caja) return;
  caja.classList.toggle("is-dirty", alerta);
  const textoCaja = caja.querySelector("span");
  if (textoCaja) textoCaja.textContent = texto;
}

/* ------------------------------------------------------------------ */
/* Sesión                                                            */
/* ------------------------------------------------------------------ */
async function token(): Promise<string> {
  if (!cliente) throw new Error("El acceso no está configurado en este entorno");
  const { data } = await cliente.auth.getSession();
  const sesion = data.session;
  if (!sesion) throw new Error("Tu sesión expiró. Vuelve a entrar.");
  return sesion.access_token;
}

async function api<T>(
  ruta: string,
  opciones: { method?: string; body?: unknown; form?: FormData } = {},
): Promise<T> {
  const cabeceras: Record<string, string> = { Authorization: "Bearer " + (await token()) };
  let cuerpo: BodyInit | undefined;
  if (opciones.form) {
    cuerpo = opciones.form;
  } else if (opciones.body !== undefined) {
    cabeceras["Content-Type"] = "application/json";
    cuerpo = JSON.stringify(opciones.body);
  }

  const respuesta = await fetch(ruta, {
    method: opciones.method ?? "GET",
    headers: cabeceras,
    body: cuerpo,
  });
  const datos = (await respuesta.json().catch(() => ({}))) as { ok?: boolean; error?: string } & T;
  if (!respuesta.ok || datos.ok === false) {
    throw new Error(datos.error ?? "No pudimos completar la operación");
  }
  return datos;
}

async function iniciarSesion(evento: Event): Promise<void> {
  evento.preventDefault();
  const mensaje = $("#adm-login-error");
  if (mensaje) mensaje.textContent = "";
  if (!cliente) {
    if (mensaje) {
      mensaje.textContent = "Faltan las credenciales de acceso en la configuración del sitio";
    }
    return;
  }

  const email = valor("adm-email");
  const clave = valor("adm-password");
  if (!email || !clave) return;

  const { error } = await cliente.auth.signInWithPassword({ email, password: clave });
  if (error) {
    if (mensaje) mensaje.textContent = "Correo o contraseña incorrectos.";
    return;
  }
  await abrirPanel();
}

/**
 * Cierra la sesión del administrador y lo devuelve al sitio público.
 *
 * La sesión se borra del navegador y el usuario sale del panel hacia la
 * portada, que es lo que ve un cliente: el flujo queda cerrado, sin dejar la
 * puerta abierta al panel.
 */
async function salirDelPanel(): Promise<void> {
  const boton = $("#adm-salir") as HTMLButtonElement | null;
  if (boton) {
    boton.disabled = true;
    boton.textContent = "Cerrando sesión…";
  }
  const clave = document.getElementById("adm-password") as HTMLInputElement | null;
  if (clave) clave.value = "";
  await cerrarSesion(cliente, () => window.location.assign("/"));
}

async function abrirPanel(): Promise<void> {
  const login = $("#adm-login");
  const app = $("#adm-app");
  if (login) login.style.display = "none";
  if (app) app.hidden = false;
  await cargarDatos();
}

/* ------------------------------------------------------------------ */
/* Datos                                                             */
/* ------------------------------------------------------------------ */
async function cargarDatos(): Promise<void> {
  marcarEstado("Cargando…", true);
  try {
    const [productos, servicios, cotizaciones, medios, ajustes] = await Promise.all([
      api<{ productos: ProductRow[] }>("/api/admin/products"),
      api<{ servicios: ServiceRow[] }>("/api/admin/services"),
      api<{ cotizaciones: Quote[]; source: string }>("/api/admin/quotes"),
      api<{ medios: MediaAsset[] }>("/api/admin/upload"),
      api<{ marca: Partial<Brand> }>("/api/admin/settings"),
    ]);

    estado.productos = productos.productos ?? [];
    estado.servicios = servicios.servicios ?? [];
    estado.cotizaciones = cotizaciones.cotizaciones ?? [];
    estado.medios = medios.medios ?? [];
    estado.marca = normalizeBrand(ajustes.marca);

    pintarTodo();
    marcarEstado("Todo guardado");
  } catch (error) {
    marcarEstado("Sin conexión", true);
    toast((error as Error).message);
  }
}

function pintarTodo(): void {
  pintarKpis();
  pintarProductos();
  pintarServicios();
  pintarCotizaciones();
  pintarMedios();
  pintarAjustes();
  pintarUltimas();
}

function pintarKpis(): void {
  const activos = estado.productos.filter((producto) => producto.active).length;
  const pendientes = estado.productos.filter((producto) => !producto.active).length;
  const nuevas = estado.cotizaciones.filter((cotizacion) => cotizacion.status === "nueva").length;

  const valores: Record<string, number> = {
    "kpi-productos": estado.productos.length,
    "kpi-servicios": estado.servicios.length,
    "kpi-cotizaciones": estado.cotizaciones.length,
    "kpi-pendientes": pendientes,
  };
  for (const [clave, numero] of Object.entries(valores)) {
    const celda = document.querySelector("[data-" + clave + "]");
    if (celda) celda.textContent = String(numero);
  }

  const contadores: Record<string, number> = {
    "count-productos": estado.productos.length,
    "count-servicios": estado.servicios.length,
    "count-cotizaciones": nuevas,
    "count-medios": estado.medios.length,
  };
  for (const [clave, numero] of Object.entries(contadores)) {
    const celda = document.querySelector("[data-" + clave + "]");
    if (celda) celda.textContent = String(numero);
  }

  const nota = document.querySelector("[data-kpi-productos-nota]");
  if (nota) nota.textContent = activos + " activos en el catálogo";
}

function pintarProductos(): void {
  const cuerpo = $("#adm-tabla-productos");
  if (!cuerpo) return;

  const filtro = $<HTMLSelectElement>("#adm-filtro-categoria");
  if (filtro && filtro.options.length !== CATEGORIAS.length) {
    filtro.textContent = "";
    const todas = crear("option", undefined, "Todas las categorías");
    todas.value = "";
    filtro.append(todas);
    for (const categoria of CATEGORIAS) {
      const opcion = crear("option", undefined, categoria.label);
      opcion.value = categoria.slug;
      filtro.append(opcion);
    }
  }

  const busqueda = valor("adm-buscar-producto").toLowerCase();
  const categoria = filtro ? filtro.value : "";
  const lista = estado.productos.filter((producto) => {
    if (categoria && producto.category !== categoria) return false;
    if (!busqueda) return true;
    const texto = (
      producto.name +
      " " +
      producto.detail +
      " " +
      producto.tags.join(" ")
    ).toLowerCase();
    return texto.includes(busqueda);
  });

  const conteo = $("#adm-conteo-productos");
  if (conteo) conteo.textContent = lista.length + " de " + estado.productos.length + " productos";

  cuerpo.textContent = "";
  if (!lista.length) {
    const fila = crear("tr");
    const celda = crear("td", "adm-mono", "No hay productos que coincidan con el filtro");
    celda.colSpan = 5;
    fila.append(celda);
    cuerpo.append(fila);
    return;
  }

  for (const producto of lista) {
    const fila = crear("tr");

    const celdaProducto = crear("td");
    const caja = crear("div");
    caja.style.display = "flex";
    caja.style.gap = "12px";
    caja.style.alignItems = "center";
    const imagen = crear("img", "adm-thumb");
    imagen.src = producto.image_url || "/img/papeleria.jpg";
    imagen.alt = producto.name;
    imagen.loading = "lazy";
    const textos = crear("div");
    textos.append(crear("div", "adm-name", producto.name));
    textos.append(crear("div", "adm-mono", producto.detail || producto.slug));
    caja.append(imagen, textos);
    celdaProducto.append(caja);

    const celdaCategoria = crear("td");
    celdaCategoria.append(
      crear("span", "adm-badge adm-badge--cat", etiquetaCategoria(producto.category)),
    );

    const celdaPrecio = crear("td", "adm-mono", "$ " + pesos.format(producto.price));

    const celdaEstado = crear("td");
    celdaEstado.append(
      crear(
        "span",
        producto.active ? "adm-badge adm-badge--on" : "adm-badge adm-badge--off",
        producto.active ? "Activo" : "Pausado",
      ),
    );

    const celdaAcciones = crear("td");
    const acciones = crear("div", "adm-actions");
    const editar = crear("button", "adm-iconbtn");
    editar.type = "button";
    editar.title = "Editar";
    editar.setAttribute("data-editar-producto", producto.id);
    editar.append(svgIcono(ICONO_EDITAR));
    const borrar = crear("button", "adm-iconbtn is-danger");
    borrar.type = "button";
    borrar.title = "Eliminar";
    borrar.setAttribute("data-borrar-producto", producto.id);
    borrar.append(svgIcono(ICONO_BORRAR));
    acciones.append(editar, borrar);
    celdaAcciones.append(acciones);

    fila.append(celdaProducto, celdaCategoria, celdaPrecio, celdaEstado, celdaAcciones);
    cuerpo.append(fila);
  }
}

function etiquetaCategoria(slug: string): string {
  const encontrada = CATEGORIAS.find((categoria) => categoria.slug === slug);
  return encontrada ? encontrada.label : slug;
}

function pintarServicios(): void {
  const lista = $("#adm-lista-servicios");
  if (!lista) return;
  lista.textContent = "";

  if (!estado.servicios.length) {
    lista.append(crear("p", "adm-mono", "Todavía no hay servicios registrados."));
    return;
  }

  for (const servicio of estado.servicios) {
    const fila = crear("div", "adm-list__row");
    const textos = crear("div");
    textos.append(crear("h3", undefined, servicio.title));
    textos.append(crear("p", undefined, servicio.summary));
    const insignia = crear(
      "span",
      servicio.active ? "adm-badge adm-badge--on" : "adm-badge adm-badge--off",
      servicio.active ? "Activo" : "Pausado",
    );
    insignia.style.marginLeft = "10px";
    textos.append(insignia);

    const acciones = crear("div", "adm-actions");
    const editar = crear("button", "adm-btn adm-btn--sm", "Editar");
    editar.type = "button";
    editar.setAttribute("data-editar-servicio", servicio.id);
    const borrar = crear("button", "adm-btn adm-btn--sm adm-btn--danger", "Eliminar");
    borrar.type = "button";
    borrar.setAttribute("data-borrar-servicio", servicio.id);
    acciones.append(editar, borrar);

    fila.append(textos, acciones);
    lista.append(fila);
  }
}

function pintarCotizaciones(): void {
  const cuerpo = $("#adm-tabla-cotizaciones");
  if (!cuerpo) return;

  const filtro = valor("adm-filtro-estado");
  const lista = estado.cotizaciones.filter((cotizacion) => !filtro || cotizacion.status === filtro);

  const conteo = $("#adm-conteo-cotizaciones");
  if (conteo) {
    conteo.textContent = lista.length + " de " + estado.cotizaciones.length + " cotizaciones";
  }

  cuerpo.textContent = "";
  if (!lista.length) {
    const fila = crear("tr");
    const celda = crear("td", "adm-mono", "No hay cotizaciones por ahora");
    celda.colSpan = 6;
    fila.append(celda);
    cuerpo.append(fila);
    return;
  }

  for (const cotizacion of lista) {
    const fila = crear("tr");

    const celdaRef = crear("td");
    celdaRef.append(crear("div", "adm-name", cotizacion.reference));
    celdaRef.append(crear("div", "adm-mono", "$ " + pesos.format(cotizacion.total_estimate || 0)));

    const celdaCliente = crear("td");
    celdaCliente.append(crear("div", "adm-name", cotizacion.nombre));
    celdaCliente.append(crear("div", "adm-mono", cotizacion.empresa || cotizacion.email));

    const celdaTrabajo = crear("td");
    celdaTrabajo.append(crear("div", undefined, cotizacion.tipo));
    celdaTrabajo.append(crear("div", "adm-mono", cotizacion.cantidad));

    const celdaFecha = crear("td", "adm-mono", fechaCorta.format(new Date(cotizacion.created_at)));

    const celdaEstado = crear("td");
    const selector = crear("select", "adm-select");
    for (const opcion of ESTADOS) {
      const item = crear("option", undefined, opcion.texto);
      item.value = opcion.valor;
      if (opcion.valor === cotizacion.status) item.selected = true;
      selector.append(item);
    }
    selector.setAttribute("data-estado-cotizacion", cotizacion.id);
    celdaEstado.append(selector);

    const celdaAcciones = crear("td");
    const acciones = crear("div", "adm-actions");
    const ver = crear("button", "adm-btn adm-btn--sm", "Ver");
    ver.type = "button";
    ver.setAttribute("data-ver-cotizacion", cotizacion.id);
    acciones.append(ver);
    celdaAcciones.append(acciones);

    fila.append(celdaRef, celdaCliente, celdaTrabajo, celdaFecha, celdaEstado, celdaAcciones);
    cuerpo.append(fila);
  }
}

function pintarMedios(): void {
  const lista = $("#adm-lista-medios");
  if (!lista) return;
  lista.textContent = "";

  if (!estado.medios.length) {
    lista.append(crear("p", "adm-mono", "Todavía no hay imágenes subidas."));
    return;
  }

  for (const medio of estado.medios) {
    const fila = crear("div", "adm-list__row");
    const imagen = crear("img", "adm-thumb");
    imagen.src = medio.url;
    imagen.alt = medio.alt || medio.path;
    imagen.loading = "lazy";
    const textos = crear("div");
    textos.append(crear("h3", undefined, medio.alt || medio.path.split("/").pop() || medio.path));
    textos.append(crear("p", undefined, medio.path));
    const acciones = crear("div", "adm-actions");
    const copiar = crear("button", "adm-btn adm-btn--sm", "Copiar URL");
    copiar.type = "button";
    copiar.setAttribute("data-copiar", medio.url);
    acciones.append(copiar);
    fila.append(imagen, textos, acciones);
    lista.append(fila);
  }
}

function pintarAjustes(): void {
  $$("[data-ajuste]").forEach((campo) => {
    const clave = campo.getAttribute("data-ajuste");
    if (!clave) return;
    (campo as HTMLInputElement).value = estado.marca[clave as keyof Brand] ?? "";
  });
}

function pintarUltimas(): void {
  const lista = $("#adm-ultimas");
  if (!lista) return;
  lista.textContent = "";

  const recientes = estado.cotizaciones.slice(0, 5);
  if (!recientes.length) {
    lista.append(crear("p", "adm-mono", "Aún no llegan cotizaciones."));
    return;
  }

  for (const cotizacion of recientes) {
    const fila = crear("div", "adm-list__row");
    const textos = crear("div");
    textos.append(crear("h3", undefined, cotizacion.reference + " · " + cotizacion.nombre));
    textos.append(
      crear(
        "p",
        undefined,
        cotizacion.tipo + " · " + cotizacion.cantidad + " · " + cotizacion.email,
      ),
    );
    const insignia = crear(
      "span",
      cotizacion.status === "nueva" ? "adm-badge adm-badge--cat" : "adm-badge adm-badge--off",
      (ESTADOS.find((e) => e.valor === cotizacion.status) ?? { texto: cotizacion.status }).texto,
    );
    insignia.style.marginLeft = "10px";
    textos.append(insignia);
    fila.append(textos);
    lista.append(fila);
  }
}

/* ------------------------------------------------------------------ */
/* Modal                                                             */
/* ------------------------------------------------------------------ */
let accionModal: { tipo: "producto" | "servicio" | "lectura"; id?: string } = {
  tipo: "producto",
};

function abrirModal(titulo: string, contenido: Node, guardable: boolean): void {
  const modal = $("#adm-modal");
  const cuerpo = $("#adm-modal-body");
  const tituloCaja = $("#adm-modal-titulo");
  const boton = $("#adm-modal-guardar");
  if (!modal || !cuerpo) return;
  if (tituloCaja) tituloCaja.textContent = titulo;
  cuerpo.textContent = "";
  cuerpo.append(contenido);
  if (boton) boton.hidden = !guardable;
  modal.classList.add("is-open");
}

function cerrarModal(): void {
  $("#adm-modal")?.classList.remove("is-open");
  accionModal = { tipo: "producto" };
}

const FORM_PRODUCTO = [
  '<div class="adm-field"><label for="f-name">Nombre</label><input id="f-name" type="text" placeholder="Tarjetas de presentación" /></div>',
  '<div class="adm-field--row">',
  '<div class="adm-field"><label for="f-category">Categoría</label><select id="f-category"></select></div>',
  '<div class="adm-field"><label for="f-price">Precio base</label><input id="f-price" type="number" min="0" step="100" /></div>',
  "</div>",
  '<div class="adm-field"><label for="f-detail">Detalle corto</label><input id="f-detail" type="text" placeholder="Papel 300 g · barniz mate" /></div>',
  '<div class="adm-field"><label for="f-description">Descripción</label><textarea id="f-description" placeholder="Detalle que se muestra en la ficha"></textarea></div>',
  '<div class="adm-field"><label for="f-images">Imágenes (una URL por línea)</label>',
  '<textarea id="f-images" placeholder="/img/papeleria.jpg"></textarea>',
  "<small>La primera es la imagen principal de la ficha.</small>",
  '<div id="f-preview" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"></div>',
  '<button class="adm-btn adm-btn--ghost adm-btn--sm" type="button" id="f-subir" style="margin-top:10px">Subir imagen</button>',
  '<input id="f-archivo" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml" hidden /></div>',
  '<div class="adm-field"><label for="f-tags">Etiquetas (separadas por coma)</label><input id="f-tags" type="text" /></div>',
  '<div class="adm-field--row" style="grid-template-columns:2fr 1fr 1fr">',
  '<div class="adm-field"><label for="f-sort">Orden</label><input id="f-sort" type="number" min="0" /></div>',
  '<div class="adm-field"><label for="f-featured">¿Destacado?</label><input id="f-featured" type="checkbox" /></div>',
  '<div class="adm-field"><label for="f-active">¿Activo?</label><input id="f-active" type="checkbox" /></div>',
  "</div>",
].join("");

const FORM_SERVICIO = [
  '<div class="adm-field"><label for="f-title">Título</label><input id="f-title" type="text" placeholder="Impresión offset y digital" /></div>',
  '<div class="adm-field"><label for="f-index">Encabezado</label><input id="f-index" type="text" placeholder="01 — OFFSET Y DIGITAL" /></div>',
  '<div class="adm-field"><label for="f-summary">Resumen</label><textarea id="f-summary"></textarea></div>',
  '<div class="adm-field"><label for="f-body">Cuerpo</label><textarea id="f-body"></textarea></div>',
  '<div class="adm-field"><label for="f-chips">Incluye (uno por línea)</label><textarea id="f-chips"></textarea></div>',
  '<div class="adm-field"><label for="f-checklist">Puntos de la ficha (uno por línea)</label><textarea id="f-checklist"></textarea></div>',
  '<div class="adm-field"><label for="f-meta">Datos clave (valor | etiqueta, uno por línea)</label><textarea id="f-meta"></textarea></div>',
  '<div class="adm-field"><label for="f-image">Imagen</label><input id="f-image" type="text" placeholder="/img/taller.jpg" /></div>',
  '<div class="adm-field--row">',
  '<div class="adm-field"><label for="f-sort">Orden</label><input id="f-sort" type="number" min="0" /></div>',
  '<div class="adm-field"><label for="f-active">¿Activo?</label><input id="f-active" type="checkbox" /></div>',
  "</div>",
].join("");

function abrirModalProducto(producto?: ProductRow): void {
  abrirModal(producto ? "Editar producto" : "Nuevo producto", aFragmento(FORM_PRODUCTO), true);
  accionModal = { tipo: "producto", id: producto?.id };

  const selector = $<HTMLSelectElement>("#f-category");
  if (selector) {
    selector.textContent = "";
    for (const categoria of CATEGORIAS) {
      const opcion = crear("option", undefined, categoria.label);
      opcion.value = categoria.slug;
      selector.append(opcion);
    }
  }

  const nombre = document.getElementById("f-name") as HTMLInputElement | null;
  const categoria = document.getElementById("f-category") as HTMLSelectElement | null;
  const precio = document.getElementById("f-price") as HTMLInputElement | null;
  const detalle = document.getElementById("f-detail") as HTMLInputElement | null;
  const descripcion = document.getElementById("f-description") as HTMLTextAreaElement | null;
  const imagenes = document.getElementById("f-images") as HTMLTextAreaElement | null;
  const etiquetas = document.getElementById("f-tags") as HTMLInputElement | null;
  const orden = document.getElementById("f-sort") as HTMLInputElement | null;
  const destacado = document.getElementById("f-featured") as HTMLInputElement | null;
  const activo = document.getElementById("f-active") as HTMLInputElement | null;

  if (nombre) nombre.value = producto?.name ?? "";
  if (categoria) categoria.value = producto?.category ?? CATEGORIAS[0].slug;
  if (precio) precio.value = String(producto?.price ?? 0);
  if (detalle) detalle.value = producto?.detail ?? "";
  if (descripcion) descripcion.value = producto?.description ?? "";
  const lista = producto?.images?.length ? producto.images : [producto?.image_url ?? ""];
  if (imagenes) imagenes.value = lista.filter(Boolean).join("\n");
  if (etiquetas) etiquetas.value = (producto?.tags ?? []).join(", ");
  if (orden) orden.value = String(producto?.sort_order ?? estado.productos.length + 1);
  if (destacado) destacado.checked = Boolean(producto?.featured);
  if (activo) activo.checked = producto ? Boolean(producto.active) : true;

  pintarPreview(lista.filter(Boolean));

  $("#f-subir")?.addEventListener("click", () => $("#f-archivo")?.click());
  $("#f-archivo")?.addEventListener("change", (evento) => {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo) return;
    void subirDesdeModal(archivo);
  });
  imagenes?.addEventListener("blur", () => {
    pintarPreview(
      (imagenes.value ?? "")
        .split("\n")
        .map((linea) => linea.trim())
        .filter(Boolean),
    );
  });
}

function pintarPreview(urls: string[]): void {
  const caja = $("#f-preview");
  if (!caja) return;
  caja.textContent = "";
  for (const url of urls) {
    const imagen = crear("img", "adm-thumb");
    imagen.src = url;
    imagen.alt = "Vista previa";
    imagen.style.width = "96px";
    imagen.style.height = "70px";
    caja.append(imagen);
  }
}

async function subirDesdeModal(archivo: File): Promise<void> {
  const boton = $("#f-subir") as HTMLButtonElement | null;
  if (boton) {
    boton.disabled = true;
    boton.textContent = "Subiendo…";
  }
  try {
    const form = new FormData();
    form.append("archivo", archivo);
    form.append("nombre", archivo.name.replace(/\.[^.]+$/, ""));
    form.append("alt", "");
    const datos = await api<{ medio: MediaAsset }>("/api/admin/upload", { method: "POST", form });
    const campo = document.getElementById("f-images") as HTMLTextAreaElement | null;
    if (campo) {
      const actuales = campo.value
        .split("\n")
        .map((linea) => linea.trim())
        .filter(Boolean);
      if (!actuales.includes(datos.medio.url)) actuales.push(datos.medio.url);
      campo.value = actuales.join("\n");
    }
    pintarPreview([datos.medio.url]);
    toast("Imagen subida");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  } finally {
    if (boton) {
      boton.disabled = false;
      boton.textContent = "Subir imagen";
    }
  }
}

function abrirModalServicio(servicio?: ServiceRow): void {
  abrirModal(servicio ? "Editar servicio" : "Nuevo servicio", aFragmento(FORM_SERVICIO), true);
  accionModal = { tipo: "servicio", id: servicio?.id };

  const titulo = document.getElementById("f-title") as HTMLInputElement | null;
  const indice = document.getElementById("f-index") as HTMLInputElement | null;
  const resumen = document.getElementById("f-summary") as HTMLTextAreaElement | null;
  const cuerpo = document.getElementById("f-body") as HTMLTextAreaElement | null;
  const chips = document.getElementById("f-chips") as HTMLTextAreaElement | null;
  const checklist = document.getElementById("f-checklist") as HTMLTextAreaElement | null;
  const meta = document.getElementById("f-meta") as HTMLTextAreaElement | null;
  const imagen = document.getElementById("f-image") as HTMLInputElement | null;
  const orden = document.getElementById("f-sort") as HTMLInputElement | null;
  const activo = document.getElementById("f-active") as HTMLInputElement | null;

  if (titulo) titulo.value = servicio?.title ?? "";
  if (indice) indice.value = servicio?.index_label ?? "";
  if (resumen) resumen.value = servicio?.summary ?? "";
  if (cuerpo) cuerpo.value = servicio?.body ?? "";
  if (chips) chips.value = (servicio?.chips ?? []).join("\n");
  if (checklist) checklist.value = (servicio?.checklist ?? []).join("\n");
  if (meta) {
    meta.value = (servicio?.meta ?? []).map((item) => item.value + " | " + item.label).join("\n");
  }
  if (imagen) imagen.value = servicio?.image_url ?? "";
  if (orden) orden.value = String(servicio?.sort_order ?? estado.servicios.length + 1);
  if (activo) activo.checked = servicio ? Boolean(servicio.active) : true;
}

function verCotizacion(cotizacion: Quote): void {
  const detalle = crear("div", "adm-detalle");

  /** Párrafo con etiqueta en negrita: el texto siempre entra por textContent. */
  const parrafo = (etiqueta: string, texto: string): HTMLElement => {
    const linea = crear("p");
    linea.append(crear("b", undefined, etiqueta));
    linea.append(document.createTextNode(" " + texto));
    return linea;
  };

  detalle.append(parrafo("Referencia:", cotizacion.reference));
  detalle.append(
    parrafo(
      "Cliente:",
      cotizacion.nombre + (cotizacion.empresa ? " (" + cotizacion.empresa + ")" : ""),
    ),
  );
  detalle.append(
    parrafo(
      "Contacto:",
      [cotizacion.email, cotizacion.telefono, cotizacion.ciudad].filter(Boolean).join(" · "),
    ),
  );
  detalle.append(
    parrafo("Trabajo:", cotizacion.tipo + " · " + cotizacion.cantidad + " · " + cotizacion.fecha),
  );
  if (cotizacion.detalle) detalle.append(crear("p", undefined, cotizacion.detalle));
  if (cotizacion.adicionales.length) {
    detalle.append(parrafo("Adicionales:", cotizacion.adicionales.join(", ")));
  }
  if (cotizacion.lineas.length) {
    const lista = crear("ul");
    for (const linea of cotizacion.lineas) {
      lista.append(
        crear(
          "li",
          undefined,
          linea.name + " · " + linea.quantity + " × $" + pesos.format(linea.price),
        ),
      );
    }
    detalle.append(lista);
  }
  if (cotizacion.notas) detalle.append(parrafo("Notas:", cotizacion.notas));

  abrirModal("Cotización " + cotizacion.reference, detalle, false);
  accionModal = { tipo: "lectura" };
}

async function guardarModal(): Promise<void> {
  const boton = $<HTMLButtonElement>("#adm-modal-guardar");
  if (boton) {
    boton.disabled = true;
    boton.textContent = "Guardando…";
  }

  try {
    if (accionModal.tipo === "producto") {
      const cuerpo = {
        name: valor("f-name"),
        category: valor("f-category"),
        price: Number(valor("f-price")) || 0,
        detail: valor("f-detail"),
        description: valor("f-description"),
        images: valor("f-images")
          .split("\n")
          .map((linea) => linea.trim())
          .filter(Boolean),
        image_url:
          valor("f-images")
            .split("\n")
            .map((linea) => linea.trim())
            .filter(Boolean)[0] ?? "",
        tags: valor("f-tags")
          .split(",")
          .map((etiqueta) => etiqueta.trim())
          .filter(Boolean),
        featured: marcado("f-featured"),
        active: marcado("f-active"),
        sort_order: Number(valor("f-sort")) || 0,
      };
      if (accionModal.id) {
        await api("/api/admin/products", {
          method: "PATCH",
          body: { id: accionModal.id, ...cuerpo },
        });
      } else {
        await api("/api/admin/products", { method: "POST", body: cuerpo });
      }
    } else if (accionModal.tipo === "servicio") {
      const cuerpo = {
        title: valor("f-title"),
        index_label: valor("f-index"),
        summary: valor("f-summary"),
        body: valor("f-body"),
        chips: valor("f-chips")
          .split("\n")
          .map((chip) => chip.trim())
          .filter(Boolean),
        checklist: valor("f-checklist")
          .split("\n")
          .map((punto) => punto.trim())
          .filter(Boolean),
        meta: valor("f-meta")
          .split("\n")
          .map((linea) => linea.split("|"))
          .map((partes) => ({ value: (partes[0] ?? "").trim(), label: (partes[1] ?? "").trim() }))
          .filter((item) => item.value || item.label),
        image_url: valor("f-image"),
        active: marcado("f-active"),
        sort_order: Number(valor("f-sort")) || 0,
      };
      if (accionModal.id) {
        await api("/api/admin/services", {
          method: "PATCH",
          body: { id: accionModal.id, ...cuerpo },
        });
      } else {
        await api("/api/admin/services", { method: "POST", body: cuerpo });
      }
    } else {
      cerrarModal();
      return;
    }

    cerrarModal();
    toast("Cambios guardados");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  } finally {
    if (boton) {
      boton.disabled = false;
      boton.textContent = "Guardar cambios";
    }
  }
}

/* ------------------------------------------------------------------ */
/* Acciones                                                          */
/* ------------------------------------------------------------------ */
async function eliminarProducto(id: string): Promise<void> {
  const producto = estado.productos.find((item) => item.id === id);
  if (!producto) return;
  if (!window.confirm("¿Eliminar el producto " + producto.name + "?")) return;
  try {
    await api("/api/admin/products?id=" + encodeURIComponent(id), { method: "DELETE" });
    toast("Producto eliminado");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  }
}

async function eliminarServicio(id: string): Promise<void> {
  const servicio = estado.servicios.find((item) => item.id === id);
  if (!servicio) return;
  if (!window.confirm("¿Eliminar el servicio " + servicio.title + "?")) return;
  try {
    await api("/api/admin/services?id=" + encodeURIComponent(id), { method: "DELETE" });
    toast("Servicio eliminado");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  }
}

async function cambiarEstadoCotizacion(id: string, status: string): Promise<void> {
  try {
    await api("/api/admin/quotes", { method: "PATCH", body: { id, status } });
    toast("Estado actualizado");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  }
}

async function guardarMarca(): Promise<void> {
  const cuerpo: Record<string, string> = {};
  $$("[data-ajuste]").forEach((campo) => {
    const clave = campo.getAttribute("data-ajuste");
    if (clave) cuerpo[clave] = (campo as HTMLInputElement).value.trim();
  });
  try {
    await api("/api/admin/settings", { method: "PATCH", body: cuerpo });
    toast("Datos de la empresa actualizados");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  }
}

async function subirMedio(evento: Event): Promise<void> {
  evento.preventDefault();
  const entrada = document.getElementById("adm-archivo") as HTMLInputElement | null;
  const archivoReal = entrada?.files?.[0];
  if (!archivoReal) {
    toast("Selecciona una imagen");
    return;
  }
  try {
    const form = new FormData();
    form.append("archivo", archivoReal);
    form.append("nombre", valor("adm-medio-nombre") || archivoReal.name.replace(/\.[^.]+$/, ""));
    form.append("alt", valor("adm-medio-alt"));
    await api("/api/admin/upload", { method: "POST", form });
    toast("Imagen subida");
    if (entrada) entrada.value = "";
    document.getElementById("adm-medio-nombre")?.setAttribute("value", "");
    await cargarDatos();
  } catch (error) {
    toast((error as Error).message);
  }
}

/* ------------------------------------------------------------------ */
/* Navegación                                                        */
/* ------------------------------------------------------------------ */
function irA(vista: string): void {
  const clave = (VISTAS as readonly string[]).includes(vista) ? (vista as Vista) : "panel";
  $$(".adm-view").forEach((seccion) => {
    const nombre = VISTAS.find((item) => seccion.hasAttribute("data-view-" + item));
    seccion.hidden = nombre !== clave;
  });
  $$("#adm-nav a[data-view]").forEach((enlace) => {
    enlace.classList.toggle("is-active", enlace.getAttribute("data-view") === clave);
  });
  const titulo = $("#adm-title");
  const sub = $("#adm-subtitle");
  if (titulo) titulo.textContent = TITULOS[clave].titulo;
  if (sub) sub.textContent = TITULOS[clave].sub;
}

/* ------------------------------------------------------------------ */
/* Eventos                                                           */
/* ------------------------------------------------------------------ */
function registrarEventos(): void {
  $("#adm-login-form")?.addEventListener("submit", (evento) => {
    void iniciarSesion(evento);
  });
  $("#adm-salir")?.addEventListener("click", () => {
    void salirDelPanel();
  });
  $("#adm-recargar")?.addEventListener("click", () => {
    void cargarDatos();
  });

  $$("#adm-nav a[data-view]").forEach((enlace) => {
    enlace.addEventListener("click", (evento) => {
      evento.preventDefault();
      irA(enlace.getAttribute("data-view") ?? "panel");
    });
  });

  $$("[data-ir]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const vista = boton.getAttribute("data-ir") ?? "panel";
      irA(vista);
      if (boton.getAttribute("data-nuevo") === "1") abrirModalProducto();
    });
  });

  $("#adm-nuevo-producto")?.addEventListener("click", () => abrirModalProducto());
  $("#adm-nuevo-servicio")?.addEventListener("click", () => abrirModalServicio());
  $("#adm-buscar-producto")?.addEventListener("input", () => pintarProductos());
  $("#adm-filtro-categoria")?.addEventListener("change", () => pintarProductos());
  $("#adm-filtro-estado")?.addEventListener("change", () => pintarCotizaciones());
  $("#adm-guardar-marca")?.addEventListener("click", () => {
    void guardarMarca();
  });
  $("#adm-form-medio")?.addEventListener("submit", (evento) => {
    void subirMedio(evento);
  });

  $$("[data-cerrar-modal]").forEach((boton) => {
    boton.addEventListener("click", () => cerrarModal());
  });
  $("#adm-modal-guardar")?.addEventListener("click", () => {
    void guardarModal();
  });

  document.addEventListener("click", (evento) => {
    const objetivo = evento.target as HTMLElement;
    const editarProducto = objetivo.closest("[data-editar-producto]");
    if (editarProducto) {
      const id = editarProducto.getAttribute("data-editar-producto") ?? "";
      const producto = estado.productos.find((item) => item.id === id);
      if (producto) abrirModalProducto(producto);
      return;
    }
    const borrarProducto = objetivo.closest("[data-borrar-producto]");
    if (borrarProducto) {
      void eliminarProducto(borrarProducto.getAttribute("data-borrar-producto") ?? "");
      return;
    }
    const editarServicio = objetivo.closest("[data-editar-servicio]");
    if (editarServicio) {
      const id = editarServicio.getAttribute("data-editar-servicio") ?? "";
      const servicio = estado.servicios.find((item) => item.id === id);
      if (servicio) abrirModalServicio(servicio);
      return;
    }
    const borrarServicio = objetivo.closest("[data-borrar-servicio]");
    if (borrarServicio) {
      void eliminarServicio(borrarServicio.getAttribute("data-borrar-servicio") ?? "");
      return;
    }
    const ver = objetivo.closest("[data-ver-cotizacion]");
    if (ver) {
      const id = ver.getAttribute("data-ver-cotizacion") ?? "";
      const cotizacion = estado.cotizaciones.find((item) => item.id === id);
      if (cotizacion) verCotizacion(cotizacion);
      return;
    }
    const copiar = objetivo.closest("[data-copiar]");
    if (copiar) {
      const url = copiar.getAttribute("data-copiar") ?? "";
      void navigator.clipboard
        .writeText(url)
        .then(() => toast("URL copiada"))
        .catch(() => toast(url));
      return;
    }
    const estadoCotizacion = objetivo.closest(
      "[data-estado-cotizacion]",
    ) as HTMLSelectElement | null;
    if (estadoCotizacion) {
      void cambiarEstadoCotizacion(
        estadoCotizacion.getAttribute("data-estado-cotizacion") ?? "",
        estadoCotizacion.value,
      );
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") cerrarModal();
  });
}

async function iniciar(): Promise<void> {
  registrarEventos();
  if (!cliente) {
    const mensaje = $("#adm-login-error");
    if (mensaje) {
      mensaje.textContent = "Faltan las credenciales de acceso en la configuración del sitio";
    }
    return;
  }
  const { data } = await cliente.auth.getSession();
  if (data.session) await abrirPanel();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    void iniciar();
  });
} else {
  void iniciar();
}
