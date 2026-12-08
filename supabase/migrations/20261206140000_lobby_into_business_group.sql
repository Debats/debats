UPDATE domain_events
SET payload = jsonb_set(payload, '{organisationType}', '"business_group"')
WHERE type IN ('OrganisationAdded', 'OrganisationEdited')
  AND payload->>'organisationType' = 'lobby';

UPDATE organisations
SET organisation_type = 'business_group'
WHERE organisation_type = 'lobby';

UPDATE draft_statements
SET organisation_data = jsonb_set(organisation_data, '{organisationType}', '"business_group"')
WHERE organisation_data->>'organisationType' = 'lobby';

UPDATE draft_statements AS d
SET affiliations = (
  SELECT jsonb_agg(
    CASE
      WHEN a->'organisationData'->>'organisationType' = 'lobby'
        THEN jsonb_set(a, '{organisationData,organisationType}', '"business_group"')
      ELSE a
    END
    ORDER BY position
  )
  FROM jsonb_array_elements(d.affiliations) WITH ORDINALITY AS t(a, position)
)
WHERE EXISTS (
  SELECT 1
  FROM jsonb_array_elements(d.affiliations) AS a
  WHERE a->'organisationData'->>'organisationType' = 'lobby'
);
