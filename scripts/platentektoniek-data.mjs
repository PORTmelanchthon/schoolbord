// Bouwt public/animaties/data/platentektoniek.json uit open bronnen.
// Bronnen (eerst downloaden naar een map, die als argument meegeven):
//   PB2002_plates.json, PB2002_steps.json  Bird (2003), via github.com/fraxen/tectonicplates (ODC-BY)
//   earthquakes-23k.csv                    USGS/NEIC M>=5,5 1965-2016, via github.com/plotly/datasets
//   volcanoes_near_cities.csv              Smithsonian GVP Holocene-vulkanen, via Live Atlas (CC BY 4.0)
// Land: world-atlas (Natural Earth, publiek domein) uit node_modules.
// Gebruik: node scripts/platentektoniek-data.mjs /pad/naar/bronnen
import fs from "node:fs";
import path from "node:path";
import { geoEqualEarth, geoPath, geoArea, geoInterpolate, geoDistance } from "d3-geo";
import { feature } from "topojson-client";

const dir = process.argv[2] ?? "/tmp/pt";
const lees = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const W = 1000;

// Kleine PB2002-platen samengevoegd tot de platen uit het lesmateriaal (zoals het geobronnen-origineel).
const HOOFD = {
  AM: "EU", YA: "EU", SU: "EU", ON: "EU", BU: "EU",
  // Egeïsche en Anatolische plaat samen als "Grieks-Turkse plaat", Somalische plaat bij de Afrikaanse plaat (zoals het origineel).
  AS: "GT", AT: "GT", SO: "AF",
  OK: "NA", AP: "SA", ND: "SA", PM: "CA", RI: "CO", GP: "NZ", JZ: "NZ", EA: "PA", CL: "PA",
  MA: "PS", SW: "SC", SL: "AN",
  IN: "IA", AU: "IA", BH: "IA", BR: "IA", BS: "IA", CR: "IA", FT: "IA", KE: "IA", MN: "IA", MO: "IA",
  MS: "IA", NB: "IA", NH: "IA", NI: "IA", SB: "IA", SS: "IA", TI: "IA", TO: "IA", WL: "IA",
};
const hoofd = (c) => HOOFD[c] ?? c;
// Grenzen binnen een samengevoegde plaat die wel getoond worden als "onzekere plaatgrens".
// Alleen de grens Afrika-Somalië (Oost-Afrikaanse Slenk) als onzeker; grenzen tussen samengevoegde platen worden niet getekend.
const ONZEKER = new Set(["AF-SO", "SO-AF"]);

const NAAM = {
  AF: "Afrikaanse plaat", AN: "Antarctische plaat", AR: "Arabische plaat", IA: "Indisch-Australische plaat",
  CA: "Caribische plaat", CO: "Cocosplaat", EU: "Euraziatische plaat", PS: "Filipijnse plaat",
  JF: "Juan-de-Fucaplaat", NZ: "Nazcaplaat", NA: "Noord-Amerikaanse plaat", PA: "Pacifische plaat",
  SC: "Scotiaplaat", GT: "Grieks-Turkse plaat", SA: "Zuid-Amerikaanse plaat",
};

const proj = geoEqualEarth().rotate([-10, 0]).fitWidth(W, { type: "Sphere" });
const pad = geoPath(proj).digits(1);
const [[, y0], [, y1]] = pad.bounds({ type: "Sphere" });
const H = Math.ceil(y1 - y0);
proj.translate([proj.translate()[0], proj.translate()[1] - y0]);
const pt = (lon, lat) => proj([lon, lat]).map((v) => Math.round(v * 10) / 10);

// d3 verwacht ringen met de klok mee; PB2002 is andersom. Draai om als het vlak groter dan een halve bol is.
function goedeRichting(geom) {
  const g = JSON.parse(JSON.stringify(geom));
  if (geoArea(g) > 2 * Math.PI) {
    if (g.type === "Polygon") g.coordinates = g.coordinates.map((r) => r.slice().reverse());
    else g.coordinates = g.coordinates.map((p) => p.map((r) => r.slice().reverse()));
  }
  return g;
}

// Platen
const plates = JSON.parse(lees("PB2002_plates.json"));
const platen = {};
for (const f of plates.features) {
  const code = hoofd(f.properties.Code);
  const d = pad(goedeRichting(f.geometry));
  if (d) (platen[code] ??= []).push(d);
}

