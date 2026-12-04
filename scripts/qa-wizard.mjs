/**
 * QA del cotizador y del carrito.
 *
 * Recorre los cuatro pasos del formulario de /contacto, comprueba que los
 * chips de adicionales se puedan marcar, envía la cotización y verifica que
 * la web muestre la referencia. También comprueba el carrito del catálogo.
 *
 * Uso:  node scripts/qa-wizard.mjs
 */
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4322";
const exe =
  process.env.CHROME_BIN ?? "/home/emperador/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const navegador = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const contexto = await navegador.newContext({ viewport: { width: 1440, height: 950 } });
const pagina = await contexto.newPage();
const errores = [];
pagina.on("console", (mensaje) => {
  if (mensaje.type() === "error") errores.push(mensaje.text());
});
pagina.on("pageerror", (error) => errores.push("PAGEERROR: " + error.message));

const paso = (texto) => console.log("· " + texto);

// --- Carrito del catálogo -------------------------------------------------
await pagina.goto(base + "/catalogo", { waitUntil: "networkidle" });
await pagina.waitForTimeout(600);
await pagina.click("[data-add]");
await pagina.waitForTimeout(600);
const drawerAbierto = await pagina.evaluate(() =>
  document.querySelector(".drawer")?.classList.contains("is-open"),
);
const lineasCarrito = await pagina.evaluate(
  () => document.querySelectorAll("[data-cart-body] .quote-item").length,
);
paso("carrito: drawer=" + drawerAbierto + " lineas=" + lineasCarrito);
await pagina.screenshot({ path: "shots/qa-carrito.png" });
await pagina.click("[data-cart-close]");
await pagina.waitForTimeout(400);

// --- Cotizador en cuatro pasos --------------------------------------------
await pagina.goto(base + "/contacto", { waitUntil: "networkidle" });
await pagina.waitForTimeout(600);
await pagina.evaluate(() => document.querySelector("[data-wizard]")?.scrollIntoView());
await pagina.waitForTimeout(700);

// Paso 1: tipo, cantidad y fecha
await pagina.check('input[name="tipo"][value="Impresión offset y digital"]');
await pagina.fill("#w-cantidad", "500 unidades");
await pagina.selectOption("#w-fecha", "En 1 semana");
await pagina.click("[data-wizard-next]");
await pagina.waitForTimeout(500);

// Paso 2: detalle y adicionales
await pagina.fill("#w-detalle", "Tarjetas de presentación con barniz selectivo");
await pagina.click("[data-adicional]:nth-of-type(1)");
await pagina.click("[data-adicional]:nth-of-type(3)");
await pagina.waitForTimeout(200);
const chipsMarcados = await pagina.evaluate(
  () => document.querySelectorAll("[data-adicional].is-checked").length,
);
const chipsConEstado = await pagina.evaluate(() =>
  Array.from(document.querySelectorAll("[data-adicional]")).map((chip) => ({
    texto: chip.textContent?.trim(),
    presionado: chip.getAttribute("aria-pressed"),
  })),
);
paso("chips marcados=" + chipsMarcados + " " + JSON.stringify(chipsConEstado));
await pagina.screenshot({ path: "shots/qa-wizard-paso2.png" });
await pagina.click("[data-wizard-next]");
await pagina.waitForTimeout(500);

// Paso 3: datos
await pagina.fill("#w-nombre", "Ana Prueba");
await pagina.fill("#w-empresa", "Prueba S.A.");
await pagina.fill("#w-email", "ana@prueba.co");
await pagina.fill("#w-tel", "3001234567");
await pagina.fill("#w-ciudad", "Bogotá");
await pagina.click("[data-wizard-next]");
await pagina.waitForTimeout(500);
const resumenVisible = await pagina.evaluate(
  () => document.querySelectorAll("[data-resumen-lista] .summary-row").length,
);
paso("resumen filas=" + resumenVisible);
await pagina.screenshot({ path: "shots/qa-wizard-paso4.png" });

// Paso 4: envío
await pagina.click("[data-wizard-next]");
await pagina.waitForTimeout(1800);
const resultado = await pagina.evaluate(() => {
  const gracias = document.querySelector("#gracias");
  const referencia = gracias?.querySelector("[data-referencia]")?.textContent?.trim();
  return {
    visible: gracias?.classList.contains("is-visible"),
    referencia,
    ocultoWizard:
      getComputedStyle(document.querySelector("[data-wizard]")).display === "none",
  };
});
paso("gracias=" + JSON.stringify(resultado));
await pagina.screenshot({ path: "shots/qa-wizard-gracias.png" });

await navegador.close();
console.log("ERRORES: " + JSON.stringify(errores, null, 1));
