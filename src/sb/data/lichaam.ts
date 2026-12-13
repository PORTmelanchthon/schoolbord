// Nederlandse uitleg bij de organen in de widget "Menselijk lichaam" (vo-niveau, aansluitend op Binas-termen).
// De orgaannamen komen uit public/anatomie/anatomie.json (scripts/anatomie/maak-anatomie.py).

export interface StelselInfo {
  id: string;
  naam: string;
  kleur: string;
  uitleg: string;
}

export const STELSELS: StelselInfo[] = [
  {
    id: "skelet",
    naam: "Skelet",
    kleur: "#E6DCC3",
    uitleg:
      "Botten geven het lichaam stevigheid, beschermen organen en vormen samen met spieren het bewegingsapparaat. In het rode beenmerg worden bloedcellen gemaakt.",
  },
  {
    id: "spieren",
    naam: "Spieren",
    kleur: "#B4554C",
    uitleg:
      "Skeletspieren trekken samen en bewegen zo via pezen de botten. Een spier kan alleen trekken, niet duwen; daarom werken spieren in paren (antagonisten).",
  },
  {
    id: "hart",
    naam: "Hart",
    kleur: "#C0463E",
    uitleg: "Het hart pompt het bloed rond door de grote en de kleine bloedsomloop.",
  },
  {
    id: "bloedvaten",
    naam: "Bloedvaten",
    kleur: "#C8423A",
    uitleg:
      "Slagaders (rood) voeren bloed van het hart af, aders (blauw) voeren het terug naar het hart.",
  },
  {
    id: "ademhaling",
    naam: "Ademhaling",
    kleur: "#D88C98",
    uitleg:
      "Via neus, keelholte, strottenhoofd, luchtpijp en bronchiën komt lucht in de longen. Daar vindt de gaswisseling plaats: zuurstof in het bloed, koolstofdioxide eruit. Het longweefsel zelf zit niet in dit model, alleen de luchtwegen.",
  },
  {
    id: "vertering",
    naam: "Spijsvertering",
    kleur: "#D6A06A",
    uitleg:
      "Het verteringskanaal breekt voedsel af tot kleine moleculen die in de dunne darm in het bloed worden opgenomen. Lever, galblaas en alvleesklier helpen daarbij.",
  },
  {
    id: "uitscheiding",
    naam: "Uitscheiding",
    kleur: "#9E4E42",
    uitleg:
      "De nieren filteren afvalstoffen zoals ureum uit het bloed. De urine gaat via de urineleiders naar de blaas en via de plasbuis naar buiten.",
  },
  {
    id: "zenuwen",
    naam: "Hersenen en zenuwen",
    kleur: "#E3BE5C",
    uitleg:
      "Het zenuwstelsel verwerkt informatie van de zintuigen en stuurt spieren en klieren aan.",
  },
  {
    id: "zintuigen",
    naam: "Zintuigen",
    kleur: "#9CC3CF",
    uitleg: "Zintuigen zetten prikkels om in impulsen die via zenuwen naar de hersenen gaan.",
  },
  {
    id: "hormonen",
    naam: "Hormonen en afweer",
    kleur: "#8DAF79",
    uitleg:
      "Hormoonklieren geven hormonen af aan het bloed. Milt en zwezerik horen bij het afweersysteem. De schildklier zit niet in dit model.",
  },
  {
    id: "voortplanting",
    naam: "Voortplanting",
    kleur: "#C69C8B",
    uitleg:
      "Zaadballen maken zaadcellen en testosteron; eierstokken maken eicellen en de hormonen oestrogeen en progesteron.",
  },
  {
    id: "huid",
    naam: "Huid",
    kleur: "#E8BFA2",
    uitleg: "De huid beschermt het lichaam en helpt de temperatuur te regelen.",
  },
  {
    id: "zwangerschap",
    naam: "Zwangerschap",
    kleur: "#C98BA0",
    uitleg:
      "Placenta, navelstreng en vruchtvlies van een zwangerschap. Het kind zelf zit niet in dit model.",
  },
];

