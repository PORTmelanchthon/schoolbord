import {describe,it,expect} from 'vitest';
import {sliderDepth,depthSlider,layerAt,AARDLAGEN} from '@/data/ak/aardlagen';
import {STROMEN} from '@/data/ak/stromen';
import {DEFAULT_BACKGROUND,validateBackground} from '@/sb/background';
import {defaultState,validateState} from '@/sb/store';
import {tileRects,arrange} from '@/sb/geometry';
describe('Aardlagen',()=>{
 it('gebruikt de vijf niet-lineaire dieptesegmenten',()=>{expect([0,20,40,65,85,100].map(sliderDepth)).toEqual([0,100,660,2890,5150,6371]);});
 it('geeft de juiste laag aan elke grens',()=>{expect([0,35,660,2890,5150,6371].map(d=>layerAt(d)?.naam)).toEqual(['Aardkorst','Bovenmantel','Ondermantel','Buitenkern','Binnenkern','Binnenkern']);});
 it('heen en terug houdt concrete dieptes intact',()=>{for(const d of [5,70,100,410,660,1500,2890,5000,5150,6371])expect(sliderDepth(depthSlider(d))).toBe(d)});
 it('buitenkern is vloeibaar en binnenkern vast',()=>{expect(AARDLAGEN[3]?.toestand).toContain('Vloeibaar');expect(AARDLAGEN[4]?.toestand).toContain('Vast')});
});
describe('Atlasdata',()=>{
 it('behoudt warme Golfstroom-waypoints en koude Humboldtstroom',()=>{expect(STROMEN.find(s=>s.naam==='Golfstroom')).toMatchObject({warm:true,punten:[[-85,23],[-80,26],[-75,35],[-60,40],[-45,45]]});expect(STROMEN.find(s=>s.naam==='Humboldtstroom')?.warm).toBe(false)});
});
describe('Achtergronden',()=>{
 it('dimmen loopt van 0 tot 60 procent',()=>{expect(validateBackground({...DEFAULT_BACKGROUND,dim:80})?.dim).toBe(60);expect(validateBackground({...DEFAULT_BACKGROUND,dim:-3})?.dim).toBe(0)});
 it('achtergronden blijven verschillend per klas bij herladen',()=>{const s=defaultState();const t=s.tabs[0];if(!t)throw Error('geen klas');t.background={...DEFAULT_BACKGROUND,id:'vak-duits',dim:20};s.tabs.push({id:'twee',naam:'Klas 2',widgets:[],strokes:[],background:{...DEFAULT_BACKGROUND,id:'wereld-fysisch'}});const loaded=validateState(JSON.parse(JSON.stringify(s)));expect(loaded?.tabs[0]?.background?.id).toBe('vak-duits');expect(loaded?.tabs[0]?.background?.dim).toBe(20);expect(loaded?.tabs[1]?.background?.id).toBe('wereld-fysisch')});
 it('weigert externe en onveilige geimporteerde afbeeldingen',()=>{expect(validateBackground({...DEFAULT_BACKGROUND,image:'javascript:alert(1)'})?.image).toBeUndefined();expect(validateBackground({...DEFAULT_BACKGROUND,image:'https://external.example/x'})?.image).toBeUndefined()});
});

describe('Leesbare indeling',()=>{
 it('rangschikken bewaart minimaal 420 px hoogte als het bord moet scrollen',()=>{expect(tileRects(20,1366,616).every(r=>r.h>=420)).toBe(true)});
});
import { smartRects, snapZone } from "@/sb/geometry";
describe("slim rangschikken en vastklikken", () => {
  it("Vandaag krijgt de helft, twee compacte tools elk een kwart", () => {
    const [v, a, b] = smartRects(["vandaag", "stoplicht", "timer"], 1366, 700);
    expect(v!.w).toBeGreaterThan(640); expect(v!.h).toBeGreaterThan(600);
    expect(a!.h).toBeLessThan(400); expect(b!.x).toBe(a!.x);
  });
  it("tegen linkerzijkant = halve pagina, in hoek = kwart", () => {
    const half = snapZone(5, 350, 1366, 700)!; const kwart = snapZone(5, 5, 1366, 700)!;
    expect(half.h).toBeGreaterThan(600); expect(kwart.h).toBeLessThan(350); expect(snapZone(600, 350, 1366, 700)).toBeNull();
  });
});
