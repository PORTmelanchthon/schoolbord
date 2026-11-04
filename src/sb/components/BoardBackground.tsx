import {useRef} from 'react';
import {useActiveTab,useBoard} from '../store';
import {DEFAULT_BACKGROUND} from '../background';
import {backgroundProps} from './StyleMenu';
import {SubjectBackground} from "./SubjectBackground";
import {AtlasMap} from './AtlasMap';
import small from '@/assets/wandkaart-2048.webp.asset.json';
import medium from '@/assets/wandkaart-4096.webp.asset.json';
import large from '@/assets/wandkaart-8192.webp.asset.json';
export function BoardBackground() {
 const tab=useActiveTab();const fallback=useBoard(s=>s.settings.achtergrond);const b=tab.background??{...DEFAULT_BACKGROUND,id:fallback};const update=useBoard(s=>s.setBackground);const drag=useRef<{x:number;y:number;bx:number;by:number}|null>(null);
 const props=backgroundProps(b.id);const map=b.id.startsWith('wereld-')||b.id.startsWith('kaart-');const image=b.id==='wandkaart'?small.url:b.image;
 return <div className={`sb-background fixed inset-0 ${props.className}`} style={{...props.style,zIndex:b.locked?0:20}}>
 <div className={`absolute inset-0 ${!b.locked?'pointer-events-auto cursor-grab touch-none':'pointer-events-none'}`} style={{top:64,bottom:88}} onWheel={e=>{if(!b.locked)update({zoom:Math.max(1,Math.min(4,b.zoom-e.deltaY*0.002))})}} onPointerDown={e=>{if(b.locked)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,bx:b.x,by:b.y}}} onPointerMove={e=>{const d=drag.current;if(d)update({x:d.bx+e.clientX-d.x,y:d.by+e.clientY-d.y})}} onPointerUp={()=>drag.current=null}>
 <div className="absolute inset-0" style={{transform:`translate(${b.x}px,${b.y}px) scale(${b.zoom})`}}>
 {b.id.startsWith("vak-")&&<SubjectBackground id={b.id}/>}
 {map&&<AtlasMap id={b.id}/>}
 {image&&<img src={image} srcSet={b.id==='wandkaart'?`${small.url} 2048w, ${medium.url} 4096w, ${large.url} 8192w`:undefined} sizes="100vw" alt="" className={`h-full w-full sb-image-${b.fit}`}/>}
 </div>
 </div>
 <div className="sb-bg-dimmer pointer-events-none absolute inset-0" style={{opacity:b.dim/100}}/>
 {(map||b.id==='wandkaart')&&<span className="absolute bottom-1 left-2 text-xs text-foreground bg-card/85 px-2 rounded">{b.id==='wandkaart'?'Equal Earth · Nederlandstalige wandkaart':'Natural Earth · publiek domein'}</span>}
 </div>
}