/** Eigen kleur voor organen die je in de les naast elkaar wilt kunnen onderscheiden. */
export const ORGAAN_KLEUR: Record<string, string> = {
  Lever: "#8E3B30",
  Galblaas: "#5E8E3B",
  Galwegen: "#6E9A48",
  Maag: "#E2A58C",
  Alvleesklier: "#E8C47C",
  "Dunne darm": "#EAA88F",
  "Dikke darm": "#C68C66",
  "Wormvormig aanhangsel": "#C68C66",
  Endeldarm: "#B67C58",
  Slokdarm: "#D79A86",
  Tong: "#D7837E",
  Speekselklier: "#E3C08E",
  Nier: "#9E4E42",
  Urineleider: "#D7B46A",
  Urineblaas: "#D9A86C",
  Plasbuis: "#D9A86C",
  Luchtpijp: "#E2E6EA",
  Bronchiën: "#D88C98",
  Strottenhoofd: "#DCE2E6",
  "Grote hersenen": "#E8B9B0",
  "Kleine hersenen": "#D9A296",
  Hersenstam: "#D4A38A",
  Thalamus: "#E0C07A",
  Hypothalamus: "#E0C07A",
  Hersenholten: "#8FB9D6",
  Ruggenmerg: "#8FB9D6",
  Oogzenuw: "#E3BE5C",
  Milt: "#7D3B57",
  Zwezerik: "#B7A27A",
  Bijnier: "#D8A64C",
  Middenrif: "#9A4A43",
  Longen: "#E79AA6",
  Baarmoeder: "#C9707C",
  Eierstok: "#E4B07A",
  Eileider: "#D99A8C",
  Vagina: "#C98290",
  Borst: "#EFC1A6",
  "Banden van baarmoeder en eierstok": "#E8D3C8",
  Lymfeknoop: "#8DAF79",
  Keelamandel: "#C78A86",
  Hersenvliezen: "#D9C7B8",
  Kniegewricht: "#DCE6E1",
  Botweefsel: "#E6DCC3",
  Placenta: "#A8485A",
  Navelstreng: "#C9C2E0",
  Vruchtvlies: "#BFD8E6",
  Achillespees: "#E9E4D6",
  "Band of pees": "#DCE6E1",
};

const ROOD = "#C8423A",
  BLAUW = "#3E6FB0";

/** Kleur van een onderdeel: slagaders rood, aders blauw, anders orgaan- of stelselkleur. */
export function deelKleur(stelsel: string, orgaan: string, vat?: "s" | "a"): string {
  // Longslagader vervoert zuurstofarm bloed (blauw), longader zuurstofrijk bloed (rood).
  if (orgaan === "Longader") return ROOD;
  if (orgaan === "Longslagader") return BLAUW;
  if (vat === "s") return ROOD;
  if (vat === "a") return BLAUW;
  return ORGAAN_KLEUR[orgaan] ?? STELSELS.find((s) => s.id === stelsel)?.kleur ?? "#BBBBBB";
}

const ONTBREEKT = " (Niet alles hiervan zit in dit model.)";

