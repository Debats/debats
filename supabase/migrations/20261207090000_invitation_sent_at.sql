ALTER TABLE invitations ADD COLUMN sent_at timestamptz;

UPDATE invitations SET sent_at = COALESCE(created_at, now());

ALTER TABLE invitations ALTER COLUMN sent_at SET NOT NULL;
ALTER TABLE invitations ALTER COLUMN sent_at SET DEFAULT now();
