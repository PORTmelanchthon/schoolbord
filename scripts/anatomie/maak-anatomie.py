#!/usr/bin/env python3
"""Bouwt public/anatomie/ uit het 3D-model van Human Atlas (BodyParts3D 4.0, CC BY 4.0).

Gebruik:  python3 -I scripts/anatomie/maak-anatomie.py <pad-naar-human-atlas-checkout> public/anatomie

Bron: https://github.com/ashemag/human-atlas (MIT) met geometrie van BodyParts3D
(Database Center for Life Science, CC BY 4.0). Dit script:
  * verdeelt de onderdelen over één bestand per stelsel, zodat de widget alleen laadt wat aan staat;
  * geeft elk onderdeel een Nederlandse orgaannaam en, waar het kan, een Nederlandse detailnaam;
  * corrigeert enkele indelingen uit de bron (bv. hersenholten stonden bij het hart).
"""
import gzip, json, re, struct, sys
from array import array
from pathlib import Path

BRON, DOEL = Path(sys.argv[1]), Path(sys.argv[2])
# Derde argument "vrouw": HuBMAP 3D Reference Organ Set for Female v1.5 (CC BY 4.0), zoals Human Atlas het
# eerder meeleverde (git-geschiedenis van human-atlas, public/models/atlas-female.json).
VROUW = len(sys.argv) > 3 and sys.argv[3] == "vrouw"

# ---------- Stelsels zoals de widget ze toont ----------
STELSELS = {
    "skelet": "Skelet", "spieren": "Spieren", "hart": "Hart", "bloedvaten": "Bloedvaten",
    "zenuwen": "Hersenen en zenuwen", "zintuigen": "Zintuigen", "ademhaling": "Ademhaling",
    "vertering": "Spijsvertering", "uitscheiding": "Uitscheiding", "hormonen": "Hormonen en afweer",
    "voortplanting": "Voortplanting", "huid": "Huid", "zwangerschap": "Zwangerschap",
}
BRON_STELSEL = {
    "skeletal": "skelet", "connective": "skelet", "muscular": "spieren", "cardiac": "hart",
    "arterial": "bloedvaten", "venous": "bloedvaten", "nervous": "zenuwen", "sensory": "zintuigen",
    "respiratory": "ademhaling", "digestive": "vertering", "urinary": "uitscheiding",
    "endocrine": "hormonen", "lymphatic": "hormonen", "reproductive": "voortplanting", "integumentary": "huid", "pregnancy": "zwangerschap",
}

RANG = {"first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5, "sixth": 6, "seventh": 7,
        "eighth": 8, "ninth": 9, "tenth": 10, "eleventh": 11, "twelfth": 12}

def rang(n: str) -> str:
    m = re.search(r"\b(" + "|".join(RANG) + r")\b", n)
    return str(RANG[m.group(1)]) if m else ""

R_EERST = []
def eerst(pat, orgaan, detail=None, stelsel=None):
    R_EERST.append((re.compile(pat), orgaan, detail, stelsel))

# ---------- Extra regels voor het vrouwelijke model (HuBMAP-namen), gaan voor de rest ----------
eerst(r"bronchopulmonary segment", "Longen", "longsegment", "ademhaling")
eerst(r"lung hilus", "Longen", "longwortel (hier gaan bronchiën en bloedvaten de long in)", "ademhaling")
eerst(r"carina of trachea|trachea cartilage", "Luchtpijp", None, "ademhaling")
eerst(r"cartilage of .*bronchus|lobar bronchus|segmental bronchus|lingular bronchus|^main bronchus", "Bronchiën", None, "ademhaling")
eerst(r"epiglottic cartilage", "Strottenhoofd", "strotklepje", "ademhaling")
eerst(r"mammary|lactiferous|nipple|areola|suspensory ligament of breast", "Borst",
      lambda n: "melkgang" if "lactiferous" in n else "tepel" if "nipple" in n else "tepelhof" if "areol" in n
      else "melkklierkwab" if "lobe" in n else "vetweefsel" if "adipose" in n else None, "voortplanting")
