import { describe, expect, it } from 'vitest'

import { answersMatch, normalizeAnswer } from './engine'

// =====================================================================
// Nakijken: wanneer telt een antwoord meteen als goed?
//
// Dit is de controle vóór de AI. Alles wat hier al goed gerekend wordt,
// kost geen Gemini-aanroep. Wat hier niet doorkomt, gaat naar de AI-stap
// (zie src/lib/ai/stub.ts voor het testpad daarvan).
// =====================================================================
describe('answersMatch', () => {
  it('rekent een exact gelijk antwoord goed', () => {
    expect(answersMatch('1/3x^3 + c', '1/3x^3 + c')).toBe(true)
  })

  it('negeert spaties en hoofdletters', () => {
    expect(answersMatch('  1/3 X^3 + C ', '1/3x^3+c')).toBe(true)
  })

  it('rekent een weggelaten maalteken goed', () => {
    expect(answersMatch('2*ln(x)', '2ln(x)')).toBe(true)
    expect(answersMatch('2·ln(x)', '2ln(x)')).toBe(true)
  })

  it('plakt twee getallen niet aan elkaar bij een maalteken', () => {
    expect(answersMatch('2*3', '6')).toBe(true)
    expect(answersMatch('1/2*3', '1,5')).toBe(true)
    expect(answersMatch('1/2·3', '1,5')).toBe(true)
    expect(answersMatch('2*e^3*5', '10e^3')).toBe(true)
    expect(answersMatch('1/2*x^2', '0,5x^2')).toBe(true)
    // en fout blijft fout
    expect(answersMatch('2*3', '23')).toBe(false)
  })

  it('rekent haakjes om een simpele exponent goed', () => {
    expect(answersMatch('x^(-1)', 'x^-1')).toBe(true)
    expect(answersMatch('e^(x)', 'e^x')).toBe(true)
  })

  it('laat haakjes om een samengestelde exponent staan', () => {
    // e^(x+1) is iets anders dan e^x + 1; dat mag niet samenvallen.
    expect(answersMatch('e^(x+1)', 'e^x+1')).toBe(false)
  })

  it('rekent x^1 gelijk aan x', () => {
    expect(answersMatch('5x^1', '5x')).toBe(true)
  })

  it('rekent het lange minteken als gewoon minteken', () => {
    expect(answersMatch('3x−2', '3x-2')).toBe(true)
  })

  it('rekent +- als minteken', () => {
    expect(answersMatch('3x+-2', '3x-2')).toBe(true)
  })

  it('negeert onzichtbare tekens uit plakwerk (INT-941)', () => {
    // zero-width space (U+200B): komt mee uit editors en telefoontoetsenborden
    const zws = '\u200B'
    expect(answersMatch(`4/3${zws} ${zws} ln(3x+2)+c`, '4ln|3x + 2|/3 + c')).toBe(true)
    expect(normalizeAnswer(`x${zws}^2`)).toBe(normalizeAnswer('x^2'))
    // ∣ (U+2223, deelbaarheidsstreep) die Gemini soms als absoluutstreep gebruikt
    expect(answersMatch('4ln\u22233x+2\u2223/3+c', '4ln|3x+2|/3 + c')).toBe(true)
  })

  it('rekent schoolnotatie f^n(x) gelijk aan (f(x))^n', () => {
    // Op school schrijf je ln^2(x) voor (ln(x))^2 (INT-690).
    expect(answersMatch('x ln(x)^2 - 2x ln(x) + 2x + c', 'x ln^2(x) - 2x ln(x) + 2x + c')).toBe(
      true,
    )
    expect(answersMatch('3 sin(x)^2 cos(x)', '3 sin^2(x) cos(x)')).toBe(true)
    // ook zonder + c
    expect(answersMatch('x ln(x)^2 - 2x ln(x) + 2x', 'x ln^2(x) - 2x ln(x) + 2x')).toBe(true)
    expect(answersMatch('1/2 arctan(x)^2', '1/2 arctan^2(x) + c')).toBe(true)
    expect(answersMatch('1/3 arcsin(x)^3', '1/3 arcsin^3(x) + c')).toBe(true)
  })

  it('rekent een alternatieve schrijfwijze uit de vraag goed', () => {
    // De alternatieven staan bij de vraag in de database; daar belandt ook
    // wat de AI-controle eerder als "anders opgeschreven" heeft goedgekeurd.
    expect(answersMatch('x^3/3 + c', '1/3x^3 + c', ['x^3/3 + c'])).toBe(true)
  })

  it('rekent een fout antwoord fout', () => {
    expect(answersMatch('x^2', '1/3x^3 + c')).toBe(false)
    expect(answersMatch('', '1/3x^3 + c')).toBe(false)
  })

  it('rekent een primitieve zonder + c goed', () => {
    // Zonder integratieconstante is de primitieve nog steeds een goede
    // primitieve. In content/ staat de constante er met opzet niet bij, in de
    // database vaak wel; die twee horen samen te vallen.
    expect(answersMatch('1/3x^3', '1/3x^3 + c')).toBe(true)
    expect(answersMatch('x^3', 'x^3 + c')).toBe(true)
    expect(answersMatch('x^3 + C', 'x^3')).toBe(true)
    expect(answersMatch('-cos(x)', '-cos(x) + c')).toBe(true)
    // ook met een min ervoor: F - c is net zo goed een primitieve
    expect(answersMatch('x^3', 'x^3 - c')).toBe(true)
  })

  it('rekent een dubbele of vermenigvuldigde integratieconstante goed (INT-1011)', () => {
    // Per ongeluk twee keer + c getypt, of + 2c: beide zijn nog steeds één
    // willekeurige constante, dus nog steeds een goede primitieve.
    expect(answersMatch('-2/x+c+5/(3x^3)+c', '-2/x+5/(3x^3)+c')).toBe(true)
    expect(answersMatch('-2/x+5/(3x^3)+2c', '-2/x+5/(3x^3)+c')).toBe(true)
  })

  it('haalt een c binnen haakjes niet weg: dat is geen integratieconstante', () => {
    // Een c diep in de formule verandert de functie echt, dus mag niet als
    // "losse constante" verdwijnen - anders zou een fout antwoord goed
    // gerekend worden (Controleur, INT-1011).
    expect(answersMatch('ln(x+c)', 'ln(x) + c')).toBe(false)
    expect(answersMatch('e^(x+c)', 'e^x + c')).toBe(false)
    expect(answersMatch('sin(x+c)', 'sin(x) + c')).toBe(false)
    expect(answersMatch('(x+c)^2', 'x^2 + c')).toBe(false)
    expect(answersMatch('cos(x+c)', 'cos(x) + c')).toBe(false)
    expect(answersMatch('arctan(x+c)', 'arctan(x) + c')).toBe(false)
  })

  it('rekent een andere, even geldige constante bij + c goed', () => {
    // Bij een onbepaalde integraal loopt c over alle getallen: F(x) + c en
    // F(x) - 1 + c zijn precies dezelfde verzameling primitieven. Wie via de
    // substitutie g = x + 1 primitiveert, houdt die -1 over (INT-362).
    expect(answersMatch('(x+1)*ln(x+1)-x-1+c', '(x+1)ln(x+1) - x + c')).toBe(true)
    expect(answersMatch('(x+1)*ln(x+1)-x+5+c', '(x+1)ln(x+1) - x + c')).toBe(true)
    expect(answersMatch('1/3x^3 + 2 + c', '1/3x^3 + c')).toBe(true)
    // ook zonder dat de leerling zelf + c opschrijft
    expect(answersMatch('1/3x^3 + 2', '1/3x^3 + c')).toBe(true)
    // maar een andere functie blijft fout, ook met + c erbij
    expect(answersMatch('1/3x^3 + 2x + c', '1/3x^3 + c')).toBe(false)
  })

  it('keurt bij een verhouding geen los getal of breuk goed (INT-816)', () => {
    // '2/1' als alternatief zou '2' numeriek laten matchen via zelfdeFunctie —
    // een verhouding is geen functie, dus dat mag niet.
    expect(answersMatch('2', '2 : 1', ['2:1', '2/1'])).toBe(false)
    expect(answersMatch('0.5', '1 : 2', ['1:2', '1/2'])).toBe(false)
    expect(answersMatch('2:1', '2 : 1', ['2:1'])).toBe(true)
  })

  it('keurt los "geen" niet goed bij "geen oplossing" (INT-942)', () => {
    // De migratie haalt 'geen' uit answer_alternatives; dit zijn de
    // alternatieven die daarna overblijven.
    const alternatieven = ['er is geen oplossing', 'geen oplossingen']
    expect(answersMatch('geen', 'geen oplossing', alternatieven)).toBe(false)
    expect(answersMatch('geen oplossing', 'geen oplossing', alternatieven)).toBe(true)
  })

  it('geeft geen vrije constante weg zonder + c in het goede antwoord', () => {
    // Hier hoort geen integratieconstante bij, dus een getal ernaast is fout.
    expect(answersMatch('p=5', 'p=2')).toBe(false)
    expect(answersMatch('5 + c', '2')).toBe(false)
    expect(answersMatch('ln(2) - 1 + c', 'ln(2)')).toBe(false)
    expect(answersMatch('x^3 + 1', 'x^3')).toBe(false)
  })

  it('rekent dezelfde functie anders opgeschreven goed', () => {
    // De drie gevallen uit de echte data (INT-79).
    expect(answersMatch('x^3', 'x^3 + c')).toBe(true)
    expect(answersMatch('((3x+4)^(6))/(18)', '(3x+4)^6 / 18 + c')).toBe(true)
    expect(answersMatch('x^-1-x^-2-x^-3', '1/x - 1/x^2 - 1/x^3 + c')).toBe(true)
  })

  it('rekent andere schrijfwijzen van dezelfde primitieve goed', () => {
    expect(answersMatch('x^3/3', '1/3x^3 + c')).toBe(true)
    expect(answersMatch('(1/2)x^2', '0,5x^2 + c')).toBe(true)
    expect(answersMatch('2sqrt(x)', '2x^(1/2) + c')).toBe(true)
    expect(answersMatch('e^(2x)/2', '1/2e^(2x) + c')).toBe(true)
  })

  it('slaat niet door naar een fout antwoord', () => {
    expect(answersMatch('x^3', 'x^4 + c')).toBe(false)
    // een losse c is geen antwoord
    expect(answersMatch('c', 'x^3 + c')).toBe(false)
    expect(answersMatch('c', 'c')).toBe(true) // alleen nog via de tekst
    expect(answersMatch('1/3x^3', 'x^3 + c')).toBe(false)
    expect(answersMatch('ln(x)', 'ln(-x) + c')).toBe(false)
    expect(answersMatch('sqrt(x^2)', 'x + c')).toBe(false)
    // een bepaalde integraal blijft een exact getal
    expect(answersMatch('0,69', 'ln(2)')).toBe(false)
    expect(answersMatch('5', '7')).toBe(false)
  })

  it('rekent een getal dat uitkomt op hetzelfde goed', () => {
    expect(answersMatch('6/18', '1/3')).toBe(true)
    expect(answersMatch('2ln(2)', 'ln(4)')).toBe(true)
  })

  it('leest de wetenschappelijke notatie van een rekenmachine', () => {
    expect(answersMatch('1e5', '100000')).toBe(true)
    expect(answersMatch('2,5e3', '2500')).toBe(true)
    expect(answersMatch('1e5', '13,59')).toBe(false)
    // een teken achter de e houdt de constante van Euler: 2e - 3, niet 0,002
    expect(answersMatch('2e-3', '-3 + 2e')).toBe(true)
    expect(answersMatch('2e-3', '0,002')).toBe(false)
  })

  it('kent arctan, arcsin en arccos, ook zonder + c', () => {
    // In de les en in de database staan de schoolnamen. De rekenmachine
    // kende alleen atan, asin en acos, waardoor een goed antwoord zonder
    // + c niet doorgerekend werd en als fout telde.
    expect(answersMatch('arctan(x)', 'arctan(x) + c')).toBe(true)
    expect(answersMatch('arcsin(x)', 'arcsin(x) + c')).toBe(true)
    expect(answersMatch('arccos(x)', 'arccos(x) + c')).toBe(true)
    expect(answersMatch('2arctan(x)', '2*arctan(x)+c')).toBe(true)
    expect(answersMatch('atan(x)', 'arctan(x)')).toBe(true)
    expect(answersMatch('asin(x)', 'arcsin(x) + c')).toBe(true)
    expect(answersMatch('acos(x)', 'arccos(x)')).toBe(true)
    expect(answersMatch('arcsin(x)', 'arctan(x) + c')).toBe(false)
  })

  it('rekent arcsin(nx) goed bij een smal domein, ook anders geschreven (INT-940)', () => {
    // arcsin(3x) bestaat alleen op |x| ≤ 1/3, arcsin(4x) alleen op |x| ≤ 1/4:
    // te weinig van de vaste proefpunten lagen daarbinnen om twee
    // schrijfwijzen van dezelfde primitieve te herkennen.
    expect(answersMatch('arcsin(3x)/3 + c', '1/3 arcsin(3x) + c')).toBe(true)
    expect(answersMatch('(1/3)arcsin(3x) + c', '1/3 arcsin(3x) + c')).toBe(true)
    expect(answersMatch('arcsin(4x)/4 + c', '1/4 arcsin(4x) + c')).toBe(true)
    expect(answersMatch('1/4 asin(4x) + c', '1/4 arcsin(4x) + c')).toBe(true)
    expect(answersMatch('0,25 arcsin(4x) + c', '1/4 arcsin(4x) + c')).toBe(true)
    // ook zonder + c aan de kant van de leerling
    expect(answersMatch('1/4 arcsin(4x)', '1/4 arcsin(4x) + c')).toBe(true)
    // en een primitieve met partieel integreren, ook met een smal domein
    expect(
      answersMatch(
        'x arcsin(3x) + 1/3 sqrt(1 - 9x^2) + c',
        'x*arcsin(3x) + 1/3*sqrt(1-9x^2) + c',
      ),
    ).toBe(true)
    // een echt fout antwoord blijft fout
    expect(answersMatch('1/5 arcsin(4x) + c', '1/4 arcsin(4x) + c')).toBe(false)
  })

  it('herkent de schoolnotatie voor een breuk in een ln of een macht (INT-695)', () => {
    // Op papier staat een breuk met de teller boven de noemer. Op één regel
    // zet een leerling daar losse haakjes omheen, zonder te bedenken dat de
    // rekenmachine `ln(1)/(3)` leest als "ln(1) gedeeld door 3" (0) en niet
    // als `ln(1/3)`.
    expect(answersMatch('ln(1)/(3)', 'ln(1/3)')).toBe(true)
    expect(answersMatch('ln(3)/(2)', 'ln(3/2)')).toBe(true)
    // Diezelfde reflex bij een macht: de noemer hoort nog bij de teller,
    // niet alleen bij de exponent.
    expect(answersMatch('(3)/(2)^(x)', '(3/2)^x')).toBe(true)
    expect(answersMatch('(3)/(2)^x', '(3/2)^x')).toBe(true)
    // De twee herschrijvingen mogen ook samen voorkomen in één antwoord.
    expect(answersMatch('(3)/(2)^(x)/(ln(3)/(2))', '(3/2)^x / ln(3/2)')).toBe(true)
    expect(answersMatch('xln(1)/(3)+2xln(x)-2x', 'xln(x^2/3)-2x')).toBe(true)
    // Een bewust andere breuk blijft gewoon fout: de herschrijving wordt
    // alleen gebruikt als die ook echt bij het goede antwoord past.
    expect(answersMatch('ln(1)/3', 'ln(x)/3')).toBe(false)
    expect(answersMatch('ln(1)/(3)', 'x^2')).toBe(false)
    expect(answersMatch('(3)/(2)^(x)', 'x^2')).toBe(false)
  })

  it('negeert een los sluithaakje dat nergens bij hoort (INT-984)', () => {
    // De letterlijke invoer uit INT-984: bij de tweede term vergat de
    // leerling een openhaakje om de breuk, waardoor de allerlaatste `)`
    // nergens meer bij hoort. De rest van de formule is wél goed.
    expect(
      answersMatch(
        '((3/2)^x)/(ln(3/2))+2x+((2/3)^x)/ln(2/3))+c',
        '(3/2)^x / ln(3/2) + 2x + (2/3)^x / ln(2/3) + c',
      ),
    ).toBe(true)
    // ook zonder de rest van de schoolbreuk-eigenaardigheden erbij
    expect(answersMatch('x^2)', 'x^2')).toBe(true)
    expect(answersMatch('(x+1))*2', '(x+1)*2')).toBe(true)
    // het weghalen van het overschot maakt een echt fout antwoord niet
    // alsnog goed
    expect(answersMatch('x^3)', 'x^2')).toBe(false)
  })

  it('leest een e-macht of grondtal-macht zonder haakjes om de exponent (INT-998)', () => {
    // De drie voorbeeldvragen uit INT-998: schoolnotatie zonder haakjes om
    // een lineaire exponent (e^3x, 2^3x) wordt nu ook goedgekeurd.
    expect(answersMatch('1/3 e^3x +c', 'e^(3x)/3 + c')).toBe(true)
    expect(answersMatch('(2^3x)/(3ln(2))+c', '2^(3x)/(3ln(2))+c')).toBe(true)
    expect(
      answersMatch(
        '4/3 cos(1-3x)+1/4 e^4x +c',
        '4/3 cos(1 - 3x) + e^(4x)/4 + c',
      ),
    ).toBe(true)
    // ook los, zonder de rest van de som eromheen
    expect(answersMatch('e^3x', 'e^(3x)')).toBe(true)
    expect(answersMatch('2^3x', '2^(3x)')).toBe(true)
    // de letterlijke lezing (e^3)*x blijft bestaan waar dat wél het goede
    // antwoord is
    expect(answersMatch('2^3x', '8x')).toBe(true)
    expect(answersMatch('e^3x', '(e^3)*x')).toBe(true)
    // een echt fout antwoord blijft fout
    expect(answersMatch('e^3x', 'e^(3x)/3')).toBe(false)
  })

  it('leest een functienaam zonder haakjes om het argument (INT-697)', () => {
    // lnx en ln6 faalden eerder voor de hele formule (readFormula gaf null),
    // ook als de rest prima leesbaar was. Nu telt dat als ln(x) en ln(6).
    expect(answersMatch('lnx', 'ln(x)')).toBe(true)
    expect(answersMatch('ln6', 'ln(6)')).toBe(true)
    // de letterlijke invoer uit INT-695, nu zonder haakjes om `lnx`
    expect(answersMatch('xln(1)/(3)+2xlnx-2x', 'xln(1)/(3)+2xln(x)-2x')).toBe(true)
    expect(answersMatch('(6^x)/(ln6)', '(6^x)/(ln(6))')).toBe(true)
  })

  it('rekent een kale formule goed bij een beginvoorwaarde-antwoord met F(x) =', () => {
    // INT-644: bij "bereken F(x), grafiek door punt ..." staat het canonieke
    // antwoord in de database als "F(x) = ...", maar het invoerveld heeft
    // daar geen voorvoegsel voor. De leerling typt dus alleen de formule.
    expect(answersMatch('x^2-3x+5', 'F(x) = x^2 - 3x + 5', [])).toBe(true)
    expect(answersMatch('F(x) = x^2 - 3x + 5', 'x^2-3x+5', [])).toBe(true)
    expect(answersMatch('e^x+2', 'F(x) = e^x + 2', [])).toBe(true)
    // de zes vragen uit INT-643 zonder alternatieven
    expect(answersMatch('x^3+7', 'F(x) = x^3 + 7', [])).toBe(true)
    expect(answersMatch('2x^2-x+6', 'F(x) = 2x^2 - x + 6', [])).toBe(true)
    expect(
      answersMatch('x^5/5-2x^3/3+x+6+7/15', 'F(x) = x^5/5 - 2x^3/3 + x + 6 + 7/15', []),
    ).toBe(true)
    expect(answersMatch('2x^2-xln(x)+x-3', 'F(x) = 2x^2 - x ln(x) + x - 3', [])).toBe(true)
    // andere functieletter en variabele
    expect(answersMatch('t^2+1', 'H(t) = t^2 + 1', [])).toBe(true)
    // een echt andere formule blijft fout
    expect(answersMatch('x^2+1', 'F(x) = x^2 + 2', [])).toBe(false)
  })

  it('rekent staafjes hetzelfde als abs', () => {
    expect(answersMatch('ln|x+2|', 'ln(abs(x+2))')).toBe(true)
    expect(answersMatch('ln(|x+2|)', 'ln(abs(x+2))')).toBe(true)
    expect(answersMatch('ln|x+2| + c', 'ln(abs(x+2)) + c')).toBe(true)
    expect(answersMatch('x + 2ln|x+1| + c', 'x + 2ln(abs(x+1)) + c')).toBe(true)
    expect(answersMatch('ln|x+3|', 'ln(abs(x+2))')).toBe(false)
  })

  it('plakt een gemengde breuk niet aan elkaar tot een andere breuk (INT-924)', () => {
    // '21 1/3' is 21 + 1/3 = 64/3. Zonder spatie wordt dat het heel andere
    // '211/3' — dat mag niet alsnog goed gerekend worden via het alternatief.
    expect(answersMatch('211/3', '64/3', ['21 1/3'])).toBe(false)
    expect(answersMatch('21 1/3', '64/3', ['21 1/3'])).toBe(true)
    // zelfde patroon met een factor erachter
    expect(answersMatch('11/2 pi', '3/2 pi', ['1 1/2 pi'])).toBe(false)
    expect(answersMatch('1 1/2 pi', '3/2 pi', ['1 1/2 pi'])).toBe(true)
    // de rest van de gemelde vragen (INT-923)
    expect(answersMatch('31/3', '10/3', ['3 1/3'])).toBe(false)
    expect(answersMatch('111/5', '56/5', ['11 1/5'])).toBe(false)
    expect(answersMatch('462/5', '232/5', ['46 2/5'])).toBe(false)
    expect(answersMatch('1151/5', '576/5', ['115 1/5'])).toBe(false)
    expect(answersMatch('322/3', '98/3', ['32 2/3'])).toBe(false)
    expect(answersMatch('33/4', '15/4', ['3 3/4'])).toBe(false)
    expect(answersMatch('21/3', '7/3', ['2 1/3'])).toBe(false)
    expect(answersMatch('11/3 ln|3x+2|+c', '4ln|3x+2|/3 + c', ['1 1/3 ln|3x+2| + c'])).toBe(
      false,
    )
  })
})

