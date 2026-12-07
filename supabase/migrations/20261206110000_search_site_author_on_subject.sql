-- « macron retraite » : ce qu'un auteur a dit sur un sujet passe devant ce que
-- d'autres disent de lui.
--
-- Une prise de position trouvée par son auteur, son sujet, sa position et son
-- texte joints sortait à 0,25, comme celle dont le texte seul porte les mots :
-- les pages d'Emmanuel Macron sur les retraites se perdaient parmi celles qui
-- le citent. Trois forces désormais :
--
-- - 0,45 quand les mots se partagent entre le nom de l'auteur et le titre du
--   sujet ou de la position, sans rien demander au texte : la requête nomme
--   la page. Sous un titre trouvé (0,5 et plus), au-dessus d'un lien (0,4).
-- - 0,3 quand un mot au moins nomme l'auteur et que le texte porte le reste.
-- - 0,25 quand l'auteur n'est pas nommé : le sujet et le texte, ou le texte
--   seul.
--
-- Une faute de frappe est pardonnée dans le nom de l'auteur, le titre du
-- sujet et celui de la position, comme elle l'est pour un titre
-- (`strict_word_similarity` à partir de 0,4), jamais dans le texte :
-- « retaillo ecriture » trouve Bruno Retailleau sur l'écriture inclusive.
-- Elle coûte 0,05 (0,40, 0,25 ou 0,20 selon la force) : ce qui est trouvé sans
-- faute passe devant. « rousseau nucleaire » rend Sandrine Rousseau, puis
-- Fabien Roussel : un nom voisin sous le nom cherché est voulu (Jalil, le
-- 7 décembre 2026).
--
-- Rien d'autre ne change : même signature, même type de retour.