eerst(r"ovary$|^ovary", "Eierstok", None, "voortplanting")
eerst(r"ovarian ligament|suspensory ligament of ovary|broad ligament|round ligament of uterus|cardinal ligament|uterosacral|mesosalpinx|mesovarium", "Banden van baarmoeder en eierstok", None, "voortplanting")
eerst(r"uterine tube", "Eileider", lambda n: "trechter met franjes" if ("fimbria" in n or "infundibulum" in n or "ostium" in n) else None, "voortplanting")
eerst(r"cervix|cervical os|cervicovaginal", "Baarmoeder", "baarmoederhals", "voortplanting")
eerst(r"uterus|uterine segment|^cornua$|uterovesical", "Baarmoeder", None, "voortplanting")
eerst(r"^vagina$", "Vagina", None, "voortplanting")
eerst(r"^skin of body$", "Huid", None, "huid")
eerst(r"spleen", "Milt", None, "hormonen")
eerst(r"thymus", "Zwezerik", "thymus", "hormonen")
eerst(r"lymph", "Lymfeknoop", None, "hormonen")
eerst(r"palatine tonsil", "Keelamandel", None, "hormonen")
eerst(r"^caecum$", "Blindedarm", None, "vertering")
eerst(r"sigmoid colon|flexure of colon|ileocecal valve", "Dikke darm", None, "vertering")
eerst(r"duoden", "Dunne darm", "twaalfvingerige darm", "vertering")
eerst(r"^(jejunum|ileum)$", "Dunne darm", None, "vertering")
eerst(r"vermiform appendix", "Wormvormig aanhangsel", None, "vertering")
eerst(r"liver|hepatoduodenal|falciform|ligamentum venosum|porta hepatis|^(antero|postero|supero|infero)\w* segment", "Lever", None, "vertering")
eerst(r"bile duct|hepatic duct|hepatopancreatic|cystic duct", "Galwegen", None, "vertering")
eerst(r"pancrea", "Alvleesklier", None, "vertering")
eerst(r"renal pelvis", "Nier", "nierbekken", "uitscheiding")
eerst(r"calyx", "Nier", "nierkelk", "uitscheiding")
eerst(r"renal pyramid|renal papilla", "Nier", "niermerg (piramide)", "uitscheiding")
eerst(r"cortex of kidney|renal column", "Nier", "nierschors", "uitscheiding")
eerst(r"kidney", "Nier", None, "uitscheiding")
eerst(r"urinary bladder|ureteral orifice", "Urineblaas", None, "uitscheiding")
eerst(r"heart left ventricle", "Hart", "linkerkamer", "hart")
eerst(r"heart right ventricle", "Hart", "rechterkamer", "hart")
eerst(r"cardiac atrium", "Hart", "boezems", "hart")
eerst(r"interventricular septum", "Hart", "tussenschot tussen de kamers", "hart")
eerst(r"spinal cord segment|segment of cervical spinal cord", "Ruggenmerg",
      lambda n: "halsdeel" if "cervical" in n else "borstdeel" if "thoracic" in n else "lendendeel" if "lumbar" in n else "heiligbeendeel", "zenuwen")
eerst(r"dura mater", "Hersenvliezen", "harde hersenvlies", "zenuwen")
eerst(r"cerebell|vermis", "Kleine hersenen", None, "zenuwen")
eerst(r"pons|pontine|medulla oblongata|midbrain|peduncle|tegment|tectum|colliculus|substantia nigra|red nucleus|periaqueductal", "Hersenstam", None, "zenuwen")
eerst(r"ventricle|aqueduct|horn of lateral|atrium of lateral|choroid plexus|central canal", "Hersenholten", None, "zenuwen")
eerst(r"hypothal|\bhth\b|mammillary|preoptic|supraoptic|paraventricular|tuberal", "Hypothalamus", None, "zenuwen")
eerst(r"thalam|geniculate|nuclear complex|nuclear group|centromedian|pulvinar", "Thalamus", None, "zenuwen")
eerst(r"zona incerta", "Thalamus", "onder de thalamus", "zenuwen")
eerst(r"pretectal|inferior olive", "Hersenstam", None, "zenuwen")
eerst(r"planum|subcallosal|piriform", "Grote hersenen", None, "zenuwen")
eerst(r"optic (radiation|chiasma|nerve|tract)", "Oogzenuw", None, "zenuwen")
eerst(r"aqueous humor", "Oog", "oogvocht", "zintuigen")
eerst(r"humor of .*vitreous", "Oog", "glasachtig lichaam", "zintuigen")
eerst(r"conjunctiva", "Oog", "bindvlies", "zintuigen")
eerst(r"ciliary (body|processes)", "Oog", "straallichaam", "zintuigen")
eerst(r"ciliary muscle", "Oog", "accommodatiespier", "zintuigen")
eerst(r"fovea|macula", "Oog", "gele vlek", "zintuigen")
eerst(r"optic disc", "Oog", "blinde vlek", "zintuigen")
eerst(r"^pupil$", "Oog", "pupil", "zintuigen")
eerst(r"ora serrata|trabecular meshwork|scleral venous sinus|corneoscleral", "Oog", None, "zintuigen")
eerst(r"^(cornea|iris|lens|sclera|choroid|retina)$", "Oog", lambda n: {"cornea": "hoornvlies", "iris": "regenboogvlies (iris)", "lens": "lens", "sclera": "harde oogvlies", "choroid": "vaatvlies", "retina": "netvlies"}[n], "zintuigen")
eerst(r"^(inferior|superior) (oblique|rectus)$|^(lateral|medial) rectus$", "Oogspieren", None, "zintuigen")
eerst(r"cortex|gyrus|gyri|lobule|sulcus|cuneus|precuneus|operculum|insula|pole|amygd|hippocamp|caudate|putamen|pallidus|claustrum|accumbens|forebrain|septal|fornix|commissure|corpus callosum|stria|olfactory|cingulate|white matter|capsule|paracentral|subiculum|entorhinal|cortical nucleus|basal nucleus|basolateral|basomedial|lateral nucleus|central nucleus|medial nucleus|transition area|periamygdaloid", "Grote hersenen", None, "zenuwen")
eerst(r"vertebra|vertebral bone", "Wervelkolom", lambda n: ("halswervel " if "cervical" in n else "borstwervel " if "thoracic" in n else "lendenwervel " if "lumbar" in n else "wervel ") + (re.findall(r"\d+", n) or [""])[0], "skelet")
eerst(r"fused sacrum", "Wervelkolom", "heiligbeen", "skelet")
eerst(r"^coccyx$", "Wervelkolom", "staartbeen", "skelet")
eerst(r"cruciate|collateral ligament|articular disk of knee|anterolateral ligament of knee|enthesis|patellar ligament|perichondular", "Kniegewricht", None, "skelet")
eerst(r"femur|condyle", "Dijbeen", None, "skelet")
eerst(r"compact bone tissue|trabecular bone tissue", "Botweefsel", None, "skelet")
eerst(r"vein of heart|vein of left atrium|marginal (vein|artery)$", "Kransvaten", lambda n: "kransslagader" if "artery" in n else "kransader", "hart")
eerst(r"ophthalmic|retinal (artery|vein)|ciliary artery", "Bloedvaten van het oog", None, "bloedvaten")
eerst(r"uterine (artery|vein)", "Bloedvaten van de baarmoeder", None, "bloedvaten")
eerst(r"tendon of .*quadriceps", "Band of pees", "pees van de quadriceps", "spieren")

