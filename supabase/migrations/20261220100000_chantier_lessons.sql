-- What the agent of a chantier proposes to remember for every chantier to
-- come, and what a person made of it (ADR 0015). Kept, a lesson is written
-- into the memory store the sessions mount read-only; dismissed, it stays
-- here and nowhere else. The proposals live with the site, the memory at
-- Anthropic: a store lost leaves the trace of every lesson kept.
-- Process state, like the rest of a chantier: the rows go with their
-- chantier, and the status list lives in the domain.
CREATE TABLE chantier_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chantier_id uuid NOT NULL REFERENCES chantiers(id) ON DELETE CASCADE,
  title text NOT NULL,
  text text NOT NULL,
  status text NOT NULL DEFAULT 'proposed',
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_by uuid REFERENCES contributors(id),
  settled_at timestamptz
);

CREATE INDEX chantier_lessons_chantier_id_idx ON chantier_lessons (chantier_id, created_at);

COMMENT ON TABLE chantier_lessons IS
  'Lessons the agent of a chantier proposed to remember, kept into its memory or dismissed by a person.';
COMMENT ON COLUMN chantier_lessons.status IS
  'proposed, kept or dismissed: the list lives in the domain.';

ALTER TABLE chantier_lessons ENABLE ROW LEVEL SECURITY;
