// Respaldo y restauración de los artículos y fotos (Workers KV) de un cliente.
//   node respaldo.mjs respaldar <cliente> [archivo.json]      baja todo a un JSON (por defecto en %USERPROFILE%\secretos\respaldos)
//   node respaldo.mjs restaurar <archivo.json> <namespace-id> [--local]   sube el JSON a ese espacio de KV
// El JSON queda listo para `wrangler kv bulk put` (valores en base64 con su metadata). No incluye intentos fallidos ni bloqueos.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const wr = (args, opciones = {}) => execFileSync("wrangler", args, { shell: true, maxBuffer: 256 * 1024 * 1024, ...opciones });
const OMITIR = /^(fallos|bloqueo):/;

function idKV(cliente) {
  const txt = fs.readFileSync(path.join(aqui, "clientes", cliente, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const m = txt.match(/"binding":\s*"NOVEDADES",\s*"id":\s*"([a-f0-9]{32})"/);
  if (!m) throw new Error("No encontré el id de KV de " + cliente);
  return m[1];
}

const [, , orden, a, b, c] = process.argv;
if (orden === "respaldar") {
  const ns = idKV(a);
  const lista = JSON.parse(wr(["kv", "key", "list", "--namespace-id", ns, "--remote"]).toString());
  const filas = [];
  for (const k of lista) {
    if (OMITIR.test(k.name)) continue;
    const valor = wr(["kv", "key", "get", k.name, "--namespace-id", ns, "--remote"]);
    filas.push({ key: k.name, value: Buffer.from(valor).toString("base64"), base64: true, ...(k.metadata ? { metadata: k.metadata } : {}) });
  }
  const sello = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const destino = b || path.join(os.homedir(), "secretos", "respaldos", `novedades-${a}-${sello}.json`);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, JSON.stringify(filas));
  console.log(`${filas.length} claves guardadas en ${destino}`);
} else if (orden === "restaurar") {
  const filas = JSON.parse(fs.readFileSync(a, "utf8"));
  if (!Array.isArray(filas) || !filas.every((f) => f.key && typeof f.value === "string")) throw new Error("El archivo no es un respaldo válido.");
  wr(["kv", "bulk", "put", a, "--namespace-id", b, c === "--local" ? "--local" : "--remote"], { stdio: "inherit" });
  console.log(`${filas.length} claves restauradas en ${b}`);
} else {
  console.log("Uso: node respaldo.mjs respaldar <cliente> [archivo]  |  node respaldo.mjs restaurar <archivo> <namespace-id> [--local]");
  process.exit(1);
}