# Regels: (regex op de Engelse naam zonder links/rechts, orgaan, detail of None, stelsel of None)
# Eerste regel die past wint. detail mag een functie zijn.
R = []
def regel(pat, orgaan, detail=None, stelsel=None):
    R.append((re.compile(pat), orgaan, detail, stelsel))

# --- Hersenholten en hersenen (in de bron deels bij het hart) ---
regel(r"central canal of spinal cord", "Ruggenmerg", "centraal kanaal (alleen dit deel zit in het model)", "zenuwen")
regel(r"(third|fourth|lateral) ventricle$|interventricular foramen|cerebral aqueduct", "Hersenholten", None, "zenuwen")
regel(r"choroid plexus", "Hersenholten", "plexus choroideus (maakt hersenvocht)", "zenuwen")
regel(r"cerebellum|tentorium cerebelli", "Kleine hersenen", None, "zenuwen")
regel(r"medulla oblongata", "Hersenstam", "verlengde merg", "zenuwen")
regel(r"^pons$", "Hersenstam", "pons (hersenbrug)", "zenuwen")
regel(r"midbrain|colliculus|interpeduncular|geniculate", "Hersenstam", "middenhersenen", "zenuwen")
regel(r"hypothalamus|mammillary|tuber cinereum", "Hypothalamus", None, "zenuwen")
regel(r"thalamus|habenula", "Thalamus", None, "zenuwen")
regel(r"corpus callosum", "Grote hersenen", "hersenbalk (verbindt beide hersenhelften)", "zenuwen")
regel(r"precentral gyrus", "Grote hersenen", "motorische schors (aansturen van spieren)", "zenuwen")
regel(r"postcentral gyrus", "Grote hersenen", "gevoelsschors (tast, pijn, temperatuur)", "zenuwen")
regel(r"occipital lobe", "Grote hersenen", "achterhoofdskwab (zien)", "zenuwen")
regel(r"frontal gyrus|orbital gyrus", "Grote hersenen", "voorhoofdskwab", "zenuwen")
regel(r"temporal gyrus|fusiform", "Grote hersenen", "slaapkwab (o.a. horen)", "zenuwen")
regel(r"parietal lobule|supramarginal|angular gyrus", "Grote hersenen", "wandbeenkwab", "zenuwen")
regel(r"hippocampus|parahippocampal", "Grote hersenen", "hippocampus (geheugen)", "zenuwen")
regel(r"amygdala", "Grote hersenen", "amygdala (emoties, angst)", "zenuwen")
regel(r"white matter", "Grote hersenen", "witte stof", "zenuwen")
regel(r"insula|cingulate|putamen|caudate nucleus|globus pallidus|internal capsule|fornix|commissure|septum of telencephalon|lamina terminalis|stria", "Grote hersenen", None, "zenuwen")
regel(r"optic nerve|optic chiasm|optic tract", "Oogzenuw", lambda n: "kruising van de oogzenuwen" if "chiasm" in n else ("oogzenuw" if "nerve" in n else "gezichtsbaan naar de hersenen"), "zenuwen")
regel(r"nerve|ganglion|branch of .*oculomotor", "Zenuwen rond het oog", None, "zenuwen")

