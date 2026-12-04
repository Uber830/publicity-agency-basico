/**
 * Arnés de QA del panel de administración.
 *
 * Supabase está en pausa, así que no hay forma de iniciar sesión de verdad.
 * Este script intercepta las llamadas a /api/admin/* y siembra una sesión
 * falsa en localStorage para poder revisar visualmente las vistas internas
 * del panel (resumen, productos, servicios, cotizaciones, medios, ajustes).
 *
 * Uso:  node scripts/qa-admin.mjs
 */
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4322";
const exe =
  process.env.CHROME_BIN ?? "/home/emperador/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const ref = process.env.SUPABASE_REF ?? "ryzjldvqbbdjyehjofow";

const marca = {
  nombre: "Básico",
  claim: "Todo lo que tu marca necesita, impreso con precisión de taller.",
  telefono: "+57 321 317 7200",
  telefonoHref: "+5732131772000",
  whatsapp: "5732131772000",
  whatsappTexto: "321 317 7200",
  email: "basicoagenciama@gmail.com",
  direccion: "Entregas a todo el país",
  direccionCorta: "Colombia",
  horario: "Lunes a viernes, 8:00 a 18:00 · Sábados, 9:00 a 13:00",
  instagram: "https://instagram.com/ba_basico",
  facebook: "https://facebook.com/basico",
};

const productos = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Tarjetas de presentación",
    slug: "tarjetas-de-presentacion",
    category: "impresion",
    price: 12900,
    detail: "Papel 300 g · barniz mate",
    description: "Papel 300 g con barniz mate.",
    image_url: "/img/papeleria.jpg",
    tags: ["tarjetas", "papel"],
    featured: true,
    active: true,
    sort_order: 1,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Lona banner 3 x 1 m",
    slug: "lona-banner",
    category: "gran-formato",
    price: 42000,
    detail: "Vinil 510 g ·术语 eyelets",
    description: "Lona para exterior.",
    image_url: "/img/gran-formato.jpg",
    tags: ["lona", "banner"],
    featured: false,
    active: false,
    sort_order: 9,
  },
];

const servicios = [
  {
    id: "33333333-3333-4333-8333-333333333333",
    slug: "offset",
    index_label: "01 — OFFSET Y DIGITAL",
    title: "Impresión offset y digital",
    summary: "Material editorial y papelería en offset de 4/4 colores.",
    body: "Tiraje ideal",
    chips: ["Tarjetas", "Brochures"],
    checklist: ["Tarjetas", "Brochures"],
    meta: [{ value: "500+", label: "Tiraje ideal" }],
    image_url: "/img/taller.jpg",
    active: true,
    sort_order: 1,
  },
];

const cotizaciones = [
  {
    id: "44444444-4444-4444-8444-444444444444",
    reference: "BAG-2026-0001",
    status: "nueva",
    created_at: new Date(Date.now() - 3600000).toISOString(),
    tipo: "Impresión offset y digital",
    cantidad: "500 unidades",
    fecha: "En 1 semana",
    detalle: "Tarjetas de presentación con barniz selectivo",
    producto: "Tarjetas de presentación",
    adicionales: ["Diseño desde cero", "Muestra física"],
    nombre: "Ana Prueba",
    empresa: "Prueba S.A.",
    email: "ana@prueba.co",
    telefono: "3001234567",
    ciudad: "Bogotá",
    notas: "Necesitamos muestras antes de imprimir.",
    total_estimate: 12900,
    lineas: [
      { name: "Tarjetas de presentación", category: "Impresión", detail: "Papel 300 g", price: 12900, quantity: 1 },
    ],
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    reference: "BAG-2026-0002",
    status: "en_proceso",
    created_at: new Date(Date.now() - 86400000).toISOString(),
    tipo: "Gran formato y rotulación",
    cantidad: "12 banners",
    fecha: "Lo antes posible",
    detalle: "",
    producto: "",
    adicionales: ["Instalación"],
    nombre: "Carlos Demo",
    empresa: "",
    email: "carlos@demo.co",
    telefono: "3112223333",
    ciudad: "Medellín",
    notas: "",
    total_estimate: 504000,
    lineas: [],
  },
];

const medios = [
  {
    id: "66666666-6666-4666-8666-666666666666",
    url: "/img/papeleria.jpg",
    path: "productos/2026-12/tarjetas-dado.jpg",
    alt: "Tarjetas de presentación",
    size_bytes: 184320,
    created_at: new Date().toISOString(),
  },
];

const sesionFalsa = {
  access_token: "token-de-prueba",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: "refresh-de-prueba",
  user: {
    id: "00000000-0000-0000-0000-000000000001",
    aud: "authenticated",
    role: "authenticated",
    email: "admin@basico.co",
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  },
};

const navegador = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const contexto = await navegador.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
await contexto.addInitScript(
  ([clave, sesion]) => {
    window.localStorage.setItem(clave, JSON.stringify(sesion));
  },
  ["sb-" + ref + "-auth-token", sesionFalsa],
);

const pagina = await contexto.newPage();
const errores = [];
pagina.on("console", (mensaje) => {
  if (mensaje.type() === "error") errores.push(mensaje.text());
});
pagina.on("pageerror", (error) => errores.push("PAGEERROR: " + error.message));

await pagina.route("**/api/admin/**", async (ruta) => {
  const url = ruta.request().url();
  if (url.includes("/api/admin/products")) {
    return ruta.fulfill({ json: { ok: true, productos } });
  }
  if (url.includes("/api/admin/services")) {
    return ruta.fulfill({ json: { ok: true, servicios } });
  }
  if (url.includes("/api/admin/quotes")) {
    return ruta.fulfill({ json: { ok: true, cotizaciones, source: "supabase" } });
  }
  if (url.includes("/api/admin/upload")) {
    return ruta.fulfill({ json: { ok: true, medios } });
  }
  if (url.includes("/api/admin/settings")) {
    return ruta.fulfill({ json: { ok: true, marca } });
  }
  return ruta.fulfill({ json: { ok: true } });
});

await pagina.goto(base + "/admin", { waitUntil: "networkidle" });
await pagina.waitForTimeout(1400);

const vistas = ["panel", "productos", "servicios", "cotizaciones", "medios", "ajustes"];
for (const vista of vistas) {
  await pagina.click('#adm-nav a[data-view="' + vista + '"]');
  await pagina.waitForTimeout(450);
  const visibles = await pagina.evaluate(
    (clave) => {
      const secciones = Array.from(document.querySelectorAll(".adm-view"));
      const activa = secciones.filter((s) => !s.hidden);
      return activa.length === 1 && activa[0].hasAttribute("data-view-" + clave);
    },
    vista,
  );
  await pagina.screenshot({ path: "shots/qa-admin-" + vista + ".png" });
  console.log("admin:" + vista + " visible=" + visibles);
}

// Modal de producto
await pagina.click('#adm-nav a[data-view="productos"]');
await pagina.waitForTimeout(300);
await pagina.click("#adm-nuevo-producto");
await pagina.waitForTimeout(500);
await pagina.screenshot({ path: "shots/qa-admin-modal.png" });
const modalAbierto = await pagina.evaluate(() =>
  document.querySelector("#adm-modal")?.classList.contains("is-open"),
);
console.log("modal abierto=" + modalAbierto);

await navegador.close();
console.log("ERRORES: " + JSON.stringify(errores, null, 1));
