# Verkeer EBKH

Webapp voor de vliegveldoverste van Keiheuvel (EBKH, Balen): live vliegverkeer op een kaart, met het circuit van de actieve baan, de Keiheuvel area, de CTR Kleine-Brogel en een alarm bij (dreigende) overtredingen.

Eén statische pagina (`index.html`), werkt als PWA op gsm en tablet: in de browser openen en "Toevoegen aan beginscherm".

## Bronnen

- FLARM: Open Glider Network (`live.glidernet.org`), rechtstreeks vanuit de browser. Toestellen met no-track in de OGN-database (`ddb.glidernet.org`) worden niet getoond, toestellen met no-ident als "anoniem". De database wordt één keer per dag geladen.
- Transponder (ADS-B): adsb.fi, met adsb.lol als reserve. Die sturen geen CORS-header, dus loopt dit via een eigen Cloudflare Worker (zie onder).
- QNH: METAR van EBBL, EHEH of EBAW (aviationweather.gov), ook via de Worker. Handmatig QNH als terugval.

## Hoogtes

Alles staat in meter boven het veld (AD ELEV 123 ft = 37 m, VAC 19-FEB-2026).
FLARM geeft GPS-hoogte boven zeeniveau. Transponders geven drukhoogte op 1013,25 hPa; die wordt omgerekend met 27,6 ft per hPa naar de actuele QNH. Zonder drukhoogte valt de app terug op de GNSS-hoogte min 46 m geoïde.

## Circuits

De circuits komen rechtstreeks uit de vectoren van de VAC (AD 2.PVT-EBKH-VAC.01, 19-FEB-2026): motor 1000 ft AGL (blauw) en zwever 750 ft AGL (groen), linkercircuits, 07 aan de noordkant en 25 aan de zuidkant. Het zwevercircuit heeft een downwind 500 m naast de baan; het motorcircuit is veel groter.

## Landingslijst

Links (op een gsm onderaan) staat een chronologische lijst met een aftelklok tot het einde van de finale van de actieve baan.
Een toestel komt pas in de lijst als het echt aan zijn landing begint:
- zwever: op het rechte stuk van de downwind (minstens 300 m naast de baanas), onder de instaphoogte (standaard 270 m boven het veld, instelbaar: hout ca. 250 m, kunststof ca. 200 m) en niet klimmend. Zwevers die in de buurt van de downwind blijven hangen, hoger vliegen of naast de finale naar de downwind vliegen, komen er dus niet in;
- motor: op crosswind, downwind of base onder 450 m, of laag (onder 600 m) op weg naar het begin van de downwind;
- beide: recht op de finale (koers langs de baan, dicht bij de as, laag).
Daarna volgt het toestel het circuit alleen nog vooruit, zodat het niet naar het einde van de finale kan springen. Het valt uit de lijst als het 15 s klimt, te hoog gaat of 20 s het pad kwijt is.
De tijd is de resterende weglengte langs het circuit gedeeld door de grondsnelheid (zwever 80 tot 145 km/u, motor 110 tot 215 km/u), afgevlakt zodat ze niet springt. Ligt een aankomst minder dan 1 minuut na de vorige, dan kleurt de regel oranje. Rechts staat de tijd na het vorige toestel (bij het eerste niets). Daarnaast staat waar de voorligger zich bevindt volgens de klok, gezien vanuit de vliegrichting van het toestel (12h = recht vooruit, 3h = rechts). Een legende staat boven de kolommen. Na de landing blijft "geland" 1 minuut staan. Tik op een regel om het toestel te tonen.

## Alarm

Per toestel wordt de positie om de 10 s vooruit voorspeld tot de ingestelde tijd (standaard 90 s), met koers, snelheid en stijgen of dalen. Er is alarm als het toestel nu of in die voorspelling:

- in de CTR Kleine-Brogel komt, buiten de Keiheuvel area;
- in de area boven de max. hoogte Brogel van vandaag vliegt (niet ingevuld = de TMA-hoogte);
- buiten de area boven de TMA vliegt (vast 2500 ft AMSL = 725 m boven het veld).

Staat de area uit, dan is de hele CTR verboden en geldt de TMA ook boven de area.

Lieren: als "Zwevers actief" aan staat, geeft het kruisen van de baan (plus 300 m aan elk eind) onder 2000 ft QNH alarm, voorspeld of echt. Opstijgen en landen langs de baan (koers binnen 30° van de baanas) telt niet als kruisen. Dit geldt voor al het verkeer onder de alarmgrens, ook transponderverkeer.

Tegen pendelen: het alarm gaat pas uit na 30 s aaneen veilig, met een marge van 300 m en 50 m in de hele voorspelling.
Alarmen staan rechts, één kaartje per toestel. Dempen: tik op het kaartje of op het rode toestel. Een gedempt toestel staat links in het rood (in de landingslijst of onder "Gedempte alarmen"); tik erop om het alarm terug te tonen. Een gedempt toestel blijft gedempt tot het 3 minuten aaneen veilig is. Alleen een echte overtreding (niet meer dreigend) meldt een gedempt toestel nog één keer kort (geluid en 5 s een kaartje met gele rand).
Transponderverkeer geeft standaard geen alarm (verkeersvliegtuigen en militairen in de CTR); dat kan aan in de instellingen. Verkeer meer dan 300 m boven de TMA (725 m) of de max. area van vandaag (de hoogste van de twee) wordt niet getoond en telt niet mee: verkeersvliegtuigen op grote hoogte storen zo niet.

Demomodus (instellingen): zeven nagebootste toestellen. Een zwever klimt in de area door de max. hoogte, een motor vliegt ten zuiden van de area de CTR in, een motor klimt in het noordwesten door de TMA, een zwever vliegt het zwevercircuit en een motor het motorcircuit (beide in de landingslijst), een zwever komt laag terug uit de area, en een motor kruist de baan op 1200 ft (lieralarm).

## Cloudflare Worker zetten (gratis, eenmalig, ca. 10 minuten)

1. Maak een gratis account op https://dash.cloudflare.com/sign-up en bevestig het e-mailadres.
2. Kies links "Workers & Pages", dan "Create" en "Create Worker" (sjabloon "Hello World").
3. Geef als naam `ebkh-verkeer` en klik "Deploy".
4. Klik "Edit code", wis alles en plak de inhoud van `worker/worker.js`. Klik "Deploy".
5. Het adres staat bovenaan, bv. `https://ebkh-verkeer.<jouw-naam>.workers.dev`. Test in de browser: `<adres>/metar?ids=EBBL` moet JSON tonen.
6. Open de app, tandwiel, en plak het adres bij "Worker-adres". Onderaan verschijnt "ADS-B" en de QNH komt uit de METAR.

Staat sinds 2/12: `https://ebkh-verkeer.bramvanuytven.workers.dev` (account van Bram). Dat adres staat standaard in de app.

Het gratis plan geeft 100 000 oproepen per dag. Eén scherm vraagt om de 10 s ADS-B en om de 10 min METAR: ongeveer 9 000 per dag, genoeg voor een tiental schermen tegelijk.
Wil je de app ook lokaal testen met de Worker, dan staat `http://localhost:8765` al in `TOEGELATEN` bovenaan `worker.js`.

## Lokaal testen

```
python -m http.server 8765
```

Open dan http://localhost:8765.

## Later

Botsingswaarschuwing met de kortste afstand (CPA), vooral motorverkeer tegen zwevers.

Alleen ter ondersteuning: geen vervanging van uitkijken of de radio.