# --- Hart ---
regel(r"cavity of left atrium", "Hart", "linkerboezem", "hart")
regel(r"cavity of right atrium", "Hart", "rechterboezem", "hart")
regel(r"cavity of left ventricle", "Hart", "linkerkamer", "hart")
regel(r"cavity of right ventricle", "Hart", "rechterkamer", "hart")
regel(r"wall of left atrium", "Hart", "wand van de linkerboezem", "hart")
regel(r"wall of right atrium", "Hart", "wand van de rechterboezem", "hart")
regel(r"wall of ventricle", "Hart", "wand van de kamers (hartspier)", "hart")
regel(r"mitral valve", "Hart", "tweeslippige klep (tussen linkerboezem en linkerkamer)", "hart")
regel(r"tricuspid valve", "Hart", "drieslippige klep (tussen rechterboezem en rechterkamer)", "hart")
regel(r"aortic valve", "Hart", "halvemaanvormige klep van de aorta", "hart")
regel(r"pulmonary valve", "Hart", "halvemaanvormige klep van de longslagader", "hart")
regel(r"papillary muscle", "Hart", "papilspier (houdt de hartklep op zijn plek)", "hart")
regel(r"coronary|cardiac vein|coronary sinus|conus artery|interventricular (vein|branch|artery)|vein of left ventricle|ventricular branch|conus branch|septal branch|marginal branch of right", "Kransvaten", lambda n: "kransslagader" if "artery" in n or "branch" in n else "kransader", "hart")

# --- Grote bloedvaten ---
regel(r"ascending aorta", "Aorta", "opstijgende aorta", "bloedvaten")
regel(r"arch of aorta$", "Aorta", "aortaboog", "bloedvaten")
regel(r"descending (thoracic )?aorta", "Aorta", "dalende aorta", "bloedvaten")
regel(r"abdominal aorta", "Aorta", "buikaorta", "bloedvaten")
regel(r"pulmonary trunk|pulmonary artery|lobar artery", "Longslagader", None, "bloedvaten")
regel(r"pulmonary vein", "Longader", None, "bloedvaten")
regel(r"segmental (artery|branch)|lingular artery|bronchial (artery|branch)|basal segmental artery|apical segmental artery|subsuperior branch|laterobasal|(medial|lateral|superior|inferior|basal) branch of .*segmental|part of .*segmental artery", "Longslagader", "vertakking in de long", "bloedvaten")
regel(r"segmental vein|lingular vein|part of .*segmental vein", "Longader", "vertakking in de long", "bloedvaten")
regel(r"superior vena cava", "Bovenste holle ader", None, "bloedvaten")
regel(r"inferior vena cava", "Onderste holle ader", None, "bloedvaten")
regel(r"hepatovenous segment", "Lever", lambda n: "leversegment " + n.split()[-1].upper(), "vertering")
regel(r"portal vein", "Poortader", "voert bloed van darmen naar de lever", "bloedvaten")
regel(r"hepatic vein|tributary of .*hepatic vein", "Leverader", None, "bloedvaten")
regel(r"hepatic artery", "Leverslagader", None, "bloedvaten")
regel(r"renal artery|segmental branch of .*renal", "Nierslagader", None, "bloedvaten")
regel(r"renal vein", "Nierader", None, "bloedvaten")
regel(r"carotid", "Halsslagader", None, "bloedvaten")
regel(r"jugular", "Halsader", None, "bloedvaten")
regel(r"brachiocephalic artery", "Halsslagader", "truncus brachiocephalicus", "bloedvaten")
regel(r"brachiocephalic vein", "Ader", "vena brachiocephalica", "bloedvaten")
regel(r"subclavian", "Ondersleutelbeenslagader", None, "bloedvaten")
regel(r"cerebral artery|cerebellar artery|basilar|vertebral artery|communicating artery|choroidal artery|callosomarginal|pontine artery|occipital artery|sulcus|artery to|branch of .*cerebral", "Hersenslagader", None, "bloedvaten")
regel(r"mesenteric|ileocolic|colic|ileal|jejunal|sigmoid|appendicular|cecal|rectal", "Darmbloedvaten", None, "bloedvaten")
regel(r"celiac", "Buikslagader", "truncus coeliacus (naar maag, lever en milt)", "bloedvaten")
regel(r"splenic", "Miltbloedvaten", None, "bloedvaten")
regel(r"gastric|gastroepiploic|pancrea|duodenal|esophageal", "Bloedvaten van maag en alvleesklier", None, "bloedvaten")
regel(r"iliac", "Bekkenbloedvaten", None, "bloedvaten")
regel(r"femoral", "Dijbeenbloedvaten", None, "bloedvaten")
regel(r"saphenous", "Oppervlakkige beenader", None, "bloedvaten")
regel(r"popliteal|tibial|fibular|genicular|plantar|dorsal .* of foot|digital artery of foot|metatarsal", "Bloedvaten van been en voet", None, "bloedvaten")
regel(r"cephalic vein|princeps pollicis|basilic|median cubital|antebrachial|brachial|axillary|radial|ulnar|palmar|carpal|metacarpal|digital|venous network of .*hand", "Bloedvaten van arm en hand", None, "bloedvaten")
regel(r"intercostal|azygos|subcostal|internal thoracic|musculophrenic|epigastric|lumbar (artery|vein)|phrenic", "Bloedvaten van borst en buik", None, "bloedvaten")
regel(r"artery|arteries|arterial|trunk$", "Slagader", None, "bloedvaten")
regel(r"vein|venous|sinus", "Ader", None, "bloedvaten")

