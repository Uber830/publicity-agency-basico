/**
 * Comportamiento del sitio: menú, revelados, contadores, catálogo,
 * cotización en el carrito y cotizador por pasos.
 * Portado del diseño entregado y adaptado a Astro (rutas reales en vez de
 * enrutado por hash) y con envío al backend vía /api/cotizacion.
 */

const CART_KEY = "basico_cotizacion";

/** Item del carrito en el navegador: no es el mismo tipo que la línea de
 *  cotización que viaja a la API. */
type ItemCarrito = {
  id: string;
  nombre: string;
  categoria: string;
  detalle: string;
  precio: number;
};

let cotizacion: ItemCarrito[] = [];

/* ------------------------------------------------------------------ */
/* Menú móvil                                                        */
/* ------------------------------------------------------------------ */
function menuMovil() {
  const burger = document.querySelector<HTMLButtonElement>(".burger");
  const menu = document.querySelector(".menu");
  const header = document.querySelector(".header");
  if (!burger || !menu) return;

  const cerrar = () => {
    burger.classList.remove("is-open");
    menu.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    header?.classList.remove("is-menu-open");
  };

  burger.addEventListener("click", () => {
    const abierto = menu.classList.toggle("is-open");
    burger.classList.toggle("is-open", abierto);
    burger.setAttribute("aria-expanded", abierto ? "true" : "false");
    document.body.style.overflow = abierto ? "hidden" : "";
    header?.classList.toggle("is-menu-open", abierto);
  });

  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", cerrar));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) cerrar();
  });
}

