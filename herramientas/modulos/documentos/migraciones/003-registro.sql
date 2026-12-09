-- 71: registro de actividad (quién entró, quién cambió un monto, quién anuló). Se purga a los 90 días. Repetible.
CREATE TABLE IF NOT EXISTS registro (
  id INTEGER PRIMARY KEY,
  creado INTEGER NOT NULL,
  usuario_id INTEGER,
  usuario TEXT NOT NULL DEFAULT '',
  accion TEXT NOT NULL,
  detalle TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS registro_creado ON registro (creado DESC);
