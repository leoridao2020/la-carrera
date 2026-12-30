-- Invitar amigos: quién invitó a cada cuenta y si ya se pagó el premio de la invitación.
ALTER TABLE usuarios ADD COLUMN ref TEXT;
ALTER TABLE usuarios ADD COLUMN premiado INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS usuarios_ref ON usuarios (premiado, ref);