# --- Ademhaling ---
regel(r"^trachea$", "Luchtpijp", None, "ademhaling")
regel(r"main bronchus", "Bronchiën", "hoofdbronchus", "ademhaling")
regel(r"bronchial tree", "Bronchiën", "vertakking van de luchtwegen in de long", "ademhaling")
regel(r"epiglottis", "Strottenhoofd", "strotklepje (sluit de luchtpijp bij slikken)", "ademhaling")
regel(r"vocal ligament|vocalis", "Strottenhoofd", "stemband", "ademhaling")
regel(r"cricoid|thyroid cartilage|arytenoid|corniculate|cuneiform cartilage|conus elasticus|thyrohyoid|cricothyroid|hyo-epiglottic|thyro-epiglottic|aryepiglott", "Strottenhoofd", None, "ademhaling")
regel(r"nasal concha|nasal cartilage|alar cartilage|nasal bone", "Neus", None, None)
regel(r"pharyngeal|pharyngeus|uvula|veli palatini", "Keelholte", None, "ademhaling")

# --- Spijsvertering ---
regel(r"^tongue$", "Tong", None, "vertering")
regel(r"glossus|geniohyoid", "Tong", "tongspier", "vertering")
regel(r"sublingual gland", "Speekselklier", "ondertongspeekselklier", "vertering")
regel(r"submandibular gland", "Speekselklier", "onderkaakspeekselklier", "vertering")
regel(r"esophagus", "Slokdarm", None, "vertering")
regel(r"^stomach$", "Maag", None, "vertering")
regel(r"duodenum", "Dunne darm", "twaalfvingerige darm", "vertering")
regel(r"jejunum|ileum$|ileum", "Dunne darm", None, "vertering")
regel(r"mesentery|mesocolon", "Darmscheil", "houdt de darmen op hun plek", "vertering")
regel(r"ileocecal", "Dikke darm", "overgang van dunne naar dikke darm", "vertering")
regel(r"appendix|mesoappendix", "Wormvormig aanhangsel", None, "vertering")
regel(r"ascending colon", "Dikke darm", "opstijgende dikke darm", "vertering")
regel(r"transverse colon", "Dikke darm", "dwarse dikke darm", "vertering")
regel(r"descending colon", "Dikke darm", "dalende dikke darm", "vertering")
regel(r"taenia", "Dikke darm", "lengtespier van de dikke darm", "vertering")
regel(r"rectum", "Endeldarm", None, "vertering")
regel(r"anal sphincter", "Endeldarm", "kringspier van de anus", "vertering")
regel(r"lobe of liver", "Lever", None, "vertering")
regel(r"gallbladder", "Galblaas", None, "vertering")
regel(r"biliary|hepatic duct|cystic duct|duct of caudate", "Galwegen", None, "vertering")
regel(r"pancrea", "Alvleesklier", None, "vertering")

# --- Uitscheiding, voortplanting, hormonen, afweer ---
regel(r"kidney", "Nier", None, "uitscheiding")
regel(r"ureter", "Urineleider", None, "uitscheiding")
regel(r"urinary bladder", "Urineblaas", None, "uitscheiding")
regel(r"urethra", "Plasbuis", None, "uitscheiding")
regel(r"testis", "Zaadbal", None, "voortplanting")
regel(r"epididymis", "Bijbal", None, "voortplanting")
regel(r"deferent duct", "Zaadleider", None, "voortplanting")
regel(r"seminal vesicle", "Zaadblaasje", None, "voortplanting")
regel(r"prostate", "Prostaat", None, "voortplanting")
regel(r"glans penis", "Penis", "eikel", "voortplanting")
regel(r"corpus (cavernosum|spongiosum)", "Penis", "zwellichaam", "voortplanting")
regel(r"adrenal", "Bijnier", None, "hormonen")
regel(r"pituitary", "Hypofyse", None, "hormonen")
regel(r"pineal", "Pijnappelklier", None, "hormonen")
regel(r"thymus", "Zwezerik", "thymus", "hormonen")
regel(r"spleen", "Milt", None, "hormonen")

# --- Huid ---
regel(r"^skin$", "Huid", None, "huid")
regel(r"hair of head", "Haar", "hoofdhaar", "huid")
regel(r"pubic hair", "Haar", "schaamhaar", "huid")
regel(r"eyebrow", "Haar", "wenkbrauw", "huid")
regel(r"^lip$", "Lip", None, "huid")