CREATE OR REPLACE FUNCTION search_site(p_query text, p_per_kind int DEFAULT 5, p_kinds text[] DEFAULT NULL)
RETURNS TABLE (
  kind text,
  id uuid,
  title text,
  slug text,
  subject_slug text,
  author_kind text,
  detail text,
  excerpt text,
  score real
)
LANGUAGE sql
STABLE
SET search_path = public, extensions
AS $$
  WITH folded AS (
    -- Folded, the query holds letters, digits and spaces: nothing LIKE reads as a pattern
    SELECT search_fold(p_query) AS text
  ),
  needle AS (
    SELECT
      folded.text,
      string_to_array(folded.text, ' ') AS words,
      -- One pattern per word: a folded text, a space before it, holds the
      -- query when a word of it starts with each of them
      ARRAY(
        SELECT '% ' || word || '%'
        FROM regexp_split_to_table(folded.text, ' ') AS word
        WHERE word <> ''
      ) AS starts,
      position(' ' IN folded.text) > 0 AS several,
      -- The excerpt is cut around the longest word: the one that tells the most
      (
        SELECT word
        FROM regexp_split_to_table(folded.text, ' ') WITH ORDINALITY AS split(word, place)
        ORDER BY length(word) DESC, place
        LIMIT 1
      ) AS longest
    FROM folded
  ),
  -- The statements that count, each with its subject
  voices AS (
    SELECT st.position_id, p.subject_id, st.public_figure_id, st.organisation_id, st.id
    FROM statements st
    JOIN positions p ON p.id = st.position_id
    JOIN subjects s ON s.id = p.subject_id
    WHERE st.deleted_at IS NULL AND p.deleted_at IS NULL AND s.deleted_at IS NULL
  ),
  -- What breaks a tie: the statements a subject, a position or an argument
  -- holds, the subjects an author spoke on
  weights AS (
    SELECT v.subject_id AS id, count(*) AS weight FROM voices v GROUP BY v.subject_id
    UNION ALL
    SELECT v.position_id, count(*) FROM voices v GROUP BY v.position_id
    UNION ALL
    SELECT v.public_figure_id, count(DISTINCT v.subject_id) FROM voices v
    WHERE v.public_figure_id IS NOT NULL GROUP BY v.public_figure_id
    UNION ALL
    SELECT v.organisation_id, count(DISTINCT v.subject_id) FROM voices v
    WHERE v.organisation_id IS NOT NULL GROUP BY v.organisation_id
    UNION ALL
    SELECT mobilised.argument_id, count(*) FROM argument_statements mobilised
    JOIN voices v ON v.id = mobilised.statement_id GROUP BY mobilised.argument_id
  ),
  -- Everything that can be found: what shows it, its name as compared
  -- (`name`, NULL when it has none), its other name (`alias`), its long text
  -- (`body`), the page it leads to (`page`: two rows of a kind on the same
  -- page are shown once) and, for a statement, who made it (`context`) and
  -- what it is about (`about`: its subject, its position)
  listed AS (
    SELECT 'subject' AS kind, s.id, s.title::text AS title, s.slug::text AS slug,
      NULL::text AS subject_slug, NULL::text AS author_kind, NULL::text AS detail,
      s.title::text AS name, NULL::text AS alias,
      concat_ws(' ', s.problem, s.presentation) AS body, NULL::text AS context,
      NULL::date AS dated, s.id::text AS page, NULL::text AS about
    FROM subjects s
    WHERE s.deleted_at IS NULL
    UNION ALL
    -- A position is reached through its subject: its own slug under the subject's
    SELECT 'position', p.id, p.title, p.slug, s.slug, NULL, s.title,
      p.title, NULL, p.description, NULL, NULL, p.id::text, NULL
    FROM positions p
    JOIN subjects s ON s.id = p.subject_id
    WHERE p.deleted_at IS NULL AND s.deleted_at IS NULL
    UNION ALL
    SELECT 'public_figure', f.id, f.name, f.slug, NULL, NULL, NULL,
      f.name, NULL, f.presentation, NULL, NULL, f.id::text, NULL
    FROM public_figures f
    WHERE f.deleted_at IS NULL
    UNION ALL
    SELECT 'organisation', o.id, o.name, o.slug, NULL, NULL, o.acronym,
      o.name, o.acronym, o.presentation, NULL, NULL, o.id::text, NULL
    FROM organisations o
    WHERE o.deleted_at IS NULL
    UNION ALL
    -- A statement is shown by its author and reached on its subject; the
    -- signatures of a joint declaration are found as the declaration, below
    SELECT 'statement', st.id, coalesce(f.name, o.name), coalesce(f.slug, o.slug), s.slug,
      CASE WHEN f.id IS NOT NULL THEN 'public_figure' ELSE 'organisation' END, s.title,
      NULL, NULL, concat_ws(' — ', st.document_name, st.voted_text, st.deed, st.quote),
      concat_ws(' ', f.name, o.name, o.acronym),
      st.stated_at,
      CASE WHEN f.id IS NOT NULL THEN 'p/' ELSE 'o/' END || coalesce(f.slug, o.slug) || '/' || s.slug,
      concat_ws(' ', s.title, p.title)
    FROM statements st
    JOIN positions p ON p.id = st.position_id
    JOIN subjects s ON s.id = p.subject_id
    LEFT JOIN public_figures f ON f.id = st.public_figure_id AND f.deleted_at IS NULL
    LEFT JOIN organisations o ON o.id = st.organisation_id AND o.deleted_at IS NULL
    WHERE st.deleted_at IS NULL AND p.deleted_at IS NULL AND s.deleted_at IS NULL
      AND st.joint_declaration_id IS NULL
      AND (f.id IS NOT NULL OR o.id IS NOT NULL)
    UNION ALL
    SELECT 'joint_declaration', d.id, d.title, d.slug, NULL, NULL, NULL,
      d.title, NULL,
      concat_ws(' ', d.presentation, (
        SELECT string_agg(DISTINCT st.quote, ' ')
        FROM statements st
        WHERE st.joint_declaration_id = d.id AND st.deleted_at IS NULL
      )),
      NULL, d.declared_at, d.id::text, NULL
    FROM joint_declarations d
    UNION ALL
    SELECT 'argument', a.id, a.title, a.slug, NULL, NULL, NULL,
      a.title, NULL, a.description, NULL, NULL, a.id::text, NULL
    FROM arguments a
    WHERE a.deleted_at IS NULL
    UNION ALL
    SELECT 'theme', t.id, t.name, t.slug, NULL, NULL, NULL,
      t.name, NULL, t.description, NULL, NULL, t.id::text, NULL
    FROM themes t
    UNION ALL
    -- The page is the family's: an occupation carries the slug of its family,
    -- and one that bears the name of its family is the same line
    SELECT 'occupation', oc.id, oc.name, fam.slug, NULL, NULL, fam.name,
      oc.name, NULL, oc.description, NULL, NULL, fam.slug || '/' || lower(oc.name), NULL
    FROM occupations oc
    JOIN occupation_families fam ON fam.id = oc.family_id
    UNION ALL
    SELECT 'occupation', fam.id, fam.name, fam.slug, NULL, NULL, NULL,
      fam.name, NULL, fam.description, NULL, NULL, fam.slug || '/' || lower(fam.name), NULL
    FROM occupation_families fam
  ),
  things AS (
    SELECT l.*, search_fold(l.name) AS haystack, search_fold(l.alias) AS short
    FROM listed l
    WHERE p_kinds IS NULL OR l.kind = ANY (p_kinds)
  ),
  named AS (
    SELECT t.kind, t.id,
      greatest(
        CASE
          WHEN needle.text IN (t.haystack, regexp_replace(t.haystack, '^(l|la|le|les|un|une|des) ', ''))
            THEN 1.0
          WHEN t.haystack LIKE needle.text || '%'
            OR regexp_replace(t.haystack, '^(l|la|le|les|un|une|des) ', '') LIKE needle.text || '%'
            THEN 0.95
          WHEN ' ' || t.haystack LIKE '% ' || needle.text || '%' THEN 0.9
          WHEN ' ' || t.haystack LIKE ALL (needle.starts) THEN 0.8
          -- A typo: each word of the query starts a word of the name or looks
          -- like one, whole word against whole word; the least alike decides
          WHEN typo.likeness >= 0.4 THEN 0.5 + typo.likeness / 4
          ELSE 0
        END,
        CASE
          WHEN t.short = needle.text THEN 1.0
          WHEN t.short LIKE needle.text || '%' THEN 0.9
          ELSE 0
        END
      )::real AS score
    FROM things t, needle,
      LATERAL (
        SELECT min(
          CASE
            WHEN ' ' || t.haystack LIKE '% ' || word || '%' THEN 1
            ELSE strict_word_similarity(word, t.haystack)
          END
        ) AS likeness
        FROM unnest(needle.words) AS word
      ) typo
    WHERE needle.text <> '' AND t.haystack IS NOT NULL
  ),
  -- The statements as a query of several words reads them, folded once: each
  -- word is then compared with the three texts
  crossed AS MATERIALIZED (
    SELECT t.kind, t.id,
      ' ' || search_fold(t.context) AS author,
      ' ' || search_fold(t.about) AS about,
      ' ' || search_fold(t.body) AS text
    FROM things t, needle
    WHERE needle.several AND t.kind = 'statement'
  ),
  found AS (
    SELECT n.kind, n.id, n.score, NULL::text AS through, false AS in_body
    FROM named n
    WHERE n.score >= 0.5
    UNION ALL
    -- A link is followed from a name that holds the words (0.8 and above),
    -- never from a look-alike.
    -- The public figures of an occupation found, or of a family found
    -- (those who hold it today before those who held it)
    SELECT 'public_figure', held.public_figure_id,
      CASE WHEN bool_or(held.is_current) THEN 0.4 ELSE 0.35 END,
      string_agg(DISTINCT CASE WHEN held.is_current THEN oc.name ELSE 'ex-' || oc.name END, ', '),
      false
    FROM named n
    JOIN occupations oc ON oc.id = n.id OR oc.family_id = n.id
    JOIN public_figure_occupations held ON held.occupation_id = oc.id
    WHERE n.kind = 'occupation' AND n.score >= 0.8
    GROUP BY held.public_figure_id
    UNION ALL
    -- The subjects of a theme found
    SELECT 'subject', filed.subject_id, 0.4, string_agg(DISTINCT th.name, ', '), false
    FROM named n
    JOIN themes th ON th.id = n.id
    JOIN subject_themes filed ON filed.theme_id = th.id
    WHERE n.kind = 'theme' AND n.score >= 0.8
    GROUP BY filed.subject_id
    UNION ALL
    -- By the long text: every word starts a word of it
    SELECT t.kind, t.id,
      CASE WHEN ' ' || search_fold(t.body) LIKE '% ' || needle.text || '%' THEN 0.3 ELSE 0.25 END,
      NULL, true
    FROM things t, needle
    WHERE needle.text <> '' AND ' ' || search_fold(t.body) LIKE ALL (needle.starts)
    UNION ALL
    -- From two words on, a statement is found by its author, its subject, its
    -- position and its text together: « melenchon retraite ». Never by its
    -- author alone, nor by its subject alone: their own pages answer that.
    -- What the author said on the subject, both named, comes before what she
    -- said elsewhere with these words, and both before those who are not named.
    -- A typo is forgiven in the names (the author, the subject, the position),
    -- as it is for a title, never in the text; it costs 0.05.
    SELECT c.kind, c.id,
      CASE
        WHEN m.all_named THEN 0.45
        WHEN m.author_named THEN 0.3
        ELSE 0.25
      END - CASE WHEN m.misspelt THEN 0.05 ELSE 0 END,
      NULL, true
    FROM crossed c, needle,
      -- What the words of the query, taken together, find in this statement
      LATERAL (
        SELECT
          bool_and(each.by_author OR each.by_about OR each.in_text) AS all_found,
          bool_and(each.by_author) AS author_alone,
          bool_and(each.by_about) AS about_alone,
          bool_and(each.by_author OR each.by_about) AS all_named,
          bool_or(each.by_author) AS author_named,
          bool_or(NOT each.as_typed) AS misspelt
        FROM (
          -- One word: a typo is looked for only when nothing of the statement
          -- holds the word as typed
          SELECT
            CASE WHEN typed.in_author OR typed.in_about OR typed.in_text THEN typed.in_author
              ELSE strict_word_similarity(typed.word, c.author) >= 0.4
            END AS by_author,
            CASE WHEN typed.in_author OR typed.in_about OR typed.in_text THEN typed.in_about
              ELSE strict_word_similarity(typed.word, c.about) >= 0.4
            END AS by_about,
            typed.in_text,
            typed.in_author OR typed.in_about OR typed.in_text AS as_typed
          FROM (
            SELECT word,
              c.author LIKE '% ' || word || '%' AS in_author,
              c.about LIKE '% ' || word || '%' AS in_about,
              c.text LIKE '% ' || word || '%' AS in_text
            FROM unnest(needle.words) AS word
          ) typed
        ) each
      ) m
    WHERE m.all_found AND NOT m.author_alone AND NOT m.about_alone
  ),
  best AS (
    SELECT DISTINCT ON (f.kind, f.id) f.kind, f.id, f.score, f.through, f.in_body
    FROM found f
    ORDER BY f.kind, f.id, f.score DESC
  ),
  -- One row per page; the join drops what was found through a link but is deleted
  paged AS (
    SELECT DISTINCT ON (t.kind, t.page)
      t.kind, t.id, t.title, t.slug, t.subject_slug, t.author_kind,
      coalesce(b.through, t.detail) AS detail, t.body, t.dated, b.in_body, b.score
    FROM best b
    JOIN things t ON t.kind = b.kind AND t.id = b.id
    ORDER BY t.kind, t.page, b.score DESC, t.dated DESC NULLS LAST, t.detail NULLS FIRST, t.id
  ),
  ranked AS (
    SELECT p.*,
      row_number() OVER (
        PARTITION BY p.kind
        ORDER BY p.score DESC, coalesce(w.weight, 0) DESC, p.dated DESC NULLS LAST, p.title, p.id
      ) AS rank
    FROM paged p
    LEFT JOIN weights w ON w.id = p.id
  )
  -- The excerpt is cut for the rows given back only
  SELECT r.kind, r.id, r.title, r.slug, r.subject_slug, r.author_kind, r.detail,
    CASE WHEN r.in_body THEN search_excerpt(r.body, needle.longest) END,
    r.score
  FROM ranked r, needle
  WHERE r.rank <= p_per_kind
  ORDER BY r.score DESC,
    array_position(ARRAY['subject', 'position', 'public_figure', 'organisation', 'statement',
      'joint_declaration', 'argument', 'theme', 'occupation'], r.kind),
    r.rank;
$$;
