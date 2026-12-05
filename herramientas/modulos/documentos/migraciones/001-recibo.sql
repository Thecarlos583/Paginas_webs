-- 48x: admite el tipo 'recibo' (SQLite no deja cambiar un CHECK: se copia la tabla). No borra datos y es repetible.
-- Antes: instalar.ps1 (crea la tabla hoteles). Aplicar una vez: wrangler d1 execute <base> --remote --file=migraciones/001-recibo.sql -c <wrangler.jsonc>
DROP TABLE IF EXISTS documentos_nueva;
CREATE TABLE documentos_nueva (
  id INTEGER PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('cotizacion', 'proforma', 'comprobante', 'voucher', 'recibo')),
  numero TEXT NOT NULL UNIQUE,         -- COT-0001: el contador y el UNIQUE impiden que se repita
  estado TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'anulado')),
  cliente_id INTEGER,
  usuario_id INTEGER NOT NULL,         -- asesor responsable (el Asesor solo ve los suyos)
  creado_por INTEGER NOT NULL,
  origen_id INTEGER,                   -- el documento del que salió (cotización -> proforma -> comprobante -> voucher)
  cadena_id INTEGER,                   -- el primero de la cadena
  emision TEXT NOT NULL,               -- AAAA-MM-DD, hora de Venezuela
  cliente_nombre TEXT NOT NULL DEFAULT '',
  destino TEXT NOT NULL DEFAULT '',
  total REAL NOT NULL DEFAULT 0,
  abonado REAL NOT NULL DEFAULT 0,
  saldo REAL NOT NULL DEFAULT 0,
  datos TEXT NOT NULL,                 -- JSON con todo el contenido del documento
  busqueda TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  actualizado INTEGER NOT NULL
);
INSERT INTO documentos_nueva SELECT * FROM documentos;
DROP TABLE documentos;
ALTER TABLE documentos_nueva RENAME TO documentos;
CREATE INDEX IF NOT EXISTS documentos_usuario ON documentos (usuario_id, creado DESC);
CREATE INDEX IF NOT EXISTS documentos_cliente ON documentos (cliente_id);
CREATE INDEX IF NOT EXISTS documentos_cadena ON documentos (cadena_id);
CREATE INDEX IF NOT EXISTS documentos_creado ON documentos (creado DESC);
INSERT OR IGNORE INTO contadores (tipo, n) VALUES ('recibo', 0);
