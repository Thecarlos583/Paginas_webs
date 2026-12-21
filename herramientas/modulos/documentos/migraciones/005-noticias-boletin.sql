-- 90: noticias de la web y suscriptores del boletín (solo los ve y cambia el Administrador).
CREATE TABLE IF NOT EXISTS noticias (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  enlace TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  desde TEXT NOT NULL DEFAULT '',      -- AAAA-MM-DD, vacío = desde ya
  hasta TEXT NOT NULL DEFAULT '',      -- AAAA-MM-DD, vacío = sin fin
  creado INTEGER NOT NULL,
  actualizado INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS suscriptores (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
  telefono TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL
);
