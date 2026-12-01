-- =============================================================================
-- Haal het losse alternatief 'geen' weg bij drie vragen met als antwoord
-- 'er is geen oplossing' (INT-942, vervolg op onderzoeksronde INT-939).
--
-- answersMatch keurt een alternatief goed via exacte genormaliseerde
-- stringmatch. Met 'geen' los in answer_alternatives werd een leerling die
-- alleen 'geen' intypte (per ongeluk, of een half antwoord) toch goedgerekend.
-- 'geen oplossing', 'geen oplossingen' en 'er is geen oplossing' blijven
-- staan; alleen het te korte 'geen' gaat weg.
--
-- Herkenning is de vraag-id, niet het modelantwoord: deze drie vragen zijn al
-- in de onderzoeksronde opgezocht en gelden voor elke database hetzelfde.
--
-- Twee keer draaien haalt niets extra weg: 'geen' staat er dan al niet meer.
-- =============================================================================

BEGIN;

UPDATE public.questions_new AS q
SET answer_alternatives = array_remove(q.answer_alternatives, 'geen')
WHERE q.id IN (
  '9426651a-5c42-41fd-a5f2-43c9c1ec529d',
  'b6aef8b7-fe8c-4553-af59-fc67d2564787',
  '3ff84990-6cdd-48b7-9ea7-60b8e8d93b5a'
)
  AND 'geen' = ANY (q.answer_alternatives);

DO $do$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new q
  WHERE q.id IN (
    '9426651a-5c42-41fd-a5f2-43c9c1ec529d',
    'b6aef8b7-fe8c-4553-af59-fc67d2564787',
    '3ff84990-6cdd-48b7-9ea7-60b8e8d93b5a'
  )
    AND 'geen' = ANY (q.answer_alternatives);
  IF n <> 0 THEN
    RAISE EXCEPTION '''geen'' hoort weg te zijn, nog gevonden bij % vragen', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new q
  WHERE q.id IN (
    '9426651a-5c42-41fd-a5f2-43c9c1ec529d',
    'b6aef8b7-fe8c-4553-af59-fc67d2564787',
    '3ff84990-6cdd-48b7-9ea7-60b8e8d93b5a'
  )
    AND q.answer_alternatives @> ARRAY['er is geen oplossing', 'geen oplossingen'];
  IF n <> 3 THEN
    RAISE EXCEPTION 'De andere alternatieven horen te blijven, gevonden %', n;
  END IF;
END
$do$;

COMMIT;