/* ------------------------------------------------------------------ */
/* Header al hacer scroll                                            */
/* ------------------------------------------------------------------ */
function headerScroll() {
  const header = document.querySelector(".header");
  if (!header) return;
  const update = () => header.classList.toggle("is-stuck", window.scrollY > 12);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

/* ------------------------------------------------------------------ */
/* Revelado al hacer scroll                                          */
/* ------------------------------------------------------------------ */
function reveals() {
  const items = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
  if (!items.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  // Barrido en vez de IntersectionObserver: un scroll rápido nunca deja
  // una sección en opacidad 0 para siempre.
  let queued = false;
  const sweep = () => {
    queued = false;
    const limite = window.innerHeight * 0.95;
    for (const el of items) {
      if (el.classList.contains("is-visible")) continue;
      if (el.getBoundingClientRect().top < limite) el.classList.add("is-visible");
    }
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(sweep);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  sweep();
}

/* ------------------------------------------------------------------ */
/* Contadores                                                        */
/* ------------------------------------------------------------------ */
function formatearNumero(valor: number, decimales: number) {
  return valor.toFixed(decimales).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function contadores() {
  const nums = Array.from(document.querySelectorAll<HTMLElement>("[data-count]"));
  if (!nums.length) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const animar = (el: HTMLElement) => {
    const objetivo = parseFloat(el.dataset.count ?? "0");
    const decimales = el.dataset.decimales === "1" ? 1 : 0;
    const prefijo = el.dataset.prefix ?? "";
    const sufijo = el.dataset.suffix ?? "";
    if (reduced) {
      el.textContent = prefijo + formatearNumero(objetivo, decimales) + sufijo;
      return;
    }
    const inicio = performance.now();
    const dur = 1300;
    const paso = (ts: number) => {
      const p = Math.min((ts - inicio) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefijo + formatearNumero(objetivo * eased, decimales) + sufijo;
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  let queued = false;
  const sweep = () => {
    queued = false;
    for (const el of nums) {
      if (el.dataset.done === "1") continue;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.85 && r.bottom > 0) {
        el.dataset.done = "1";
        animar(el);
      }
    }
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(sweep);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  sweep();
}

/* ------------------------------------------------------------------ */
/* Acordeón                                                          */
/* ------------------------------------------------------------------ */
function acordeon() {
  document.querySelectorAll(".accordion__item").forEach((item) => {
    const btn = item.querySelector<HTMLButtonElement>(".accordion__btn");
    const panel = item.querySelector<HTMLElement>(".accordion__panel");
    if (!btn || !panel) return;
    btn.addEventListener("click", () => {
      const abierto = item.classList.contains("is-open");
      item.parentElement?.querySelectorAll(".accordion__item.is-open").forEach((otro) => {
        if (otro === item) return;
        otro.classList.remove("is-open");
        const p = otro.querySelector<HTMLElement>(".accordion__panel");
        if (p) {
          p.style.height = p.scrollHeight + "px";
          setTimeout(() => {
            p.style.height = "0px";
          }, 320);
        }
      });
      if (!abierto) {
        item.classList.add("is-open");
        panel.style.height = panel.scrollHeight + "px";
        setTimeout(() => {
          panel.style.height = "auto";
        }, 360);
      } else {
        panel.style.height = panel.scrollHeight + "px";
        setTimeout(() => {
          panel.style.height = "0px";
        }, 10);
      }
    });
  });
}
/* ------------------------------------------------------------------ */
/* Cotización (carrito)                                               */
/* ------------------------------------------------------------------ */
function leerCotizacion() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    cotizacion = Array.isArray(parsed) ? parsed : [];
  } catch {
    cotizacion = [];
  }
}

function guardarCotizacion() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cotizacion));
  } catch {
    /* sin almacenamiento: el carrito vive solo en memoria */
  }
}

function toast(mensaje: string) {
  let t = document.querySelector<HTMLElement>(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = mensaje;
  t.classList.add("is-visible");
  window.clearTimeout(Number(t.dataset.timer ?? "0"));
  t.dataset.timer = String(window.setTimeout(() => t?.classList.remove("is-visible"), 2800));
}

function pintarContador() {
  document.querySelectorAll<HTMLElement>("[data-cart-count]").forEach((badge) => {
    badge.textContent = String(cotizacion.length);
    badge.style.display = cotizacion.length ? "grid" : "none";
  });
}

/* El carrito se arma con nodos del DOM, no con innerHTML: los nombres
   vienen del catálogo y no se interpolan como HTML. */
function pintarDrawer() {
  const cuerpo = document.querySelector("[data-cart-body]");
  if (!cuerpo) return;
  cuerpo.textContent = "";

  if (!cotizacion.length) {
    const vacio = document.createElement("div");
    vacio.style.padding = "40px 0";
    vacio.style.textAlign = "center";
    vacio.style.color = "var(--muted)";
    vacio.style.fontFamily = "var(--font-mono)";
    vacio.style.fontSize = ".82rem";
    vacio.append(
      document.createTextNode("Tu cotización está vacía."),
      document.createElement("br"),
      document.createTextNode("Selecciona productos del catálogo."),
    );
    cuerpo.appendChild(vacio);
  } else {
    cotizacion.forEach((item, i) => {
      const fila = document.createElement("div");
      fila.className = "quote-item";

      const info = document.createElement("div");
      const nombre = document.createElement("div");
      nombre.className = "quote-item__name";
      nombre.textContent = item.nombre;
      const meta = document.createElement("div");
      meta.className = "quote-item__meta";
      meta.textContent = item.categoria + " · " + item.detalle;
      info.append(nombre, meta);

      const boton = document.createElement("button");
      boton.className = "quote-item__rm";
      boton.setAttribute("data-remove", String(i));
      boton.setAttribute("aria-label", "Quitar");
      boton.textContent = "×";

      fila.append(info, boton);
      cuerpo.appendChild(fila);
    });
  }

  const cta = document.querySelector("[data-cart-cta]");
  if (cta) {
    cta.textContent = cotizacion.length
      ? "Enviar cotización (" + cotizacion.length + ")"
      : "Enviar cotización";
  }
}

function agregar(linea: ItemCarrito) {
  if (cotizacion.some((i) => i.id === linea.id)) {
    toast("“" + linea.nombre + "” ya está en tu cotización");
    return;
  }
  cotizacion.push(linea);
  guardarCotizacion();
  pintarContador();
  pintarDrawer();
  abrirDrawer();
  toast("“" + linea.nombre + "” agregado a tu cotización");
}

function quitar(indice: number) {
  cotizacion.splice(indice, 1);
  guardarCotizacion();
  pintarContador();
  pintarDrawer();
}

function abrirDrawer() {
  document.querySelector(".drawer")?.classList.add("is-open");
  document.querySelector(".overlay")?.classList.add("is-open");
  document.body.style.overflow = "hidden";
}

function cerrarDrawer() {
  document.querySelector(".drawer")?.classList.remove("is-open");
  document.querySelector(".overlay")?.classList.remove("is-open");
  document.body.style.overflow = "";
}

function volcarCotizacionEnFormulario() {
  const cont = document.querySelector<HTMLTextAreaElement>("[data-cart-summary]");
  if (cont && cotizacion.length && !cont.value.trim()) {
    const texto = cotizacion.map((i) => "• " + i.nombre + " (" + i.detalle + ")").join("\n");
    cont.value = "Solicito cotización de:\n" + texto;
  }
  const resumen = document.querySelector("[data-resumen-lista]");
  if (resumen && cotizacion.length) {
    resumen.textContent = "";
    cotizacion.forEach((i) => {
      const li = document.createElement("div");
      li.className = "summary-row";
      const cat = document.createElement("span");
      cat.textContent = i.categoria;
      const nom = document.createElement("strong");
      nom.textContent = i.nombre;
      li.append(cat, nom);
      resumen.appendChild(li);
    });
  }
}

function carrito() {
  leerCotizacion();
  pintarContador();
  pintarDrawer();
  volcarCotizacionEnFormulario();

  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const add = target.closest<HTMLElement>("[data-add]");
    if (add) {
      e.preventDefault();
      agregar({
        id: add.dataset.add ?? "",
        nombre: add.dataset.name ?? "",
        categoria: add.dataset.category ?? "",
        detalle: add.dataset.detail || "Sin especificar",
        precio: Number(add.dataset.price ?? "0"),
      });
      return;
    }
    const rm = target.closest<HTMLElement>("[data-remove]");
    if (rm) {
      quitar(Number(rm.dataset.remove));
      return;
    }
    if (target.closest("[data-cart-open]")) {
      abrirDrawer();
      return;
    }
    if (target.closest("[data-cart-close]") || target.classList.contains("overlay")) {
      cerrarDrawer();
      return;
    }
    const cta = target.closest("[data-cart-cta]");
    if (cta) {
      if (!cotizacion.length) {
        toast("Agrega al menos un producto desde el catálogo");
        return;
      }
      cerrarDrawer();
      window.location.href = "/contacto#cotizador";
    }
  });
}
/* ------------------------------------------------------------------ */
/* Filtros del catálogo                                               */
/* ------------------------------------------------------------------ */
function filtros() {
  const grid = document.querySelector("[data-grid-productos]");
  if (!grid) return;
  const botones = Array.from(document.querySelectorAll<HTMLElement>("[data-filtro]"));
  const buscador = document.querySelector<HTMLInputElement>("[data-buscar]");
  const contador = document.querySelector("[data-resultados]");
  const ordenar = document.querySelector<HTMLSelectElement>("[data-ordenar]");

  const aplicar = () => {
    const cat = grid.getAttribute("data-cat-activa") || "todos";
    const texto = buscador ? buscador.value.toLowerCase().trim() : "";
    const cards = Array.from(grid.querySelectorAll<HTMLElement>(".product"));
    let visibles = 0;
    for (const card of cards) {
      const coincideCat = cat === "todos" || card.getAttribute("data-categoria") === cat;
      const textoCard = (
        (card.getAttribute("data-nombre") || "") +
        " " +
        (card.getAttribute("data-tags") || "") +
        " " +
        card.textContent
      ).toLowerCase();
      const coincideTxt = !texto || textoCard.indexOf(texto) > -1;
      card.style.display = coincideCat && coincideTxt ? "" : "none";
      if (coincideCat && coincideTxt) visibles++;
    }
    if (contador) {
      contador.textContent = visibles + (visibles === 1 ? " producto" : " productos");
    }
    const vacio = document.querySelector<HTMLElement>("[data-vacio]");
    if (vacio) vacio.style.display = visibles ? "none" : "block";
  };

  const activar = (cat: string) => {
    let encontrado = false;
    for (const boton of botones) {
      if (boton.getAttribute("data-filtro") === cat) {
        boton.classList.add("is-active");
        encontrado = true;
      } else {
        boton.classList.remove("is-active");
      }
    }
    grid.setAttribute("data-cat-activa", encontrado ? cat : "todos");
    aplicar();
  };

  for (const boton of botones) {
    boton.addEventListener("click", () => activar(boton.getAttribute("data-filtro") || "todos"));
  }

  buscador?.addEventListener("input", () => {
    if (buscador.value.trim()) {
      activar("todos");
    } else {
      aplicar();
    }
  });

  ordenar?.addEventListener("change", () => {
    const items = Array.from(grid.querySelectorAll<HTMLElement>(".product"));
    const modo = ordenar.value;
    items.sort((a, b) => {
      const pa = Number(a.getAttribute("data-precio") || "0");
      const pb = Number(b.getAttribute("data-precio") || "0");
      if (modo === "precio-asc") return pa - pb;
      if (modo === "precio-desc") return pb - pa;
      if (modo === "nombre") {
        return (a.getAttribute("data-nombre") || "").localeCompare(
          b.getAttribute("data-nombre") || "",
        );
      }
      return 0;
    });
    for (const item of items) grid.appendChild(item);
    aplicar();
  });

  const hash = window.location.hash.replace("#", "");
  if (hash && hash !== "cotizador") activar(hash);
  else aplicar();
}

