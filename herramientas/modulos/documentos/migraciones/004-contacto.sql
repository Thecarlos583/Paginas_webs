-- 48zc: persona de contacto en la ficha del cliente.
-- Aplicar UNA vez en una base creada antes del 48zc (con copia previa: wrangler d1 export). Las bases nuevas ya la traen en esquema.sql.
ALTER TABLE clientes ADD COLUMN contacto TEXT NOT NULL DEFAULT '';
