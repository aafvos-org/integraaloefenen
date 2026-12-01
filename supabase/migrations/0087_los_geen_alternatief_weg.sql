-- =============================================================================
-- Haal het losse alternatief 'geen' weg bij de vragen met als antwoord
-- 'geen oplossing' (INT-942, vervolg op onderzoeksronde INT-939).
--
-- answersMatch keurt een alternatief goed via exacte genormaliseerde
-- stringmatch. Met 'geen' los in answer_alternatives werd een leerling die
-- alleen 'geen' intypte (per ongeluk, of een half antwoord) toch goedgerekend.
-- 'geen oplossing', 'geen oplossingen' en 'er is geen oplossing' blijven
-- staan; alleen het te korte 'geen' gaat weg.
--
-- Herkenning is het antwoord ('geen oplossing') en de bestaande alternatieven,
-- niet de vraag-ids: die verschillen per database.
--
-- Twee keer draaien haalt niets extra weg: 'geen' staat er dan al niet meer.
-- =============================================================================

BEGIN;

UPDATE public.questions_new AS q
SET answer_alternatives = array_remove(q.answer_alternatives, 'geen')
WHERE q.answer = 'geen oplossing'
  AND 'geen' = ANY (q.answer_alternatives);

DO $do$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new q
  WHERE q.answer = 'geen oplossing'
    AND 'geen' = ANY (q.answer_alternatives);
  IF n <> 0 THEN
    RAISE EXCEPTION '''geen'' hoort weg te zijn, nog gevonden bij % vragen', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new q
  WHERE q.answer = 'geen oplossing'
    AND q.answer_alternatives @> ARRAY['er is geen oplossing', 'geen oplossingen'];
  IF n <> 3 THEN
    RAISE EXCEPTION 'De drie vragen horen hun andere alternatieven te houden, gevonden %', n;
  END IF;
END
$do$;

COMMIT;
