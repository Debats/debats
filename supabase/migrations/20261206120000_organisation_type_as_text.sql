DROP VIEW v_organisation_summary;

ALTER TABLE organisations ALTER COLUMN organisation_type TYPE text;

DROP TYPE organisation_type;

CREATE VIEW v_organisation_summary AS
  SELECT
    o.id,
    o.name,
    o.slug,
    o.acronym,
    o.organisation_type,
    o.presentation,
    COALESCE(members.members_count, 0)::integer AS members_count,
    COALESCE(activity.statements_count, 0)::integer AS statements_count,
    COALESCE(activity.subjects_count, 0)::integer AS subjects_count
  FROM organisations o
  LEFT JOIN LATERAL (
    SELECT count(DISTINCT m.public_figure_id) AS members_count
    FROM organisation_memberships m
    JOIN public_figures pf ON pf.id = m.public_figure_id AND pf.deleted_at IS NULL
    WHERE m.organisation_id = o.id AND (m.ended_on IS NULL OR m.ended_on >= CURRENT_DATE)
  ) members ON true
  LEFT JOIN LATERAL (
    SELECT count(DISTINCT s.id) AS statements_count, count(DISTINCT p.subject_id) AS subjects_count
    FROM statements s
    JOIN positions p ON p.id = s.position_id AND p.deleted_at IS NULL
    WHERE s.organisation_id = o.id AND s.deleted_at IS NULL
  ) activity ON true
  WHERE o.deleted_at IS NULL;