export const UITLEG: Record<string, string> = {
  // Hart en bloedvaten
  Hart: "Spierpomp met vier ruimtes: twee boezems en twee kamers. De rechterhelft pompt bloed naar de longen (kleine bloedsomloop), de linkerhelft naar de rest van het lichaam (grote bloedsomloop). Hartkleppen zorgen dat het bloed maar één kant op stroomt.",
  Kransvaten:
    "Kransslagaders brengen zuurstofrijk bloed naar de hartspier zelf, kransaders voeren het weer af. Raakt een kransslagader verstopt, dan krijgt een deel van de hartspier te weinig zuurstof: een hartinfarct.",
  Aorta:
    "De grootste slagader. Ze begint bij de linkerkamer en vertakt naar het hele lichaam (grote bloedsomloop).",
  Longslagader:
    "Voert zuurstofarm bloed van de rechterkamer naar de longen. De enige slagader met zuurstofarm bloed (daarom blauw gekleurd).",
  Longader:
    "Voert zuurstofrijk bloed van de longen naar de linkerboezem. De enige ader met zuurstofrijk bloed (daarom rood gekleurd).",
  "Bovenste holle ader":
    "Voert zuurstofarm bloed uit hoofd, hals en armen terug naar de rechterboezem.",
  "Onderste holle ader": "Voert zuurstofarm bloed uit romp en benen terug naar de rechterboezem.",
  Poortader:
    "Voert bloed met opgenomen voedingsstoffen van darmen, maag en milt naar de lever. De lever verwerkt die stoffen eerst, voordat het bloed verder stroomt.",
  Leverslagader: "Brengt zuurstofrijk bloed naar de lever.",
  Leverader: "Voert bloed uit de lever naar de onderste holle ader.",
  Nierslagader: "Brengt bloed naar de nier om gefilterd te worden.",
  Nierader: "Voert gefilterd bloed uit de nier terug naar de onderste holle ader.",
  Halsslagader: "Brengt bloed naar hoofd en hersenen. In je hals kun je hier je hartslag voelen.",
  Halsader: "Voert bloed uit hoofd en hersenen terug naar het hart.",
  Ondersleutelbeenslagader: "Slagader onder het sleutelbeen die bloed naar de arm brengt.",
  Hersenslagader:
    "Slagaders die de hersenen van zuurstof en glucose voorzien. Raakt er een verstopt of knapt er een, dan ontstaat een beroerte.",
  Buikslagader: "Korte slagader uit de aorta die bloed brengt naar maag, lever en milt.",
  Darmbloedvaten:
    "Slagaders brengen bloed naar de darmen; aders voeren het bloed met opgenomen voedingsstoffen via de poortader naar de lever.",
  "Oppervlakkige beenader":
    "Lange ader vlak onder de huid van het been. Werken de kleppen niet goed, dan ontstaan spataderen.",
  Slagader:
    "Slagaders voeren bloed van het hart af. Ze hebben een dikke, elastische en gespierde wand, omdat de bloeddruk er hoog is.",
  Ader: "Aders voeren bloed naar het hart terug. Ze hebben een dunnere wand en vaak kleppen, zodat het bloed niet terugstroomt.",
  // Ademhaling
  Luchtpijp:
    "Buis van het strottenhoofd naar de bronchiën. Kraakbeenringen houden hem open; slijm en trilharen vangen stof en ziektekiemen.",
  Bronchiën:
    "De luchtpijp splitst in twee hoofdbronchiën die in de longen steeds verder vertakken tot bronchiolen en longblaasjes. In de longblaasjes vindt de gaswisseling plaats. Het longweefsel zelf zit niet in dit model, alleen de luchtwegen.",
  Strottenhoofd:
    "Bovenste deel van de luchtweg met de stembanden. Het strotklepje sluit de luchtpijp af als je slikt, zodat voedsel in de slokdarm komt.",
  Keelholte:
    "Ruimte achter neus en mond waar luchtweg en voedselweg kruisen. De keelspieren duwen voedsel bij het slikken naar de slokdarm.",
  Neus: "In de neusholte wordt ingeademde lucht verwarmd, bevochtigd en gefilterd.",
  // Vertering
  Tong: "Spier die voedsel mengt met speeksel en naar achteren duwt bij het slikken. Op de tong zitten smaakknoppen.",
  Speekselklier: "Maakt speeksel met het enzym amylase, dat de vertering van zetmeel begint.",
  Slokdarm: "Spierbuis die voedsel met peristaltische bewegingen van de keel naar de maag brengt.",
  Maag: "Maagsap met zoutzuur en het enzym pepsine begint de vertering van eiwitten. Het zoutzuur doodt ook ziektekiemen.",
  "Dunne darm":
    "Ongeveer 6 meter lang: twaalfvingerige darm, nuchtere darm en kronkeldarm. Met alvleessap en gal wordt de vertering afgemaakt en via de darmvlokken worden voedingsstoffen in het bloed opgenomen.",
  "Dikke darm":
    "Neemt water en zouten op uit de onverteerde resten. Bacteriën in de dikke darm maken onder andere vitamine K." +
    ONTBREEKT,
  "Wormvormig aanhangsel":
    "De blindedarm is het eerste stukje van de dikke darm. Daaraan hangt het wormvormig aanhangsel; een ontsteking daarvan heet in de volksmond blindedarmontsteking.",
  Endeldarm:
    "Laatste deel van de dikke darm. Hier wordt ontlasting bewaard tot je naar de wc gaat; een kringspier sluit de anus af.",
  Darmscheil:
    "Vlies dat de darmen aan de achterwand van de buik ophangt. Er lopen bloedvaten en zenuwen doorheen.",
  Lever:
    "Grootste klier van het lichaam. Maakt gal, slaat glucose op als glycogeen, breekt giftige stoffen af en maakt ureum. In dit model is de lever opgedeeld in segmenten.",
  Galblaas:
    "Bewaart gal uit de lever en geeft die af aan de twaalfvingerige darm. Gal emulgeert vetten: het verdeelt vet in kleine druppeltjes.",
  Galwegen: "Buisjes die gal van de lever naar de galblaas en de twaalfvingerige darm voeren.",
  Alvleesklier:
    "Maakt alvleessap met verteringsenzymen voor de dunne darm. Daarnaast maakt hij de hormonen insuline en glucagon, die het glucosegehalte van het bloed regelen.",
  // Uitscheiding
  Nier: "Filtert het bloed: ureum, overtollig zout en water worden eruit gehaald. Zo ontstaat urine. De nieren regelen daarmee ook de hoeveelheid water in het lichaam.",
  Urineleider: "Buis die urine van de nier naar de urineblaas brengt.",
  Urineblaas: "Rekbare blaas die urine bewaart. Een kringspier houdt hem dicht tot je plast.",
  Plasbuis: "Voert urine van de blaas naar buiten. Bij de man gaat ook het sperma erdoor.",
  // Voortplanting
  Zaadbal:
    "Maakt zaadcellen en het hormoon testosteron. Ligt buiten de buik, omdat zaadcellen zich het best ontwikkelen bij een iets lagere temperatuur.",
  Bijbal: "Hier rijpen de zaadcellen en worden ze bewaard.",
  Zaadleider: "Buis die zaadcellen van de bijbal naar de plasbuis brengt.",
  Zaadblaasje: "Maakt een suikerrijke vloeistof die zaadcellen energie geeft om te zwemmen.",
  Prostaat: "Klier die een deel van het zaadvocht maakt.",
  Penis: "Bij seksuele opwinding vullen de zwellichamen zich met bloed (erectie).",
  // Hormonen en afweer
  Bijnier:
    "Hormoonklier boven op de nier. Maakt onder andere adrenaline, het hormoon dat je lichaam klaarmaakt voor actie bij schrik of stress.",
  Hypofyse:
    "Kleine hormoonklier onder de hersenen die veel andere hormoonklieren aanstuurt. Wordt zelf aangestuurd door de hypothalamus.",
  Pijnappelklier: "Maakt melatonine, dat het slaap-waakritme regelt.",
  Zwezerik:
    "Hier rijpen T-cellen, witte bloedcellen van het afweersysteem. De zwezerik (thymus) is groot bij kinderen en krimpt na de puberteit.",
  Milt: "Ruimt oude rode bloedcellen op en speelt een rol in de afweer.",
  // Huid
  Huid: "Het grootste orgaan. Beschermt tegen uitdroging en ziektekiemen, helpt de temperatuur te regelen (zweten, bloedvaten wijder of nauwer) en bevat zintuigen voor tast, druk, pijn en temperatuur.",
  Haar: "Haren groeien uit haarzakjes in de huid en helpen warmte vast te houden.",
  Lip: "Lippen zijn rijk aan tastzintuigen en bloedvaatjes; daarom zijn ze rood.",
  // Zintuigen
  Oog: "Licht valt door hoornvlies, pupil en lens op het netvlies. Staafjes en kegeltjes zetten licht om in impulsen die via de oogzenuw naar de hersenen gaan. Het straallichaam maakt de lens boller of platter (accommoderen).",
  Oogspieren:
    "Zes spieren per oog draaien de oogbol, zodat je kunt kijken zonder je hoofd te bewegen.",
  Traanapparaat:
    "De traanklier maakt traanvocht dat het hoornvlies vochtig en schoon houdt. Het vocht loopt via het traankanaal af naar de neus.",
  Oor: "De oorschelp vangt geluid op en leidt het de gehoorgang in. Het middenoor en het binnenoor zitten niet in dit model.",
  // Hersenen en zenuwen
  "Grote hersenen":
    "De buitenste laag, de hersenschors, bestaat uit grijze stof. Hier liggen centra voor bewuste waarneming, denken, taal, geheugen en het aansturen van spieren. De twee hersenhelften zijn verbonden door de hersenbalk.",
  "Kleine hersenen":
    "Regelen het evenwicht en zorgen dat bewegingen soepel en gecoördineerd verlopen.",
  Hersenstam:
    "Verbindt de hersenen met het ruggenmerg. Regelt automatische functies zoals ademhaling, hartslag en slikken.",
  Hypothalamus:
    "Regelt onder andere lichaamstemperatuur, honger en dorst, en stuurt de hypofyse aan.",
  Thalamus:
    "Schakelstation dat informatie van de zintuigen doorstuurt naar de juiste plek in de hersenschors.",
  Hersenholten:
    "In de hersenholten zit hersenvocht. Dat beschermt de hersenen tegen schokken en voert stoffen aan en af.",
  Ruggenmerg:
    "Het ruggenmerg loopt in de wervelkolom en verbindt de hersenen met de rest van het lichaam. Ook reflexen lopen via het ruggenmerg. In dit model zit alleen het smalle kanaal in het midden.",
  Oogzenuw:
    "Voert impulsen van het netvlies naar de hersenen. Achter de ogen kruisen de oogzenuwen gedeeltelijk.",
  "Zenuwen rond het oog":
    "Zenuwen die de oogspieren aansturen en gevoel geven aan oog en voorhoofd. De andere zenuwen van het lichaam zitten niet in dit model.",
  // Skelet
  Schedel: "Beschermt de hersenen. De platte botten zijn met naden aan elkaar vastgegroeid.",
  Onderkaak: "Het enige beweegbare bot van de schedel.",
  Tongbeen: "Hoefijzervormig botje in de hals waar tong- en halsspieren aan vastzitten.",
  Gebit:
    "Een volwassen gebit heeft 32 tanden en kiezen: snijtanden om af te bijten, hoektanden om vast te houden en kiezen om te kauwen. In dit model ontbreken de verstandskiezen.",
  Wervelkolom:
    "7 halswervels, 12 borstwervels, 5 lendenwervels, het heiligbeen en het staartbeen. Beschermt het ruggenmerg; tussenwervelschijven van kraakbeen vangen schokken op.",
  Ribben:
    "Twaalf paar ribben beschermen hart en longen en bewegen mee bij de borstademhaling. De meeste zitten met ribkraakbeen vast aan het borstbeen; ribpaar 11 en 12 niet (zwevende ribben).",
  Borstbeen: "Plat bot midden op de borst waar de ribben via kraakbeen aan vastzitten.",
  Sleutelbeen: "Verbindt het schouderblad met het borstbeen.",
  Schouderblad:
    "Plat, driehoekig bot aan de achterkant van de schouder. Vormt samen met het opperarmbeen het schoudergewricht (kogelgewricht).",
  Opperarmbeen: "Bot van de bovenarm, tussen schouder en elleboog.",
  Spaakbeen: "Onderarmbot aan de duimkant. Draait om de ellepijp als je je hand omdraait.",
  Ellepijp:
    "Onderarmbot aan de pinkkant. Vormt samen met het opperarmbeen de elleboog (scharniergewricht).",
  Handwortelbeentjes: "Acht kleine botjes in de pols.",
  Middenhandsbeentjes: "Vijf botjes in de handpalm.",
  Vingerkootjes: "Elke vinger heeft drie kootjes, de duim twee.",
  Heupbeen: "Vormt samen met het heiligbeen het bekken. Het heupgewricht is een kogelgewricht.",
  Dijbeen: "Het langste en sterkste bot van het lichaam.",
  Knieschijf: "Klein bot in de pees van de dijspier, aan de voorkant van de knie.",
  Scheenbeen: "Het dikke bot aan de voorkant van het onderbeen; draagt het gewicht.",
  Kuitbeen: "Het dunne bot aan de buitenkant van het onderbeen.",
  Voetwortelbeentjes: "Zeven botjes in de voet, waaronder het hielbeen en het sprongbeen.",
  Middenvoetsbeentjes: "Vijf lange botjes in de voet tussen voetwortel en tenen.",
  Teenkootjes: "Elke teen heeft drie kootjes, de grote teen twee.",
  Achillespees: "De sterkste pees van het lichaam: verbindt de kuitspier met het hielbeen.",
  "Band of pees":
    "Pezen verbinden spieren met botten. Banden (ligamenten) verbinden botten met elkaar bij een gewricht.",
  // Spieren
  Middenrif:
    "Koepelvormige spier onder de longen. Bij het inademen trekt het middenrif samen en wordt platter, zodat de borstholte groter wordt (buikademhaling).",
  Tussenribspieren: "Bewegen de ribben omhoog en omlaag bij de borstademhaling.",
  Biceps:
    "Buigt de arm in de elleboog. Biceps en triceps zijn antagonisten: als de een samentrekt, ontspant de ander.",
  Triceps: "Strekt de arm in de elleboog. Antagonist van de biceps.",
  Quadriceps:
    "Vierhoofdige spier aan de voorkant van de dij: strekt de knie. Antagonist van de hamstrings.",
  Hamstrings: "Spieren aan de achterkant van de dij: buigen de knie. Antagonist van de quadriceps.",
  Kuitspier: "Trekt via de achillespees aan het hielbeen, zodat je op je tenen kunt staan.",
  Bilspieren:
    "Strekken het been in de heup, bijvoorbeeld bij traplopen en opstaan. De grote bilspier is de grootste spier van het lichaam.",
  Deltaspier: "Driehoekige spier over de schouder die de arm zijwaarts optilt.",
  "Grote borstspier": "Trekt de arm naar voren en naar het lichaam toe.",
  Monnikskapspier: "Grote spier in nek en bovenrug die schouders en hoofd beweegt.",
  Buikspieren: "Beschermen de buikorganen en buigen en draaien de romp." + ONTBREEKT,
  Rugstrekkers: "Lange spieren langs de wervelkolom die de rug rechtop houden.",
};

