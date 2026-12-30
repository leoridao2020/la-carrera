-- Caja de sugerencias: la gente escribe ideas o problemas y solo el dueño del juego las lee.
CREATE TABLE IF NOT EXISTS sugerencias (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, txt TEXT NOT NULL, quien TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sugerencias_uid ON sugerencias (uid, ts);
