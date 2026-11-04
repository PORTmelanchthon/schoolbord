import {useState} from 'react';
import {Pause,Play,Eye,EyeOff} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {AARDLAGEN,depthSlider,sliderDepth,layerAt} from '@/data/ak/aardlagen';
export function EarthSection() {
 const [depth,setDepth]=useState(35);const [scale,setScale]=useState(false);const [motion,setMotion]=useState(true);const [plates,setPlates]=useState(false);const [hidden,setHidden]=useState(false);const layer=layerAt(depth);
 const position=(d:number)=>50+(scale?d/6371*650:depthSlider(d)/100*650);
 if(!layer)return null;
 return <div className="ak-earth flex min-h-0 flex-1 flex-col overflow-auto">
 <div className="flex flex-wrap items-center justify-center gap-2 border-b p-2"><div role="group" aria-label="Schaal doorsnede" className="flex gap-1"><Button variant={scale?'default':'secondary'} onClick={()=>setScale(true)}>Op schaal</Button><Button variant={!scale?'default':'secondary'} onClick={()=>setScale(false)}>Uitvergroot</Button></div><Button variant="ghost" aria-pressed={motion} onClick={()=>setMotion(!motion)}>{motion?<Pause/>:<Play/>}Convectie</Button><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={plates} onChange={e=>setPlates(e.target.checked)}/>Toon plaatbeweging</label><Button variant="ghost" aria-label="Namen aardlagen verbergen" aria-pressed={hidden} onClick={()=>setHidden(!hidden)}>{hidden?<EyeOff/>:<Eye/>}</Button></div>
 <div className="ak-earth-layout min-h-0 flex-1">
 <svg viewBox="0 0 780 760" className="h-full min-h-80 w-full" role="img" aria-label="Doorsnede van de aarde">
 <defs><marker id="earth-warm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--ak-warm)"/></marker><marker id="earth-cold-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--ak-cold)"/></marker></defs>
 {AARDLAGEN.map(l=>{const y=position(l.start),height=position(l.eind)-y;return <g key={l.naam} role="button" tabIndex={0} aria-label={l.naam} onClick={()=>{setDepth(l.start+1);if(hidden){setHidden(false);setTimeout(()=>setHidden(true),3000)}}} onKeyDown={e=>{if(e.key==='Enter')setDepth(l.start+1)}} className="cursor-pointer"><rect x="55" y={y} width="660" height={Math.max(2,height)} fill={l.kleur} stroke="var(--card)" strokeWidth="2"/>{!hidden&&height>24&&<text x="385" y={y+height/2+7} textAnchor="middle" fontSize="22" fill="var(--ak-section-ink)" fontWeight="700">{l.naam}</text>}<title>{l.naam} · ca. {l.start}–{l.eind} km</title></g>})}
 <path d="M55 49 Q180 10 300 49 Q420 28 540 49 L715 49" fill="var(--ak-crust)" stroke="var(--ak-section-ink)" strokeWidth="2"/>
 {!scale&&<><path d={`M30 ${position(0)}H45V${position(100)}H30`} fill="none" stroke="var(--primary)" strokeWidth="3"/>{!hidden&&<text x="20" y={position(100)+25} fontSize="15" fill="var(--primary)">Lithosfeer · ca. 0–100 km</text>}</>}
 {motion&&<g className="ak-convection"><path d={`M180 ${position(600)} C95 ${position(400)} 95 ${position(150)} 200 ${position(120)}`} fill="none" stroke="var(--ak-warm)" strokeWidth="5" markerEnd="url(#earth-warm-arrow)"/><path d={`M570 ${position(120)} C675 ${position(150)} 675 ${position(400)} 590 ${position(600)}`} fill="none" stroke="var(--ak-cold)" strokeWidth="5" strokeDasharray="10 7" markerEnd="url(#earth-cold-arrow)"/></g>}
 {plates&&<g><path d="M360 35H225M400 35H535" fill="none" stroke="var(--primary)" strokeWidth="4"/><text x="385" y="20" textAnchor="middle" fontSize="17" fill="var(--primary)">← platen wijken uiteen →</text></g>}
 <line x1="50" x2="720" y1={position(depth)} y2={position(depth)} stroke="var(--accent)" strokeWidth="4" strokeDasharray="7 4"/><text x="720" y={Math.max(25,position(depth)-8)} textAnchor="end" fontSize="18" fill="var(--accent)">ca. {depth.toLocaleString('nl-NL')} km</text>
 </svg>
 <section className="space-y-4 p-4">
 <p className="text-sm text-muted-foreground">{scale?'Werkelijke verhoudingen: de korst is heel dun.':'De korst en bovenmantel zijn uitvergroot.'}</p>
 <h3 className="ak-detail-title font-bold">{hidden?'Verborgen laag':layer.naam}</h3>
 <label className="block font-semibold">Diepte · ca. {depth.toLocaleString('nl-NL')} km<input aria-label="Diepte" className="mt-3 w-full" type="range" min="0" max="100" step="0.1" value={depthSlider(depth)} onChange={e=>setDepth(sliderDepth(Number(e.target.value)))}/></label>
 <dl className="ak-layer-details"><dt>Temperatuur</dt><dd>{layer.temperatuur}</dd><dt>Druk</dt><dd>{layer.druk}</dd><dt>Gesteente</dt><dd>{layer.gesteente}</dd><dt>Toestand</dt><dd>{layer.toestand}</dd></dl>
 {depth<=100&&<p className="text-sm">Lithosfeer: korst plus stijf bovenste deel van de mantel; tot ca. 1.300 °C en ca. 3 GPa.</p>}
 {plates&&<p className="text-sm">Warm materiaal stijgt, koud materiaal zakt bij subductie. Mantelstroming, trekkracht van zinkende platen en duwkracht bij ruggen dragen bij aan plaatbeweging.</p>}
 <p className="text-xs text-muted-foreground">Afgeronde schoolwaarden; schattingen verschillen per bron. Modelkorst: ca. 35 km.</p>
 </section></div></div>
}
