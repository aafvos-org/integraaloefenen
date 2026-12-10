-- =============================================================================
-- Haal het kapotte alternatief 'is C' (=C) weg bij de h11-wortelvraag
-- f(x) = 10x*sqrt(x) (INT-1012).
--
-- In answer_alternatives stond '10(2)/(5)x^(2)sqrt(x)=C': een door Gemini
-- goedgekeurde schrijfwijze met '=C' in plaats van '+C'. Dat is geen geldige
-- primitieve-notatie en answersMatch/zelfdeFunctie keurt dit ook niet goed
-- als wiskundig gelijk aan het antwoord; het werkte alleen als letterlijke
-- stringmatch. Het canonieke antwoord '4x^2 sqrt(x) + c' klopt en blijft
-- staan; na deze migratie heeft de vraag geen alternatieven meer.
--
-- Herkenning is het vraag-id zelf: dit id is hetzelfde op elke omgeving
-- omdat de oefenvragen uit supabase/migrations/ komen, niet uit seed.sql.
--
-- Twee keer draaien haalt niets extra weg: het alternatief staat er dan al
-- niet meer.
-- =============================================================================

BEGIN;

UPDATE public.questions_new AS q
SET answer_alternatives = array_remove(q.answer_alternatives, '10(2)/(5)x^(2)sqrt(x)=C')
WHERE q.id = '5bd7a21f-6afa-47da-8455-9a1cf005e227'
  AND '10(2)/(5)x^(2)sqrt(x)=C' = ANY (q.answer_alternatives);

DO $do$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new q
  WHERE q.id = '5bd7a21f-6afa-47da-8455-9a1cf005e227'
    AND q.answer = '4x^2 sqrt(x) + c';
  IF n <> 1 THEN
    RAISE EXCEPTION 'De vraag met het goede antwoord hoort te blijven, gevonden %', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new q, unnest(q.answer_alternatives) AS alt
  WHERE alt ~ '= *[Cc]' AND alt !~ '\+ *[Cc]';
  IF n <> 0 THEN
    RAISE EXCEPTION 'Er staat nog een alternatief met =C i.p.v. +C, gevonden %', n;
  END IF;
END
$do$;

COMMIT;