# --- Zintuigen ---
regel(r"cornea", "Oog", "hoornvlies", "zintuigen")
regel(r"iris", "Oog", "regenboogvlies (iris)", "zintuigen")
regel(r"suspensory ligament", "Oog", "lensbandjes", "zintuigen")
regel(r"\blens$", "Oog", "lens", "zintuigen")
regel(r"vitreous", "Oog", "glasachtig lichaam", "zintuigen")
regel(r"sclera", "Oog", "harde oogvlies", "zintuigen")
regel(r"choroid$", "Oog", "vaatvlies", "zintuigen")
regel(r"retina", "Oog", "netvlies", "zintuigen")
regel(r"corona ciliaris", "Oog", "straallichaam (met accommodatiespier)", "zintuigen")
regel(r"anterior chamber", "Oog", "voorste oogkamer", "zintuigen")
regel(r"tarsal plate", "Oog", "ooglid", "zintuigen")
regel(r"lacrimal (gland|sac|canaliculus|lake)|nasolacrimal", "Traanapparaat", None, "zintuigen")
regel(r"external ear", "Oor", "oorschelp", "zintuigen")
regel(r"rectus$|superior oblique$|inferior oblique$|levator palpebrae|common tendinous ring|check ligament|trochlea of", "Oogspieren", None, "zintuigen")

# --- Skelet ---
SCHEDEL = {"frontal bone": "voorhoofdsbeen", "parietal bone": "wandbeen", "temporal bone": "slaapbeen", "occipital bone": "achterhoofdsbeen",
           "sphenoid bone": "wiggenbeen", "ethmoid": "zeefbeen", "zygomatic bone": "jukbeen", "maxilla": "bovenkaak",
           "palatine bone": "gehemeltebeen", "lacrimal bone": "traanbeen", "vomer": "ploegschaarbeen"}
regel(r"^(" + "|".join(SCHEDEL) + r")$", "Schedel", lambda n: SCHEDEL[n], "skelet")
regel(r"mandible", "Onderkaak", None, "skelet")
regel(r"hyoid bone", "Tongbeen", None, "skelet")
def tand(n):
    boven = "boven" if "upper" in n else "onder"
    if "incisor" in n: return f"snijtand ({boven})"
    if "canine" in n: return f"hoektand ({boven})"
    if "premolar" in n: return f"kleine kies ({boven})"
    if "molar" in n: return f"grote kies ({boven})"
    return None
regel(r"tooth", "Gebit", tand, "skelet")
regel(r"gingiva", "Gebit", "tandvlees", "skelet")
regel(r"^atlas$", "Wervelkolom", "atlas (1e halswervel)", "skelet")
regel(r"^axis$", "Wervelkolom", "draaier (2e halswervel)", "skelet")
regel(r"intervertebral disk", "Wervelkolom", "tussenwervelschijf", "skelet")
regel(r"cervical vertebra", "Wervelkolom", lambda n: f"halswervel {rang(n)}", "skelet")
regel(r"thoracic vertebra", "Wervelkolom", lambda n: f"borstwervel {rang(n)}", "skelet")
regel(r"lumbar vertebra", "Wervelkolom", lambda n: f"lendenwervel {rang(n)}", "skelet")
regel(r"sacrum", "Wervelkolom", "heiligbeen", "skelet")
regel(r"coccyx", "Wervelkolom", "staartbeen", "skelet")
regel(r"costal cartilage", "Ribben", lambda n: f"ribkraakbeen {rang(n)}", "skelet")
regel(r"\brib$", "Ribben", lambda n: f"rib {rang(n)}", "skelet")
regel(r"body of sternum|manubrium|xiphoid", "Borstbeen", None, "skelet")
regel(r"clavicle", "Sleutelbeen", None, "skelet")
regel(r"scapula", "Schouderblad", None, "skelet")
regel(r"humerus", "Opperarmbeen", None, "skelet")
regel(r"^radius$", "Spaakbeen", None, "skelet")
regel(r"^ulna$", "Ellepijp", None, "skelet")
regel(r"^(scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate)$", "Handwortelbeentjes", None, "skelet")
regel(r"metacarpal bone", "Middenhandsbeentjes", None, "skelet")
regel(r"phalanx of .*(finger|thumb)", "Vingerkootjes", None, "skelet")
regel(r"hip bone", "Heupbeen", "bekken", "skelet")
regel(r"femur", "Dijbeen", None, "skelet")
regel(r"patella", "Knieschijf", None, "skelet")
regel(r"^tibia$", "Scheenbeen", None, "skelet")
regel(r"^fibula$", "Kuitbeen", None, "skelet")
regel(r"calcaneus", "Voetwortelbeentjes", "hielbeen", "skelet")
regel(r"talus", "Voetwortelbeentjes", "sprongbeen", "skelet")
regel(r"navicular|cuboid|cuneiform bone", "Voetwortelbeentjes", None, "skelet")
regel(r"metatarsal bone", "Middenvoetsbeentjes", None, "skelet")
regel(r"phalanx of .*toe", "Teenkootjes", None, "skelet")
regel(r"calcaneal tendon", "Achillespees", None, "spieren")
regel(r"interosseous membrane", "Band of pees", "vlies tussen twee botten", "spieren")
regel(r"linea alba", "Band of pees", "witte lijn van de buik", "spieren")
regel(r"ligament|tendon|raphe|retinaculum|iliotibial|membrane|tendinous arch|intermediate tendon", "Band of pees", None, "spieren")