describe('normalizeAnswer', () => {
  it('raakt de inhoud van een functie niet aan', () => {
    expect(normalizeAnswer('ln(x^2+1)')).toBe('ln(x^2+1)')
  })

  it('maakt van een lege invoer een lege tekst', () => {
    expect(normalizeAnswer('   ')).toBe('')
  })

  it('maakt van een geplakt minteken een gewoon minteken', () => {
    // U+2212, wat je meekrijgt als je uit een pdf of uit Word plakt
    expect(normalizeAnswer('−cos(x) + c')).toBe('-cos(x)+c')
  })

  it('maakt van het π-teken gewoon pi', () => {
    expect(normalizeAnswer('π')).toBe('pi')
    expect(normalizeAnswer('2π')).toBe('2pi')
    expect(normalizeAnswer('sin(πx)')).toBe('sin(pix)')
  })

  it('haalt het maalteken weg waar dat niets verandert', () => {
    expect(normalizeAnswer('2 * x')).toBe('2x')
    expect(normalizeAnswer('2 · ln(x)')).toBe('2ln(x)')
    expect(normalizeAnswer('(x+1)*3')).toBe('(x+1)3')
    expect(normalizeAnswer('2*(x+1)')).toBe('2(x+1)')
  })

  it('zet een gemengde breuk om in een som, zodat de spatie niet verdwijnt (INT-924)', () => {
    expect(normalizeAnswer('21 1/3')).toBe('(21+1/3)')
    expect(normalizeAnswer('1 1/2 pi')).toBe('(1+1/2)pi')
    // zonder spatie is het al één breuk en blijft het zo
    expect(normalizeAnswer('211/3')).toBe('211/3')
  })

  it('laat het maalteken staan waar weglaten iets anders betekent', () => {
    // anders wordt dit 1/23 in plaats van 1,5
    expect(normalizeAnswer('1/2*3')).toBe('1/2*3')
    expect(normalizeAnswer('1/2·3')).toBe('1/2*3')
    expect(normalizeAnswer('2*3')).toBe('2*3')
    expect(normalizeAnswer('x²*3')).toBe('x^2*3')
    expect(normalizeAnswer('2*-3')).toBe('2*-3')
  })

  it('maakt van een getypte macht een macht met een dakje', () => {
    expect(normalizeAnswer('x²')).toBe('x^2')
    expect(normalizeAnswer('x³ + c')).toBe('x^3+c')
    // een hele rij machttekens hoort bij één exponent
    expect(normalizeAnswer('x¹⁰')).toBe('x^10')
    expect(normalizeAnswer('x⁻¹')).toBe('x^-1')
    // x^1 blijft gewoon x, net als bij een getypt dakje
    expect(normalizeAnswer('x¹')).toBe('x')
  })
})

describe('antwoorden van het symbolentoetsenbord', () => {
  it('rekent π en pi hetzelfde', () => {
    expect(answersMatch('π', 'pi', [])).toBe(true)
    expect(answersMatch('2π', '2 * pi', [])).toBe(true)
  })

  it('rekent x² en x^2 hetzelfde', () => {
    expect(answersMatch('arcsin(x²) + c', 'arcsin(x^2) + c', [])).toBe(true)
    expect(answersMatch('(1/3)x³ + c', '(1/3) * x^3 + c', [])).toBe(true)
  })

  it('blijft een fout antwoord fout rekenen', () => {
    expect(answersMatch('x²', 'x^3', [])).toBe(false)
  })
})