/* ------------------------------------------------------------------ */
/* Cotizador por pasos                                                */
/* ------------------------------------------------------------------ */
function wizard() {
  const root = document.querySelector("[data-wizard]");
  if (!root) return;
  const paneles = Array.from(root.querySelectorAll<HTMLElement>(".wizard__panel"));
  const pasos = Array.from(root.querySelectorAll<HTMLElement>(".wizard__step"));
  let actual = 0;

  const pintar = () => {
    paneles.forEach((p, i) => p.classList.toggle("is-active", i === actual));
    pasos.forEach((p, i) => {
      p.classList.toggle("is-active", i === actual);
      p.classList.toggle("is-done", i < actual);
    });
    const prev = root.querySelector<HTMLElement>("[data-wizard-prev]");
    const next = root.querySelector<HTMLElement>("[data-wizard-next]");
    if (prev) prev.style.visibility = actual === 0 ? "hidden" : "visible";
    if (next) {
      next.textContent = actual === paneles.length - 1 ? "Enviar solicitud" : "Continuar";
    }
    const titulo = root.querySelector("[data-wizard-title]");
    const t = paneles[actual]?.getAttribute("data-titulo");
    if (titulo && t) titulo.textContent = t;
  };

  const limpiarError = (wrap: Element | null) => {
    if (!wrap) return;
    wrap.classList.remove("has-error");
    wrap.querySelectorAll('.field__error[data-dinamico="1"]').forEach((el) => el.remove());
  };

  const marcarError = (wrap: Element | null, mensaje: string) => {
    if (!wrap) return;
    wrap.classList.add("has-error");
    const err = document.createElement("div");
    err.className = "field__error";
    err.setAttribute("data-dinamico", "1");
    err.textContent = mensaje;
    err.style.display = "block";
    wrap.appendChild(err);
  };

  const validarPaso = (indice: number) => {
    const panel = paneles[indice];
    const campos = Array.from(
      panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-required]"),
    );
    let ok = true;
    const grupos = new Map<string, { wrap: Element | null; campos: HTMLInputElement[] }>();

    for (const campo of campos) {
      const wrap = campo.closest(".field");
      if (campo.type === "radio" || campo.type === "checkbox") {
        const clave = campo.name || "g" + String(campos.indexOf(campo));
        const grupo = grupos.get(clave) ?? { wrap: campo.closest(".option-list"), campos: [] };
        grupo.campos.push(campo as HTMLInputElement);
        grupos.set(clave, grupo);
        continue;
      }
      limpiarError(wrap);
      if (!campo.value || !campo.value.trim()) {
        ok = false;
        wrap?.classList.add("has-error");
      }
    }

    for (const grupo of grupos.values()) {
      limpiarError(grupo.wrap);
      if (!grupo.campos.some((c) => c.checked)) {
        ok = false;
        marcarError(grupo.wrap, "Selecciona una opción para continuar");
      }
    }
    return ok;
  };

  const resumen = () => {
    const cont = document.querySelector("[data-resumen-lista]");
    if (!cont) return;
    cont.textContent = "";
    const vistos = new Set<string>();
    root.querySelectorAll<HTMLElement>("[data-resumen]").forEach((campo) => {
      const el = campo as HTMLInputElement;
      let valor = "";
      if (el.type === "radio") {
        if (vistos.has(el.name)) return;
        vistos.add(el.name);
        const elegido = root.querySelector<HTMLInputElement>(
          'input[name="' + el.name + '"]:checked',
        );
        valor = elegido ? elegido.value : "";
      } else {
        valor = el.value;
      }
      if (!valor) return;
      const fila = document.createElement("div");
      fila.className = "summary-row";
      const etiqueta = document.createElement("span");
      etiqueta.textContent = el.getAttribute("data-resumen") ?? "";
      const dato = document.createElement("strong");
      dato.textContent = valor;
      fila.append(etiqueta, dato);
      cont.appendChild(fila);
    });
  };

  const recoger = () => {
    const valor = (id: string) =>
      (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";
    const tipo = root.querySelector<HTMLInputElement>('input[name="tipo"]:checked');
    const adicionales = Array.from(
      root.querySelectorAll<HTMLElement>("[data-adicional].is-checked"),
    ).map((chip) => chip.textContent?.trim() ?? "");
    return {
      tipo: tipo?.value ?? "",
      cantidad: valor("w-cantidad"),
      fecha: valor("w-fecha"),
      detalle: valor("w-detalle"),
      producto: valor("w-producto"),
      adicionales,
      nombre: valor("w-nombre"),
      empresa: valor("w-empresa"),
      email: valor("w-email"),
      telefono: valor("w-tel"),
      ciudad: valor("w-ciudad"),
      notas: valor("w-nota"),
      lineas: cotizacion.map((c) => ({
        product_id: c.id,
        name: c.nombre,
        category: c.categoria,
        detail: c.detalle,
        price: c.precio,
        quantity: 1,
      })),
    };
  };

  root.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;
    const next = target.closest("[data-wizard-next]");
    const prev = target.closest("[data-wizard-prev]");

    if (prev && actual > 0) {
      actual--;
      pintar();
      return;
    }

    if (!next) return;
    if (!validarPaso(actual)) {
      toast("Completa los campos obligatorios");
      return;
    }

    if (actual < paneles.length - 1) {
      actual++;
      pintar();
      return;
    }

    // Último paso: enviar.
    resumen();
    const boton = next as HTMLButtonElement;
    boton.disabled = true;
    boton.textContent = "Enviando…";

    try {
      const respuesta = await fetch("/api/cotizacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recoger()),
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(cuerpo?.error ?? "No pudimos registrar tu solicitud");
      }
      mostrarGracias(cuerpo?.referencia ?? "");
    } catch (error) {
      toast((error as Error).message || "No pudimos registrar tu solicitud");
      boton.disabled = false;
      boton.textContent = "Enviar solicitud";
    }
  });

  root.querySelectorAll<HTMLInputElement>(".option input").forEach((opcion) => {
    opcion.addEventListener("change", () => {
      const lista = opcion.closest(".option-list");
      lista?.querySelectorAll(".option").forEach((item) => item.classList.remove("is-checked"));
      opcion.closest(".option")?.classList.add("is-checked");
      limpiarError(lista);
    });
  });

  pintar();
}