# --- Spieren ---
SP = [
    (r"diaphragm", "Middenrif", "belangrijkste ademhalingsspier"),
    (r"intercostal", "Tussenribspieren", None),
    (r"deltoid", "Deltaspier", None),
    (r"pectoralis major", "Grote borstspier", None),
    (r"pectoralis minor", "Kleine borstspier", None),
    (r"trapezius", "Monnikskapspier", None),
    (r"biceps brachii", "Biceps", "tweehoofdige armspier (buigt de arm)"),
    (r"triceps brachii", "Triceps", "driehoofdige armspier (strekt de arm)"),
    (r"brachialis|coracobrachialis|anconeus", "Armspieren", None),
    (r"biceps femoris|semitendinosus|semimembranosus", "Hamstrings", "achterkant dij (buigt de knie)"),
    (r"rectus femoris|vastus", "Quadriceps", "vierhoofdige dijspier (strekt de knie)"),
    (r"gastrocnemius", "Kuitspier", None),
    (r"soleus|plantaris|popliteus", "Kuitspier", "diepe kuitspier"),
    (r"sartorius", "Kleermakersspier", None),
    (r"gracilis|adductor (brevis|longus|magnus|minimus)|pectineus", "Adductoren", "binnenkant dij (trekt het been naar binnen)"),
    (r"gluteus", "Bilspieren", None),
    (r"piriformis|gemellus|obturator|quadratus femoris|tensor fasciae", "Heupspieren", None),
    (r"psoas|iliacus", "Heupbuigers", "lendespier"),
    (r"external oblique", "Buikspieren", "schuine buikspier"),
    (r"serratus anterior", "Zaagspier", None),
    (r"rhomboid|levator scapulae|teres|supraspinatus|infraspinatus|subscapularis|subclavius|serratus posterior", "Schouder- en rugspieren", None),
    (r"longissimus|iliocostalis|spinalis|rotator|interspinal|intertransvers|semispinalis|splenius|multifidus|levatores costarum|obliquus capitis|rectus capitis", "Rugstrekkers", "houden de rug recht"),
    (r"sternocleidomastoid", "Halsspieren", "borst-sleutelbeen-tepelspier (draait het hoofd)"),
    (r"scalenus|longus colli|longus capitis|platysma|omohyoid|sternohyoid|sternothyroid|stylohyoid|mylohyoid|digastric|thyrohyoid", "Halsspieren", None),
    (r"transversus thoracis", "Tussenribspieren", None),
    (r"levator ani|coccygeus|pubococcygeus|puborectalis|iliococcygeus|perineal", "Bekkenbodem", None),
    (r"tibialis|fibularis|extensor (digitorum longus|hallucis)|flexor (digitorum longus|hallucis longus)", "Onderbeenspieren", None),
    (r"of foot|hallucis|flexor digitorum brevis|flexor accessorius|lumbrical of", "Voetspieren", None),
    (r"of hand|pollicis brevis|opponens pollicis|adductor pollicis|lumbricals of|interossei", "Handspieren", None),
    (r"flexor|extensor|pronator|supinator|palmaris|brachioradialis|abductor pollicis longus", "Onderarmspieren", None),
]
for pat, org, det in SP:
    regel(pat, org, det, "spieren")


VAT = re.compile(r"\b(arter(y|ies|ial|ia)|veins?|venous|aorta|vena|sinus|trunk|plantar arch|palmar arch)\b")


def vertaal(naam: str):
    n = naam.lower().strip()
    zijde = ""
    m = re.match(r"^(left|right) ", n)
    if m: zijde = "links" if m.group(1) == "left" else "rechts"
    elif re.search(r"\bof left\b|\bleft (lens|eye)", n): zijde = "links"
    elif re.search(r"\bof right\b", n): zijde = "rechts"
    m2 = re.search(r"\((left|right)\)", n)
    if m2 and not zijde: zijde = "links" if m2.group(1) == "left" else "rechts"
    kaal = re.sub(r"\s*\((left|right)\)", "", re.sub(r"\b(left|right) ", "", n)).strip()
    # Bloedvaten herken je aan het woord; zo komen spieren (digastricus, puborectalis) en botten
    # (middenhandsbeentjes) niet bij de vaten en hersenslagaders niet bij de hersenen terecht.
    vat = bool(VAT.search(n)) and not re.search(r"lactiferous sinus|scleral venous sinus", n)
    for pat, orgaan, det, stelsel in (R_EERST if VROUW else []) + R:
        if vat != (stelsel == "bloedvaten" or orgaan == "Kransvaten"):
            continue
        if pat.search(n) or pat.search(kaal):
            d = det(kaal) if callable(det) else det
            return orgaan, d, stelsel, zijde
    return None, None, None, zijde