Object.assign(UITLEG, {
  Longen:
    "Twee longen in de borstholte, elk opgedeeld in kwabben en segmenten. In de longblaasjes gaat zuurstof uit de lucht het bloed in en koolstofdioxide eruit (gaswisseling). Doorzichtig getekend, zodat je bronchiën en hart ziet.",
  Baarmoeder:
    "Holle spier waarin een bevruchte eicel innestelt en uitgroeit tot een baby. Het slijmvlies groeit elke cyclus aan en wordt bij de menstruatie afgestoten. De baarmoederhals sluit de baarmoeder af naar de vagina.",
  Eierstok:
    "Maakt eicellen en de hormonen oestrogeen en progesteron. Bij de eisprong komt een rijpe eicel vrij.",
  Eileider:
    "Vangt met de franjes de eicel op en brengt hem naar de baarmoeder. Meestal vindt de bevruchting in de eileider plaats.",
  Vagina: "Verbindt de baarmoederhals met de buitenkant. Ook het geboortekanaal.",
  Borst:
    "In de borst liggen melkklieren in kwabben, omgeven door vetweefsel. Na een bevalling maken de melkklieren moedermelk, die via melkgangen naar de tepel gaat.",
  "Banden van baarmoeder en eierstok":
    "Banden en vliezen die baarmoeder, eileiders en eierstokken op hun plek houden.",
  Lymfeknoop:
    "In lymfeknopen worden ziekteverwekkers uit de lymfe gefilterd en door witte bloedcellen aangepakt. Bij een infectie kunnen ze opzwellen.",
  Keelamandel:
    "Afweerorgaan achter in de keel dat ziekteverwekkers uit voedsel en lucht onderschept.",
  Blindedarm:
    "Het eerste stukje van de dikke darm, waar de dunne darm in uitkomt. Daaraan hangt het wormvormig aanhangsel.",
  Hersenvliezen:
    "Vliezen rond hersenen en ruggenmerg die ze beschermen. Een ontsteking heet hersenvliesontsteking.",
  Kniegewricht:
    "Scharniergewricht tussen dijbeen en scheenbeen. Kruisbanden en zijbanden houden het stabiel, de menisci vangen schokken op.",
  Botweefsel:
    "Bot bestaat uit compact botweefsel aan de buitenkant en sponsachtig botweefsel aan de binnenkant.",
  Placenta:
    "Hier wisselen het bloed van moeder en kind stoffen uit, zonder dat het bloed zich mengt: zuurstof en voedingsstoffen naar het kind, afvalstoffen naar de moeder.",
  Navelstreng: "Verbindt het kind met de placenta. Twee slagaders en één ader lopen erdoorheen.",
  Vruchtvlies: "Vlies rond het kind, gevuld met vruchtwater dat het kind beschermt tegen stoten. Het kind zelf zit niet in dit model, daarom zie je hier alleen de lege zak.",
} satisfies Record<string, string>);

