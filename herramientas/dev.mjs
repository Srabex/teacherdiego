// Servidor local: `node herramientas/dev.mjs` → http://localhost:8787
// Base en memoria con alumnos de prueba; el código sale en pantalla. Entra con:
// diego@demo.mx (admin) · ana@demo.mx (Básico con asesorías) · luis@demo.mx (Básico, asesorías vencidas)
// carla@demo.mx (Básico e Intermedio) · pedro@demo.mx (sin comprar) · maria@demo.mx (cortesía)
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import worker from "../worker/index.js";
import { d1Local } from "./d1-local.mjs";
import { asegurarTablas } from "../worker/db.js";
import { hoyLocal, sumarDias } from "../worker/util.js";

const RAIZ = new URL("../public/", import.meta.url).pathname;
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".pdf": "application/pdf", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json", ".woff": "font/woff" };

const DB = d1Local();
const ASSETS = {
  async fetch(req) {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.endsWith("/")) p += "index.html";
    let f = join(RAIZ, p);
    if (!extname(f) && existsSync(`${f}.html`)) f = `${f}.html`;
    if (!f.startsWith(RAIZ) || !existsSync(f) || statSync(f).isDirectory()) {
      return new Response(readFileSync(join(RAIZ, "404.html")), { status: 404, headers: { "Content-Type": TIPOS[".html"] } });
    }
    return new Response(readFileSync(f), { headers: { "Content-Type": TIPOS[extname(f)] || "application/octet-stream" } });
  },
};
const env = {
  DB, ASSETS, DEV_LOCAL: "1", ADMIN_EMAILS: "diego@demo.mx", WHATSAPP: "523337081210",
  PRECIO_NIVEL: process.env.PRECIO_NIVEL ?? "400", PRECIO_ASESORIAS: process.env.PRECIO_ASESORIAS ?? "",
};

await asegurarTablas(env);
const hoy = hoyLocal();
const ahora = new Date().toISOString();
const alta = DB._db.prepare("INSERT INTO alumnos (nombre, correo, whatsapp, plan, cortesia, creado) VALUES (?, ?, ?, 'normal', ?, ?)");
alta.run("Ana López", "ana@demo.mx", "6141112233", 0, ahora);
alta.run("Luis Pérez", "luis@demo.mx", "6142223344", 0, ahora);
alta.run("Carla Ruiz", "carla@demo.mx", "6143334455", 0, ahora);
alta.run("Pedro Gómez", "pedro@demo.mx", "6144445566", 0, ahora);
alta.run("María Torres", "maria@demo.mx", "6145556677", 1, ahora);
const compra = DB._db.prepare("INSERT INTO compras (alumno_id, nivel, desde, asesorias_hasta) VALUES (?, ?, ?, ?)");
compra.run(1, "basico", sumarDias(hoy, -6), sumarDias(hoy, 24));
compra.run(2, "basico", sumarDias(hoy, -40), sumarDias(hoy, -10));
compra.run(3, "basico", sumarDias(hoy, -60), sumarDias(hoy, -30));
compra.run(3, "intermedio", sumarDias(hoy, -3), sumarDias(hoy, 27));
DB._db.prepare("INSERT INTO pagos (alumno_id, mp_id, monto, estado, fecha, concepto) VALUES (1, 'pay:demo1', 400, 'aprobado', ?, 'nivel:basico')").run(ahora);
DB._db.prepare("UPDATE asesorias SET liga = 'https://zoom.us/j/0000000000' WHERE nivel = 'basico'").run();

// El Básico real se carga solo (worker/contenido-basico.js). Videos de muestra en la intro gratis y el tema 1.
const temas = DB._db.prepare("SELECT id FROM modulos WHERE nivel = 'basico' ORDER BY orden").all();
const vid = DB._db.prepare("INSERT INTO videos (modulo_id, titulo, vimeo_id, minutos, orden) VALUES (?, ?, ?, ?, 1)");
vid.run(temas[0].id, "Clase · Easy English: el inglés es fácil", "76979871", 55);
vid.run(temas[1].id, "Clase · Estructura del inglés", "76979871", 60);

http.createServer(async (req, res) => {
  const cuerpo = await new Promise((ok) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => ok(Buffer.concat(c))); });
  const r = new Request(`http://localhost:8787${req.url}`, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : cuerpo });
  const out = await worker.fetch(r, env);
  const h = Object.fromEntries(out.headers);
  // Local es http: la cookie Secure no se guardaría.
  const cookies = out.headers.getSetCookie?.() || [];
  if (cookies.length) h["set-cookie"] = cookies.map((c) => c.replace("; Secure", ""));
  res.writeHead(out.status, h);
  res.end(Buffer.from(await out.arrayBuffer()));
}).listen(8787, () => console.log("http://localhost:8787"));