// Naamplek per plaat: handmatig gekozen (lon, lat) zodat de naam midden op de plaat staat.
const NAAMPLEK = {
  AF: [18, 8], AN: [40, -76], AR: [46, 22], IA: [105, -32], CA: [-74, 14], CO: [-95, 6],
  EU: [75, 55], PS: [134, 18], JF: [-150, 44], NZ: [-88, -22], NA: [-95, 52], PA: [172, 12],
  SC: [-45, -58], GT: [33, 47.5], SA: [-55, -12],
};
// Kleine platen: naam ernaast met een lijntje naar de plaat (zoals het origineel).
const NAAR = { GT: [32.5, 39] };
const namen = Object.entries(NAAMPLEK).map(([c, [lo, la]]) => ({ code: c, naam: NAAM[c], xy: pt(lo, la), ...(NAAR[c] ? { naar: pt(...NAAR[c]) } : {}) }));

// Plaatgrenzen uit de PB2002-stappen, samengevoegd tot lijnstukken per grens en soort.
const steps = JSON.parse(lees("PB2002_steps.json")).features.map((f) => f.properties).sort((a, b) => a.SEQNUM - b.SEQNUM);
const SOORT = { SUB: "con", OCB: "con", CCB: "con", OSR: "div", CRB: "div", OTF: "tra", CTF: "tra" };
const segmenten = [];
let huidig = null;
for (const s of steps) {
  const [a, b] = s.PLATEBOUND.split(/[-\\/]/);
  const intern = hoofd(a) === hoofd(b);
  let soort = SOORT[s.STEPCLASS];
  if (intern) {
    if (!ONZEKER.has(`${a}-${b}`)) { huidig = null; continue; }
    soort = "onz";
  }
  if (a === "AF" && b === "SO") soort = "onz";
  if (a === "SO" && b === "AF") soort = "onz";
  const sleutel = `${hoofd(a)}-${hoofd(b)}|${soort}|${s.STEPCLASS}`;
  const p0 = [s.STARTLONG, s.STARTLAT], p1 = [s.FINALLONG, s.FINALLAT];
  const doorloop = huidig && huidig.sleutel === sleutel && huidig.eind[0] === p0[0] && huidig.eind[1] === p0[1];
  if (!doorloop) {
    huidig = { sleutel, a: hoofd(a), b: hoofd(b), soort, klasse: s.STEPCLASS, coords: [p0], snelheid: [], conv: [], km: 0 };
    segmenten.push(huidig);
  }
  huidig.coords.push(p1);
  huidig.eind = p1;
  huidig.snelheid.push(s.VELOCITYLE);
  huidig.conv.push(s.VELOCITYDI);
  huidig.km += s.STEPLENGTH;
}
const gem = (r) => r.reduce((x, y) => x + y, 0) / r.length;
const grenzen = segmenten.map((g) => ({
  d: pad({ type: "LineString", coordinates: g.coords }),
  s: g.soort, k: g.klasse, a: g.a, b: g.b,
  v: Math.round(gem(g.snelheid)) / 10, // cm per jaar
  dv: Math.round(gem(g.conv)) / 10, // + uit elkaar, - naar elkaar toe
})).filter((g) => g.d);

// Plaatbeweging: pijlen aan weerszijden van de grens, om de ~1400 km, beweging t.o.v. de buurplaat.
// PB2002: snelheid = rechter plaat t.o.v. linker plaat (gezien in looprichting van de stap).
const pijlen = [];
let afstand = 700;
for (const s of steps) {
  const [a, b] = s.PLATEBOUND.split(/[-\\/]/);
  if (hoofd(a) === hoofd(b) || (a === "AF" && b === "SO") || (a === "SO" && b === "AF")) continue;
  afstand += s.STEPLENGTH;
  if (afstand < 1400) continue;
  afstand = 0;
  const midden = geoInterpolate([s.STARTLONG, s.STARTLAT], [s.FINALLONG, s.FINALLAT])(0.5);
  const verschuif = (p, az, km) => {
    const r = km / 6371, la = (p[1] * Math.PI) / 180, lo = (p[0] * Math.PI) / 180, t = (az * Math.PI) / 180;
    const la2 = Math.asin(Math.sin(la) * Math.cos(r) + Math.cos(la) * Math.sin(r) * Math.cos(t));
    const lo2 = lo + Math.atan2(Math.sin(t) * Math.sin(r) * Math.cos(la), Math.cos(r) - Math.sin(la) * Math.sin(la2));
    return [(lo2 * 180) / Math.PI, (la2 * 180) / Math.PI];
  };
  const v = s.VELOCITYLE; // mm/jaar
  const klasse = v < 50 ? 1 : v <= 100 ? 2 : 3;
  for (const [kant, richting] of [[90, s.VELOCITYAZ], [-90, s.VELOCITYAZ + 180]]) {
    const plek = verschuif(midden, s.AZIMUTHCEN + kant, 260);
    const kop = verschuif(plek, richting, 400);
    const p = proj(plek), q = proj(kop);
    if (!p || !q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 60) continue; // over de kaartrand
    const hoek = Math.round((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI);
    pijlen.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, hoek, klasse]);
  }
}