function mostrarGracias(referencia: string) {
  const root = document.querySelector("[data-wizard]");
  const gracias = document.querySelector("#gracias");
  if (!root || !gracias) return;
  (root as HTMLElement).style.display = "none";
  gracias.classList.add("is-visible");
  const ref = gracias.querySelector("[data-referencia]");
  if (ref) ref.textContent = referencia;
  gracias.scrollIntoView({ behavior: "smooth", block: "center" });
  toast("Solicitud registrada. Te contactamos en menos de 24 horas.");
}

/* ------------------------------------------------------------------ */
/* Chips de adicionales del cotizador                                 */
/* ------------------------------------------------------------------ */
function chipsAdicionales() {
  document.querySelectorAll<HTMLElement>("[data-adicional]").forEach((chip) => {
    const alternar = () => {
      const activo = chip.classList.toggle("is-checked");
      chip.setAttribute("aria-pressed", activo ? "true" : "false");
    };
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", alternar);
    chip.addEventListener("keydown", (evento) => {
      const teclado = evento as KeyboardEvent;
      if (teclado.key === "Enter" || teclado.key === " ") {
        teclado.preventDefault();
        alternar();
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/* Tema claro / oscuro                                                */
/* ------------------------------------------------------------------ */
function tema() {
  const aplicar = (valor: string) => {
    document.documentElement.dataset.theme = valor;
    try {
      localStorage.setItem("basico_tema", valor === "dark" ? "oscuro" : "claro");
    } catch {
      /* sin almacenamiento: el tema solo dura esta visita */
    }
    document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((boton) => {
      boton.setAttribute("aria-pressed", valor === "dark" ? "true" : "false");
      boton.setAttribute(
        "aria-label",
        valor === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro",
      );
    });
  };

  const actual = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((boton) => {
    boton.setAttribute("aria-pressed", actual === "dark" ? "true" : "false");
    boton.addEventListener("click", () => {
      const oscuro = document.documentElement.dataset.theme === "dark";
      aplicar(oscuro ? "light" : "dark");
    });
  });

  // Si el visitante no elige nada, seguimos la preferencia del sistema.
  const consulta = window.matchMedia("(prefers-color-scheme: dark)");
  consulta.addEventListener("change", (evento) => {
    let guardado = "";
    try {
      guardado = localStorage.getItem("basico_tema") ?? "";
    } catch {
      guardado = "";
    }
    if (guardado) return;
    aplicar(evento.matches ? "dark" : "light");
  });
}

/* ------------------------------------------------------------------ */
/* Galería de imágenes del producto                                   */
/* ------------------------------------------------------------------ */
function galerias() {
  document.querySelectorAll<HTMLElement>("[data-gallery-thumbs]").forEach((miniaturas) => {
    const tarjeta = miniaturas.closest(".product");
    const principal = tarjeta?.querySelector<HTMLImageElement>("[data-gallery-main]");
    if (!principal) return;
    miniaturas.querySelectorAll<HTMLImageElement>("[data-gallery-thumb]").forEach((mini) => {
      mini.addEventListener("click", () => {
        const url = mini.getAttribute("data-gallery-thumb");
        if (!url) return;
        principal.src = url;
        miniaturas
          .querySelectorAll(".product__thumb")
          .forEach((otro) => otro.classList.remove("is-active"));
        mini.classList.add("is-active");
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Carrusel del hero                                                  */
/* ------------------------------------------------------------------ */
function carrusel() {
  document.querySelectorAll<HTMLElement>("[data-carousel]").forEach((root) => {
    const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-carousel-slide]"));
    const puntos = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-carousel-dot]"));
    if (slides.length < 2) return;

    const intervalo = Number(root.dataset.interval ?? "5000") || 5000;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let actual = 0;
    let temporizador = 0;

    const mostrar = (indice: number) => {
      actual = (indice + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const activo = i === actual;
        slide.classList.toggle("is-active", activo);
        slide.setAttribute("aria-hidden", activo ? "false" : "true");
      });
      puntos.forEach((punto, i) => {
        const activo = i === actual;
        punto.classList.toggle("is-active", activo);
        punto.setAttribute("aria-current", activo ? "true" : "false");
      });
    };

    const detener = () => {
      window.clearInterval(temporizador);
      temporizador = 0;
    };
    const iniciar = () => {
      detener();
      // Sin avance automático si el visitante pidió menos movimiento o la
      // pestaña está en segundo plano.
      if (reducido || document.hidden) return;
      temporizador = window.setInterval(() => mostrar(actual + 1), intervalo);
    };
    const ir = (indice: number) => {
      mostrar(indice);
      iniciar(); // reinicia la cuenta: no salta justo después de un clic
    };

    root.querySelector("[data-carousel-prev]")?.addEventListener("click", () => ir(actual - 1));
    root.querySelector("[data-carousel-next]")?.addEventListener("click", () => ir(actual + 1));
    puntos.forEach((punto, i) => punto.addEventListener("click", () => ir(i)));

    root.addEventListener("keydown", (evento) => {
      const teclado = evento as KeyboardEvent;
      if (teclado.key === "ArrowLeft") {
        teclado.preventDefault();
        ir(actual - 1);
      }
      if (teclado.key === "ArrowRight") {
        teclado.preventDefault();
        ir(actual + 1);
      }
    });

    // Pausa con el cursor o el foco encima, y con la pestaña oculta.
    root.addEventListener("pointerenter", detener);
    root.addEventListener("pointerleave", iniciar);
    root.addEventListener("focusin", detener);
    root.addEventListener("focusout", (evento) => {
      const destino = (evento as FocusEvent).relatedTarget as Node | null;
      if (!root.contains(destino)) iniciar();
    });
    document.addEventListener("visibilitychange", () => (document.hidden ? detener() : iniciar()));

    // Deslizar en táctil: el scroll vertical sigue siendo del navegador.
    let inicioX: number | null = null;
    root.addEventListener("pointerdown", (evento) => {
      inicioX = (evento as PointerEvent).clientX;
    });
    root.addEventListener("pointercancel", () => {
      inicioX = null;
    });
    root.addEventListener("pointerup", (evento) => {
      if (inicioX === null) return;
      const delta = (evento as PointerEvent).clientX - inicioX;
      inicioX = null;
      if (Math.abs(delta) < 40) return;
      ir(delta < 0 ? actual + 1 : actual - 1);
    });

    mostrar(0);
    iniciar();
  });
}

/* ------------------------------------------------------------------ */
/* Volver arriba                                                      */
/* ------------------------------------------------------------------ */
function toTop() {
  const btn = document.querySelector<HTMLElement>(".to-top");
  if (!btn) return;
  window.addEventListener(
    "scroll",
    () => {
      btn.classList.toggle("is-visible", window.scrollY > 600);
    },
    { passive: true },
  );
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* ------------------------------------------------------------------ */
/* Scroll suave para anclas internas                                 */
/* ------------------------------------------------------------------ */
function scrollSuave() {
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href") ?? "";
    if (id === "#" || id.length < 2) return;
    const destino = document.querySelector(id);
    if (!destino) return;
    e.preventDefault();
    const top = destino.getBoundingClientRect().top + window.scrollY - 95;
    window.scrollTo({ top, behavior: "smooth" });
  });
}

/* ------------------------------------------------------------------ */
/* Init                                                               */
/* ------------------------------------------------------------------ */
function init() {
  menuMovil();
  headerScroll();
  reveals();
  contadores();
  acordeon();
  carrito();
  filtros();
  wizard();
  chipsAdicionales();
  galerias();
  carrusel();
  tema();
  toTop();
  scrollSuave();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
