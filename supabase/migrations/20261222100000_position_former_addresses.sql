-- The addresses a position had on the subjects it left: `/s/<subject>/position/<slug>`
-- redirects to the position where it now is, instead of answering 404. A
-- projection of the `PositionMovedToSubject` events of the `subject` stream,
-- written by its projector: nothing else writes it.
--
-- `position_id` is the position that answers now: the one that moved, or the
-- one it was folded into. A position of the subject that takes the slug since
-- wins over the row: the page looks for it first.

CREATE TABLE position_former_addresses (
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  slug varchar(100) NOT NULL,
  position_id uuid NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES contributors(id),
  updated_by uuid NOT NULL REFERENCES contributors(id),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (subject_id, slug)
);

COMMENT ON TABLE position_former_addresses IS
  'Where a position that left a subject now answers, by the subject and the slug of its old address';

CREATE INDEX idx_position_former_addresses_position ON position_former_addresses (position_id);

ALTER TABLE position_former_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read" ON position_former_addresses FOR SELECT USING (true);
