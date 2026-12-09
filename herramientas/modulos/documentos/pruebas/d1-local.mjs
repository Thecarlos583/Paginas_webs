// D1 de mentira para las pruebas: SQLite en memoria (node:sqlite) con la misma interfaz que usa api.js.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

class Sentencia {
  constructor(bd, sql) { this.bd = bd; this.sql = sql; this.args = []; }
  bind(...a) { this.args = a.map((x) => (x === undefined ? null : x)); return this; }
  _st() { return this.bd.prepare(this.sql); }
  async first() { const r = this._st().get(...this.args); return r ? { ...r } : null; }
  async all() { return { results: this._st().all(...this.args).map((r) => ({ ...r })) }; }
  async run() { this._st().run(...this.args); return { success: true }; }
}

export function nuevaBase() {
  const bd = new DatabaseSync(":memory:");
  const esquema = fs.readFileSync(fileURLToPath(new URL("../esquema.sql", import.meta.url)), "utf8");
  bd.exec(esquema);
  return {
    sqlite: bd,
    prepare: (sql) => new Sentencia(bd, sql),
    async batch(lista) {
      const salida = [];
      bd.exec("BEGIN");
      try {
        for (const s of lista) salida.push({ results: s._st().all(...s.args).map((r) => ({ ...r })) });
        bd.exec("COMMIT");
      } catch (e) { bd.exec("ROLLBACK"); throw e; }
      return salida;
    },
  };
}
