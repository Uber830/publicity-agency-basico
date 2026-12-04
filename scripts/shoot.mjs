/**
 * Captura de pantallas de todas las vistas para revisarlas.
 * Uso:  node scripts/shoot.mjs   (con el servidor corriendo en el puerto BASE)
 */
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4322";
const exe =
  process.env.CHROME_BIN ??
  "/home/emperador/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const vistas = [
  { name: "home", url: "/" },
  { name: "servicios", url: "/servicios" },
  { name: "catalogo", url: "/catalogo" },
  { name: "nosotros", url: "/nosotros" },
  { name: "contacto", url: "/contacto" },
  { name: "admin", url: "/admin" },
  { name: "home-mobile", url: "/", w: 390, h: 844 },
  { name: "servicios-mobile", url: "/servicios", w: 390, h: 844 },
  { name: "catalogo-mobile", url: "/catalogo", w: 390, h: 844 },
  { name: "contacto-mobile", url: "/contacto", w: 390, h: 844 },
  { name: "admin-mobile", url: "/admin", w: 390, h: 844 },
];

const navegador = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const errores = [];
let problemas = 0;

for (const vista of vistas) {
  const contexto = await navegador.newContext({
    viewport: { width: vista.w ?? 1440, height: vista.h ?? 900 },
    deviceScaleFactor: 2,
  });
  const pagina = await contexto.newPage();
  pagina.on("console", (mensaje) => {
    if (mensaje.type() === "error") errores.push(vista.name + ": " + mensaje.text());
  });
  pagina.on("pageerror", (error) => errores.push(vista.name + " PAGEERROR: " + error.message));

  const respuesta = await pagina.goto(base + vista.url, { waitUntil: "networkidle" });
  if (!respuesta || respuesta.status() >= 400) {
    errores.push(vista.name + ": HTTP " + (respuesta ? respuesta.status() : "sin respuesta"));
  }
  await pagina.waitForTimeout(700);

  // Barrido rápido hasta el final y vuelta: comprueba que nada queda invisible.
  await pagina.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, document.body.scrollHeight);
  });
  await pagina.waitForTimeout(1500);
  await pagina.evaluate(() => window.scrollTo(0, 0));
  await pagina.waitForTimeout(900);

  const ocultos = await pagina.evaluate(
    () =>
      Array.from(document.querySelectorAll(".reveal")).filter(
        (elemento) => getComputedStyle(elemento).opacity !== "1",
      ).length,
  );
  if (ocultos > 0) problemas += ocultos;

  const desborde = await pagina.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  if (desborde) errores.push(vista.name + ": hay desbordamiento horizontal");

  await pagina.screenshot({ path: "shots/" + vista.name + ".png", fullPage: true });
  console.log(vista.name + "  ocultos=" + ocultos + "  desborde=" + desborde);
  await contexto.close();
}

await navegador.close();
console.log("ERRORES: " + JSON.stringify(errores, null, 1));
console.log("elementos .reveal sin mostrar: " + problemas);
