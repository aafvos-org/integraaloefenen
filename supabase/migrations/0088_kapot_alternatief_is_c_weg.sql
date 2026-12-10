-- =============================================================================
-- Haal het kapotte alternatief 'is C' (=C) weg bij de h11-wortelvraag
-- f(x) = 10x*sqrt(x) (INT-1012).
--
-- In answer_alternatives stond '10(2)/(5)x^(2)sqrt(x)=C': een door Gemini
-- goedgekeurde schrijfwijze met '=C' in plaats van '+C'. Dat is geen geldige
-- primitieve-notatie en answersMatch/zelfdeFunctie keurt dit ook niet goed
-- als wiskundig gelijk aan het antwoord; het werkte alleen als letterlijke
-- stringmatch. Het canonieke antwoord '4x^2 sqrt(x) + c' bij deze vraag klopt
-- en blijft staan.
--
-- Deze vraag is AI-gegenereerd en staat niet met een vast id in
-- supabase/migrations/ (het id ontstaat pas bij invoegen, dus verschilt per
-- omgeving). Herkenning is daarom de tekst van het kapotte alternatief zelf;
-- op een lege lokale Supabase bestaat de vraag niet en raakt deze migratie
-- dan niets.
--
-- Twee keer draaien haalt niets extra weg: het alternatief staat er dan al
-- niet meer.
-- =============================================================================

BEGIN;

UPDATE public.questions_new AS q
SET answer_alternatives = array_remove(q.answer_alternatives, '10(2)/(5)x^(2)sqrt(x)=C')
WHERE '10(2)/(5)x^(2)sqrt(x)=C' = ANY (q.answer_alternatives);

DO $do$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new q, unnest(q.answer_alternatives) AS alt
  WHERE alt ~ '= *[Cc]' AND alt !~ '\+ *[Cc]';
  IF n <> 0 THEN
    RAISE EXCEPTION 'Er staat nog een alternatief met =C i.p.v. +C, gevonden %', n;
  END IF;
END
$do$;

COMMIT;
