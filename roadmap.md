# Ronde: 2D-schoolatlas en vloeiend Schoolbord
- [ ] Woordwolk A–F: wachtkamer, anonimiteit, deelname sluiten en leerlingen verwijderen
- [ ] Woordwolk A–F: verbergen/herstellen, uitlichten, privé-inzenders en woorden samenvoegen
- [ ] Woordwolk A–F: volgende vraag, timer, PNG en herverbinden zonder dubbele deelname
- [ ] Woordwolk A–F: taalfilter, quota en woorden delen standaard uit
- [ ] Woordwolk A–F: telefoonpagina en één-widgetweergave op mobiel; desktop behouden
- [ ] Woordwolk A–F: tests en echte ronde met twee leerlingbrowsers controleren
- [x] Woordwolk: namenlobby met vooraf goedkeuren, daarna anonieme woorden op het bord
- [x] Rechtstreeks meedoen via QR, privéoverzicht op eigen apparaat, taalfilter en export
- [x] Woordwolkregels en privéberichtgrens getest (15 nieuwe tests); bestaande bordtests blijven slagen
- [ ] Echte docent-leerlingronde volledig controleren — geblokkeerd: testbrowser genereert geen bruikbare WebRTC-netwerkverbinding, ook bij een losse lokale verbindingstest. Namenlobby en mobiele meedoenpagina laden; alleen de verbindingshandshake is echt getest, geen live antwoorden tussen apparaten.
- [x] Bestaande kaartfout herstellen en 50m Equal Earth-kaartlogica delen
- [x] Achtergrondkiezer: basis, papier, vectorkaarten, wandkaart, eigen upload
- [x] Per-klas achtergronden, dimmen, weergave, vergrendelen en zoom
- [x] Aardrijkskunde: stromen, reliëf, zeeën, plaatgrenzen, breedtelijnen, blinde kaart en quiz
- [x] Aardlagen: doorsnede, niet-lineaire diepte, op schaal/uitvergroot, convectie
- [x] Widgets centreren, kop/menu passend, touchknoppen, live schaling en relatieve posities
- [x] Tests en echte bediening op telefoon, laptop, digibord en 4K

- [x] Vakachtergronden verwijderd; alleen Wereldkaart NL als kaartachtergrond
- [x] Convectie uit aardlagen
- [x] Geobronnen-animaties (platentektoniek, ITCZ) in Aardrijkskunde

## Grenzen van deze oplevering
- PB2002 specificeert alleen subductie; overige grenssoorten blijven bewust onbekend. Volledige drie-soortenweergave wacht op een betrouwbare getypeerde dataset.
- De geüploade wandkaart is 1920 × 1019; grotere varianten voegen geen oorspronkelijke details toe.
- Getest: 52 tests, achtergronden kiezen/uploaden/herladen, atlasquiz, aardlagen, fullscreen en 14 schermformaten. Niet volledig getest: alle widgets tegelijk, 25 MB-upload, alle zoom/DPR-combinaties en beeldsnelheid.
- [x] Kruisje op leeg-bord-melding
- [x] Widgets Aardrijkskunde en Kaarten naar nieuwe categorie verplaatsen
- [x] Krijtbord en prikbord herstellen, geselecteerde stijl/namen leesbaar houden en kaartlagen zonder horizontale overloop

## Praktische bediening
- [x] Vensterknoppen direct zichtbaar; dubbelklik vergroten/herstellen; echt schermvullend met terugweg
- [x] Verplaatsbaar dock en widgetkiezer, geïntegreerde tekenbediening en wisselen naar bedienen
- [x] Alle borden resetten, laatste klas verwijderen en back-up van alle borden/instellingen exporteren en herstellen
- [x] Leesbaar logo, rustige scrollbalken en afdekvlak
- [x] 68 tests; browserbediening van vergroten/herstellen, dubbelklik, inklappen/uitklappen, tekenen over vastgezet venster, dock/menu verslepen, export/reset/import en afdekken; schermbeelden op 1366×768, 1920×1080 en 390×844

### Grenzen van deze ronde
- Back-ups bevatten bordgegevens en instellingen, geen lokaal opgeslagen PDF’s of viewer-afbeeldingen; dit staat bij export en herstel.
- De browsercontrole is geen praktijktest met collega's of een fysiek digibord. Niet alle afzonderlijke widgets en externe animaties zijn opnieuw getest.

## Leesbare documenten voor de klas
- [x] PDF en afbeeldingen standaard op breedte, met hele-pagina-overzicht en gewone touch-scroll
- [x] Vorig/volgend deel, zoom en scherpe PDF-weergave bij vergroten
- [x] Bediening, paginawissel en herstel controleren op laptop en telefoon
- Controle: 8 tests geslaagd; driepagina-PDF openen, schermvullend lezen, deelknoppen, paginawissel, zoom, herladen en vervangen door afbeelding; 1366×768 en 393×706 gecontroleerd zonder browserfouten. Geen fysieke klas-/digibordtest; lage-resolutie screenshots krijgen door vergroten geen extra detail.

## Huidige ronde
- [x] Inhoudswidgets naast elkaar op volle hoogte, compacte tools in een smalle zijstrook
- [x] Gedeelde widgetranden gekoppeld schalen zonder overlap, met minimumafmetingen
- [x] Indeling en horizontaal/verticaal schalen testen en in het bord controleren
- Controle: 87 tests geslaagd; Lesplanning/Vandaag/Geluidsmeter toevoegen, rangschikken, gedeelde randen horizontaal en verticaal verslepen, maten na herladen behouden en telefoonbreedte gecontroleerd zonder browserfouten. Geen fysiek digibord getest.
- [x] PORT-logo: witte hoekjes weg, letters wit op transparant voor oranje balk
- [x] Klas-kiezerknop meekleurt met gekleurde bovenbalk
- [x] Schoollogo-keuzes in het instellingenmenu; bovenbalk kleurt mee met automatische contrastkleur
- [x] Achtergrond gekoppeld aan school: wit bij Schiebroek/Bergschenhoek/PORT, blauw bij Melanchthon
- [x] Broeikaseffect: bos altijd zichtbaar en neemt CO₂ op; kappen stopt de opname
- [x] Landcodes zonder hulpbibliotheek; wit scherm opgelost
- [x] Lesplanning: minuten intypen en een al begonnen les terugwerkend starten
- [x] Widgets randloos in rust met zwevend bedieningsbalkje bij aantikken
- [x] Notities → Tekst met opmaakbalk: lettergrootte, vet/cursief/onderstreept, uitlijning, achtergrond en wissen
- Controle: 78 tests geslaagd; browserbediening van randloos in rust, balkje bij aantikken met vier knoppen, opmaakbalk bij typen, A+ van 24 naar 28 en beide verdwijnen bij tik ernaast. Geen fysieke klas- of digibordtest.