FALLBACK = {"spieren": "Spier", "skelet": "Bot", "bloedvaten": "Bloedvat", "zenuwen": "Zenuwstelsel", "zintuigen": "Zintuig",
            "ademhaling": "Luchtwegen", "vertering": "Spijsverteringskanaal", "uitscheiding": "Urinewegen", "hormonen": "Klier",
            "voortplanting": "Voortplantingsorgaan", "huid": "Huid", "hart": "Hart"}


def main():
    atlas = json.loads((BRON / "public/models" / ("atlas-female.json" if VROUW else "atlas.json")).read_text())
    chunks = [(BRON / "public/models" / Path(c["url"]).name).read_bytes() for c in atlas["chunks"]]
    per = {s: [] for s in STELSELS}
    onvertaald = []
    for p in atlas["parts"]:
        if p["system"] == "pregnancy":
            n = p["name"].lower()
            orgaan = "Vruchtvlies" if "amnion" in n else "Navelstreng" if "umbilical" in n else "Placenta"
            per["zwangerschap"].append((p, orgaan, None, ""))
            continue
        orgaan, detail, stelsel, zijde = vertaal(p["name"])
        stelsel = stelsel or BRON_STELSEL[p["system"]]
        if orgaan is None:
            orgaan = FALLBACK[stelsel]
            onvertaald.append(f'{stelsel}: {p["name"]}')
        per[stelsel].append((p, orgaan, detail, zijde))
    DOEL.mkdir(parents=True, exist_ok=True)
    index = {"bron": ("HuBMAP 3D Reference Organ Set for Female v1.5 (CC BY 4.0) via Human Atlas (MIT)" if VROUW
                      else "BodyParts3D 4.0 (DBCLS, CC BY 4.0) via Human Atlas (MIT)"), "stelsels": []}
    for s, lijst in per.items():
        if not lijst: continue
        buf = bytearray(); delen = []
        for p, orgaan, detail, zijde in lijst:
            raw = chunks[p["chunk"]]
            vc, ic = p["vertexCount"], p["indexCount"]
            def blok_bytes(data):
                while len(buf) % 4: buf.append(0)
                start = len(buf); buf.extend(data); return start
            def blok(off, n): return blok_bytes(raw[off:off + n])
            # Posities als 16-bits getallen binnen de eigen omhullende doos (fout < 0,02 mm per meter),
            # indices als 16 bits: samen ruim een derde kleiner dan de bron.
            lo, hi = p["bounds"]
            f = array("f"); f.frombytes(raw[p["positions"]:p["positions"] + vc * 12])
            q = array("H")
            for i, v in enumerate(f):
                a, b = lo[i % 3], hi[i % 3]; r = (b - a) or 1.0
                q.append(max(0, min(65535, round((v - a) / r * 65535))))
            pos = blok_bytes(q.tobytes())
            nn = array("h"); nn.frombytes(raw[p["normals"]:p["normals"] + vc * 6])
            nor = blok_bytes(array("b", (max(-127, min(127, round(v / 32767 * 127))) for v in nn)).tobytes())
            ii = array("I"); ii.frombytes(raw[p["indices"]:p["indices"] + ic * 4])
            assert vc < 65536
            idx = blok_bytes(array("H", ii).tobytes())
            d = {"id": p["id"], "en": p["name"], "o": orgaan, "p": [pos, nor, idx, vc, ic],
                 "b": [list(lo), list(hi)]}
            if detail: d["d"] = detail
            if zijde and s != "hart": d["z"] = zijde
            nl = p["name"].lower()
            if s in ("bloedvaten", "hart") and VAT.search(nl):
                d["v"] = "s" if re.search(r"arter|aorta|trunk", nl) else "a"
            delen.append(d)
        while len(buf) % 4: buf.append(0)
        naam = f"{s}.bin.gz"
        (DOEL / naam).write_bytes(gzip.compress(bytes(buf), 9, mtime=0))
        index["stelsels"].append({"id": s, "naam": STELSELS[s], "bestand": naam, "bytes": len(buf),
                                  "gz": (DOEL / naam).stat().st_size, "delen": delen})
    (DOEL / "anatomie.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")))
    for s in index["stelsels"]:
        print(f'{s["id"]:14} {len(s["delen"]):5} delen  {s["gz"]/1e6:6.2f} MB')
    print(f"Zonder Nederlandse orgaannaam: {len(onvertaald)}")
    for o in onvertaald: print("  ", o)

main()