export const SPIER_UITLEG =
  "Skeletspier: trekt samen en beweegt zo via een pees een bot. Een spier kan alleen trekken, niet duwen; daarom werken spieren in paren.";

export function uitlegVoor(stelsel: string, orgaan: string): string {
  return (
    UITLEG[orgaan] ??
    (stelsel === "spieren" ? SPIER_UITLEG : (STELSELS.find((s) => s.id === stelsel)?.uitleg ?? ""))
  );
}

/** Organen waar leerlingen naar zoeken maar die niet in het model zitten. */
export const ONTBREKEND: Record<string, string> = {
  Longen: "Het longweefsel zit niet in dit model. Zet Ademhaling aan voor luchtpijp en bronchiën.",
  Schildklier: "De schildklier zit niet in dit model.",
  Baarmoeder: "Het model is van een man; vrouwelijke voortplantingsorganen zitten er niet in.",
  Eierstok: "Het model is van een man; vrouwelijke voortplantingsorganen zitten er niet in.",
  Eileider: "Het model is van een man; vrouwelijke voortplantingsorganen zitten er niet in.",
  Vagina: "Het model is van een man; vrouwelijke voortplantingsorganen zitten er niet in.",
  Middenoor: "Het middenoor (gehoorbeentjes, trommelvlies) zit niet in dit model.",
  Trommelvlies: "Het middenoor (gehoorbeentjes, trommelvlies) zit niet in dit model.",
  Slakkenhuis: "Het binnenoor zit niet in dit model.",
};

/** Delen die doorzichtig getekend worden, zodat je de organen erachter ziet. */
export function isDoorzichtig(stelsel: string, d: { o: string; d?: string }) {
  return stelsel === "huid" || d.o === "Longen" || (d.o === "Borst" && d.d === "vetweefsel");
}

/** Wat ontbreekt in het vrouwelijke model (HuBMAP-organenset). */
export const ONTBREKEND_VROUW: Record<string, string> = {
  Schildklier: "De schildklier zit niet in dit model.",
  Schedel:
    "Het vrouwelijke model heeft alleen wervelkolom en benen als skelet. Kies Man voor het hele skelet.",
  Ribben:
    "Het vrouwelijke model heeft alleen wervelkolom en benen als skelet. Kies Man voor het hele skelet.",
  Spieren: "Het vrouwelijke model heeft bijna geen spieren. Kies Man voor alle spieren.",
  Maag: "De maag zit niet in het vrouwelijke model. Kies Man.",
  Slokdarm: "De slokdarm zit niet in het vrouwelijke model. Kies Man.",
  Zaadbal: "Kies Man voor de mannelijke voortplantingsorganen.",
  Prostaat: "Kies Man voor de mannelijke voortplantingsorganen.",
};
