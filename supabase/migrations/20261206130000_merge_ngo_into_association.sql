UPDATE domain_events
SET payload = jsonb_set(payload, '{organisationType}', '"association"')
WHERE type IN ('OrganisationAdded', 'OrganisationEdited')
  AND payload->>'organisationType' = 'ngo';

UPDATE organisations
SET organisation_type = 'association'
WHERE organisation_type = 'ngo';

UPDATE draft_statements
SET organisation_data = jsonb_set(organisation_data, '{organisationType}', '"association"')
WHERE organisation_data->>'organisationType' = 'ngo';

UPDATE draft_statements AS d
SET affiliations = (
  SELECT jsonb_agg(
    CASE
      WHEN a->'organisationData'->>'organisationType' = 'ngo'
        THEN jsonb_set(a, '{organisationData,organisationType}', '"association"')
      ELSE a
    END
    ORDER BY position
  )
  FROM jsonb_array_elements(d.affiliations) WITH ORDINALITY AS t(a, position)
)
WHERE EXISTS (
  SELECT 1
  FROM jsonb_array_elements(d.affiliations) AS a
  WHERE a->'organisationData'->>'organisationType' = 'ngo'
);
