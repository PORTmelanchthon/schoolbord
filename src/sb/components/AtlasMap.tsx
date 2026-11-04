import {useEffect,useMemo,useState} from 'react';
import {feature} from 'topojson-client';
import {geoPath,geoMercator} from 'd3-geo';
import type {FeatureCollection,Geometry} from 'geojson';
import {atlasPaths,loadAtlas,type AtlasLand} from '../atlas';
import relief from '@/assets/atlas-relief.webp.asset.json';
import rivers from '@/data/ak/rivers.json';
export function AtlasMap({id='wereld-staatkundig'}:{id?:string}) {
 const [lands,setLands]=useState<AtlasLand[]>([]);
 useEffect(()=>{let active=true;loadAtlas().then(l=>{if(active)setLands(l)});if(id==='kaart-nederland')import('../data/provincies.json').then(m=>{const t=m.default;const key=Object.keys(t.objects)[0];if(!key)return;const fc=feature(t as never,t.objects[key as keyof typeof t.objects] as never) as unknown as FeatureCollection<Geometry,{statnaam:string}>;if(active)setLands(fc.features.map((f,i)=>({id:String(i),naam:f.properties.statnaam,f})));});return()=>{active=false}},[id]);
 const region=id==='kaart-europa'?'europa':id==='kaart-nederland'?'nederland':'wereld';
 const model=useMemo(()=>atlasPaths(lands,region),[lands,region]);
 const physical=id==='wereld-fysisch',blind=id==='wereld-blind';
 const sphere=region==='wereld'?model.path({type:'Sphere'}):undefined;
 return <svg viewBox="0 0 1600 850" className="h-full w-full" aria-label="Schoolatlas" role="img" shapeRendering="geometricPrecision">
 <defs><clipPath id={`atlas-${id}`}><path d={sphere??'M0 0H1600V850H0Z'}/></clipPath></defs>
 <path d={sphere??'M0 0H1600V850H0Z'} fill="var(--sb-map-zee)"/>
 <g clipPath={`url(#atlas-${id})`}>
 {model.lands.map((l,i)=><path key={`${l.id}-${i}`} d={l.d} fill={physical?'var(--sb-map-land)':blind?'var(--sb-map-stom)':l.color} stroke="var(--sb-map-grens)" strokeWidth="0.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}
 {physical&&<><image href={relief.url} width="1600" height="850" className="ak-relief"/><path d={model.path(rivers as never)??''} stroke="var(--ak-cold)" strokeWidth="0.6" fill="none"/></>}
 {!blind&&model.lands.map((l,i)=>{if(!l.center)return null;const area=model.path.area(l.f);if(area<400)return null;return <text key={`lbl-${l.id}-${i}`} x={l.center[0]} y={l.center[1]} className="ak-map-label" textAnchor="middle" fontSize="12">{l.naam}</text>})}
 </g></svg>
}
