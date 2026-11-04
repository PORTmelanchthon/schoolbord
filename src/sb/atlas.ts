import { geoEqualEarth, geoMercator, geoPath, geoCentroid } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'i18n-iso-countries';
import type { FeatureCollection, Geometry, Feature } from 'geojson';
import { landNaam } from './kaarten';
export const ATLAS_W = 1600, ATLAS_H = 850;
export const worldProjection = () => geoEqualEarth().fitExtent([[12,12],[1588,838]], {type:'Sphere'});
export interface AtlasLand { id:string; naam:string; f:Feature<Geometry>; }
let cache: Promise<AtlasLand[]> | undefined;
export function loadAtlas() {
  cache ??= import('world-atlas/countries-50m.json').then(m => {
    const t = m.default;
    const fc = feature(t as never,t.objects.countries as never) as unknown as FeatureCollection<Geometry,{name:string}>;
    return fc.features.map((f,i)=>({id:String(f.id??i),naam:landNaam(countries.numericToAlpha2(String(f.id).padStart(3,'0')), f.properties.name),f}));
  });
  return cache;
}
export function atlasPaths(lands:AtlasLand[], region='wereld') {
  const p = region==='wereld' ? worldProjection() : geoMercator().fitExtent([[30,25],[1570,825]], {type:'MultiPoint',coordinates:region==='europa'?[[-15,35],[35,70]]:[[3.3,50.7],[7.3,53.6]]});
  const path = geoPath(p);
  return { projection:p, path, lands:lands.map((l,i)=>({...l,d:path(l.f)??'', center:p(geoCentroid(l.f)),color:`var(--sb-map-${i%6+1})`})) };
}
