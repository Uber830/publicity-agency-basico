/**
 * Capturas de revisión: tamaño ventana para poder inspeccionar a simple vista.
 * Uso:  node scripts/review.mjs
 */
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4322";
const exe =
  process.env.CHROME_BIN ?? "/home/emperador/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const tomas = [
  { name: "r-home", url: "/", y: 0 },
  { name: "r-home-2", url: "/", y: 1400 },
  { name: "r-home-3", url: "/", y: 3400 },
  { name: "r-servicios", url: "/servicios", y: 900 },
  { name: "r-catalogo", url: "/catalogo", y: 700 },
  { name: "r-nosotros", url: "/nosotros", y: 800 },
  { name: "r-contacto", url: "/contacto", y: 600 },
  { name: "r-contacto-wizard", url: "/contacto", y: 1500 },
  { name: "r-admin", url: "/admin", y: 0 },
  { name: "r-m-home", url: "/", y: 0, w: 390, h: 844 },
  { name: "r-m-catalogo", url: "/catalogo", y: 700, w: 390, h: 844 },
  { name: "r-m-admin", url: "/admin", y: 0, w: 390, h: 844 },
];

const navegador = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

for (const toma of tomas) {
  const contexto = await navegador.newContext({
    viewport: { width: toma.w ?? 1440, height: toma.h ?? 900 },
    deviceScaleFactor: 1,
  });
  const pagina = await contexto.newPage();
  await pagina.goto(base + toma.url, { waitUntil: "networkidle" });
  await pagina.waitForTimeout(800);
  await pagina.evaluate((y) => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
  }, toma.y);
  await pagina.waitForTimeout(1200);
  await pagina.screenshot({ path: "shots/" + toma.name + ".png" });
  console.log(toma.name);
  await contexto.close();
}

await navegador.close();
