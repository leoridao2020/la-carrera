-- Cuentas, roles, chat del vestuario, avisos y configuración general.
CREATE TABLE IF NOT EXISTS usuarios (uid TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, sal TEXT NOT NULL, creado INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS roles (uid TEXT NOT NULL, rol TEXT NOT NULL, pais TEXT NOT NULL, creado INTEGER NOT NULL, PRIMARY KEY (uid, rol));
CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, sala TEXT NOT NULL, uid TEXT NOT NULL, nombre TEXT NOT NULL, txt TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS chat_sala ON chat (sala, id);
CREATE TABLE IF NOT EXISTS push (endpoint TEXT PRIMARY KEY, uid TEXT NOT NULL, creado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS push_uid ON push (uid);
CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, txt TEXT NOT NULL, url TEXT, ts INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS avisos_uid ON avisos (uid, visto, id);
-- Pagos con Mercado Pago: tipo club/edicion, datos de lo que se compra, estado pendiente/entregado/fallido/devuelto.
CREATE TABLE IF NOT EXISTS pagos (id TEXT PRIMARY KEY, uid TEXT NOT NULL, rol TEXT NOT NULL, tipo TEXT NOT NULL, datos TEXT NOT NULL, monto REAL NOT NULL, moneda TEXT NOT NULL, estado TEXT NOT NULL, mp_id TEXT, link TEXT, ts INTEGER NOT NULL, actualizado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS pagos_estado ON pagos (estado, ts);
CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);