// Aardbevingen M > 6, 1971-2021 (USGS/NEIC): tot en met 2016 uit de plotly-catalogus,
// 2017-2021 uit scripts/data/aardbevingen-2017-2021.txt (USGS ComCat, zelfde grens M > 6).
const bevingen = [];
for (const r of lees("earthquakes-23k.csv").trim().split("\n").slice(1)) {
  const [datum, la, lo, m] = r.split(",");
  const jaar = +datum.slice(-4);
  if (jaar < 1971 || jaar > 2016 || +m <= 6) continue;
  const [x, y] = pt(+lo, +la);
  bevingen.push([x, y, +m >= 8 ? 3 : +m >= 7 ? 2 : 1]);
}

for (const r of fs.readFileSync("scripts/data/aardbevingen-2017-2021.txt", "utf8").split("\n")[1].trim().split(";")) {
  const [la, lo, k] = r.split(",").map(Number);
  const [x, y] = pt(lo, la);
  bevingen.push([x, y, k]);
}

// Vulkanen (Smithsonian GVP): actief = uitbarsting in 2000 of later.
function csv(t) {
  const rijen = [];
  let rij = [], veld = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { veld += '"'; i++; } else q = false; } else veld += c; }
    else if (c === '"') q = true;
    else if (c === ",") { rij.push(veld); veld = ""; }
    else if (c === "\n") { rij.push(veld); rijen.push(rij); rij = []; veld = ""; }
    else veld += c;
  }
  if (veld || rij.length) { rij.push(veld); rijen.push(rij); }
  const kop = rijen.shift();
  return rijen.map((r) => Object.fromEntries(kop.map((k, i) => [k, r[i]])));
}
// Zonder het GVP-bestand blijven de vulkanen uit de vorige versie van de data staan (die hangen niet af van de platen).
const vorige = fs.existsSync("public/animaties/data/platentektoniek.json") ? JSON.parse(fs.readFileSync("public/animaties/data/platentektoniek.json", "utf8")) : null;
const heeftGvp = fs.existsSync(path.join(dir, "volcanoes_near_cities.csv"));
const vulkanen = heeftGvp ? csv(lees("volcanoes_near_cities.csv")) : [];
const actief = !heeftGvp ? vorige.actief : vulkanen.filter((v) => v.last_eruption_year && +v.last_eruption_year >= 2000).map((v) => pt(+v.longitude, +v.latitude));

// Voorbeeldvulkanen voor "vulkaantypes" (zelfde keuze als het origineel); type en ligging uit GVP.
const VOORBEELD = ["Fagradalsfjall", "Vesuvius", "Santorini", "Sao Jorge", "Mauna Loa", "Popocatepetl", "Wolf", "Cameroon", "Nyamulagira", "Meru", "Fournaise, Piton de la", "Pinatubo", "Krakatau", "Semeru", "Tambora", "Hunga Tonga-Hunga Ha'apai"];
const voorbeelden = heeftGvp ? [] : vorige.voorbeelden;
for (const naam of heeftGvp ? VOORBEELD : []) {
  const v = vulkanen.find((x) => x.volcano === naam);
  if (!v) continue;
  voorbeelden.push({ naam: v.volcano, xy: pt(+v.longitude, +v.latitude), type: v.volcano_type, ligging: v.tectonic_setting, laatste: v.last_eruption_year, land: v.country });
}
const gemist = !heeftGvp ? [] : VOORBEELD.filter((n) => !vulkanen.some((x) => x.volcano === n));

// Land (Natural Earth 1:50m) en randen
const land50 = JSON.parse(fs.readFileSync("node_modules/world-atlas/land-50m.json", "utf8"));
const land = pad(feature(land50, land50.objects.land));
const bol = pad({ type: "Sphere" });

const uit = { W, H, bol, land, platen, namen, grenzen, pijlen, bevingen, actief, voorbeelden };
fs.mkdirSync("public/animaties/data", { recursive: true });
fs.writeFileSync("public/animaties/data/platentektoniek.json", JSON.stringify(uit));
console.log({ H, grenzen: grenzen.length, pijlen: pijlen.length, bevingen: bevingen.length, actief: actief.length, voorbeelden: voorbeelden.map((v) => v.naam), gemist, kb: Math.round(JSON.stringify(uit).length / 1024) });
