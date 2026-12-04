/**
 * Genera la imagen social (public/img/og.png, 1200x630) con las tipografías
 * reales del proyecto y la paleta del diseño.
 *
 * Uso:  CHROME_BIN=/ruta/a/chrome node scripts/generate-og.mjs
 */
import { chromium } from "playwright-core";

const raiz = new URL("..", import.meta.url).pathname;

const fuente = (familia, archivo, peso) =>
  "@font-face{font-family:" +
  familia +
  ";src:url(file://" +
  raiz +
  "node_modules/@fontsource/" +
  archivo +
  ") format(woff2);font-weight:" +
  peso +
  ";font-style:normal;}";

const svgGrano =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E" +
  "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3'/%3E" +
  "%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E";

const html = [
  "<!doctype html><html><head><meta charset='utf-8'><style>",
  "body{margin:0;width:1200px;height:630px;background:#071324;color:#FBFAF7;",
  "font-family:'Inter',sans-serif;display:flex;flex-direction:column;justify-content:space-between;",
  "padding:46px 62px;box-sizing:border-box;position:relative;overflow:hidden;}",
  ".grain{position:absolute;inset:0;opacity:.07;mix-blend-mode:overlay;background-image:url(" +
    JSON.stringify(svgGrano) +
    ");}",
  ".glow{position:absolute;right:-140px;top:-160px;width:620px;height:620px;border-radius:50%;",
  "background:radial-gradient(circle,rgba(255,199,44,.22),transparent 65%);}",
  ".dots{position:absolute;inset:0;opacity:.10;",
  "background-image:radial-gradient(circle at center,rgba(255,255,255,.5) 1.6px,transparent 1.7px);",
  "background-size:22px 22px;}",
  ".top{display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono',monospace;",
  "font-size:17px;letter-spacing:.2em;text-transform:uppercase;color:#8FA9C6;",
  "padding-bottom:20px;border-bottom:1px solid rgba(255,255,255,.16);position:relative;}",
  ".brand{display:flex;align-items:center;gap:14px;color:#FBFAF7;}",
  ".mark{width:46px;height:46px;border-radius:12px;background:#FFC72C;color:#071324;display:grid;",
  "place-items:center;font-family:'Anton',sans-serif;font-size:26px;}",
  "h1{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:68px;line-height:1.04;",
  "letter-spacing:-.03em;margin:30px 0 0;position:relative;}",
  "h1 em{font-style:normal;color:#FFC72C;}",
  ".lede{font-family:'Inter',sans-serif;font-size:22px;line-height:1.45;color:#B9CBE0;max-width:800px;",
  "margin:20px 0 0;position:relative;}",
  ".foot{display:flex;justify-content:space-between;align-items:center;padding-top:20px;",
  "border-top:1px solid rgba(255,255,255,.16);position:relative;}",
  ".tag{font-family:'IBM Plex Mono',monospace;font-size:16px;letter-spacing:.2em;text-transform:uppercase;",
  "color:#FFC72C;}",
  ".plain{font-family:'IBM Plex Mono',monospace;font-size:16px;letter-spacing:.12em;color:#8FA9C6;}",
  "</style></head><body>",
  "<div class='dots'></div><div class='glow'></div><div class='grain'></div>",
  "<div class='top'><span class='brand'><span class='mark'>B</span> Basico</span>",
  "<span>Agencia de impresion · Colombia</span></div>",
  "<div><h1>Todo lo que tu marca necesita,<br/><em>impreso con precision</em> de taller.</h1>",
  "<p class='lede'>Offset y digital, gran formato, POP, promocionales, empaques e imagen corporativa. ",
  "Cotiza en linea y recibe precio por unidad en menos de 24 horas habiles.</p></div>",
  "<div class='foot'><span class='tag'>Produccion propia</span>",
  "<span class='plain'>basicoagenciama@gmail.com</span></div>",
  "</body></html>",
].join("");

const navegador = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ["--no-sandbox"],
});
const pagina = await navegador.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await pagina.setContent(html, { waitUntil: "load" });
await pagina.addStyleTag({
  content:
    fuente("'Anton'", "anton/files/anton-latin-400-normal.woff2", 400) +
    fuente(
      "'Bricolage Grotesque'",
      "bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2",
      800,
    ) +
    fuente("'IBM Plex Mono'", "ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2", 500) +
    fuente("'Inter'", "inter/files/inter-latin-600-normal.woff2", 600),
});
await pagina.evaluate(() => document.fonts.ready);
await pagina.waitForTimeout(500);
await pagina.screenshot({ path: raiz + "public/img/og.png" });
await navegador.close();
console.log("public/img/og.png escrito");
