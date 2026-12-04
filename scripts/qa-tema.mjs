/**
 * QA del tema claro/oscuro y de la galería de imágenes del producto.
 *
 * Uso:  node scripts/qa-tema.mjs
 */
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4322";
const exe =
  process.env.CHROME_BIN ?? "/home/emperador/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const navegador = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const contexto = await navegador.newContext({
  viewport: { width: 1440, height: 950 },
  deviceScaleFactor: 1,
});
const pagina = await contexto.newPage();
const errores = [];
pagina.on("console", (mensaje) => {
  if (mensaje.type() === "error") errores.push(mensaje.text());
});
pagina.on("pageerror", (error) => errores.push("PAGEERROR: " + error.message));

// --- Tema ---------------------------------------------------------------
await pagina.goto(base + "/", { waitUntil: "networkidle" });
await pagina.waitForTimeout(700);

const inicial = await pagina.evaluate(() => ({
  tema: document.documentElement.dataset.theme ?? "(sin tema)",
  guardado: localStorage.getItem("basico_tema"),
}));
console.log("· tema inicial:", JSON.stringify(inicial));

await pagina.click("[data-theme-toggle]");
await pagina.waitForTimeout(400);
const despues = await pagina.evaluate(() => ({
  tema: document.documentElement.dataset.theme ?? "(sin tema)",
  guardado: localStorage.getItem("basico_tema"),
  fondo: getComputedStyle(document.body).backgroundColor,
  texto: getComputedStyle(document.body).color,
}));
console.log("· tras alternar:", JSON.stringify(despues));

await pagina.screenshot({ path: "shots/qa-tema-oscuro.png" });

// El tema debe sobrevivir a la navegación
await pagina.goto(base + "/catalogo", { waitUntil: "networkidle" });
await pagina.waitForTimeout(600);
const persistido = await pagina.evaluate(() => document.documentElement.dataset.theme);
console.log("· tema tras navegar:", persistido);
await pagina.screenshot({ path: "shots/qa-tema-oscuro-catalogo.png" });

// Volver a claro
await pagina.click("[data-theme-toggle]");
await pagina.waitForTimeout(300);
const claro = await pagina.evaluate(() => document.documentElement.dataset.theme);
console.log("· vuelve a claro:", claro);

// --- Galería de imágenes -------------------------------------------------
const antes = await pagina.evaluate(() => {
  const tarjeta = document.querySelector(".product");
  return {
    principal: tarjeta?.querySelector("[data-gallery-main]")?.getAttribute("src") ?? "",
    miniaturas: tarjeta?.querySelectorAll("[data-gallery-thumb]").length ?? 0,
  };
});
await pagina.click(".product .product__thumb:nth-child(2)");
await pagina.waitForTimeout(400);
const despuesGaleria = await pagina.evaluate(() => {
  const tarjeta = document.querySelector(".product");
  return {
    principal: tarjeta?.querySelector("[data-gallery-main]")?.getAttribute("src") ?? "",
    activa: tarjeta?.querySelector(".product__thumb.is-active")?.getAttribute("src") ?? "",
  };
});
console.log("· galería antes:", JSON.stringify(antes));
console.log("· galería después:", JSON.stringify(despuesGaleria));
await pagina.screenshot({ path: "shots/qa-galeria.png" });

await navegador.close();
console.log("ERRORES: " + JSON.stringify(errores, null, 1));
