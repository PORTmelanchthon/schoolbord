export const AARDLAGEN = [
 {naam:'Aardkorst',start:0,eind:35,temperatuur:'ca. 15 tot 400–900 °C',druk:'tot ca. 1 GPa',gesteente:'Continentaal: graniet en granodioriet (ca. 30–70 km). Oceanisch: basalt en gabbro (ca. 5–10 km, tot ca. 0,3 GPa).',toestand:'Vast',kleur:'var(--ak-crust)'},
 {naam:'Bovenmantel',start:35,eind:660,temperatuur:'ca. 1.000–1.900 °C',druk:'ca. 1–23 GPa',gesteente:'Peridotiet: olivijn en pyroxeen.',toestand:'Vast, taai-plastisch in de asthenosfeer (ca. 100–410 km); overgangszone ca. 410–660 km.',kleur:'var(--ak-upper)'},
 {naam:'Ondermantel',start:660,eind:2890,temperatuur:'ca. 1.900–3.700 °C',druk:'ca. 23–136 GPa',gesteente:'Silicaatgesteente, onder andere bridgmaniet.',toestand:'Vast, maar langzaam kruipend',kleur:'var(--ak-lower)'},
 {naam:'Buitenkern',start:2890,eind:5150,temperatuur:'ca. 4.000–5.400 °C',druk:'ca. 136–330 GPa',gesteente:'IJzer en nikkel',toestand:'Vloeibaar; veroorzaakt het magnetisch veld',kleur:'var(--ak-outer)'},
 {naam:'Binnenkern',start:5150,eind:6371,temperatuur:'ca. 5.400–6.000 °C',druk:'ca. 330–360 GPa',gesteente:'IJzer en nikkel',toestand:'Vast; straal ca. 1.220 km',kleur:'var(--ak-inner)'}
];
export const DIEPTE_SEGMENTEN = [[0,100,0,20],[100,660,20,40],[660,2890,40,65],[2890,5150,65,85],[5150,6371,85,100]];
export function sliderDepth(value:number) {const v=Math.max(0,Math.min(100,value));const s=DIEPTE_SEGMENTEN.find(s=>v<=(s[3]??0))??[5150,6371,85,100];const [a=0,b=0,c=0,d=1]=s;return Math.round(a+(v-c)/(d-c)*(b-a));}
export function depthSlider(depth:number) {const v=Math.max(0,Math.min(6371,depth));const s=DIEPTE_SEGMENTEN.find(s=>v<=(s[1]??0))??[5150,6371,85,100];const [a=0,b=1,c=0,d=100]=s;return c+(v-a)/(b-a)*(d-c);}
export function layerAt(depth:number) {return AARDLAGEN.find(l=>depth<l.eind)??AARDLAGEN[AARDLAGEN.length-1];}
