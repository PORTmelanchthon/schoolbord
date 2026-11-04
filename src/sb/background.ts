import type { BackgroundSettings } from './types';
export const DEFAULT_BACKGROUND:BackgroundSettings={id:'donkerblauw',fit:'contain',dim:0,locked:true,zoom:1,x:0,y:0};
export function validateBackground(value:unknown):BackgroundSettings|undefined {
 if(!value||typeof value!=='object') return undefined;
 const b=value as Partial<BackgroundSettings>;
 if(typeof b.id!=='string') return undefined;
 const num=(v:unknown,d:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 return {id:b.id,image:typeof b.image==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(b.image)&&b.image.length<2500000?b.image:undefined,fit:b.fit==='cover'||b.fit==='center'?b.fit:'contain',dim:num(b.dim,0,0,60),locked:b.locked!==false,zoom:num(b.zoom,1,1,4),x:num(b.x,0,-2000,2000),y:num(b.y,0,-2000,2000)};
}
export async function resizeUpload(file:File):Promise<string> {
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Kies een JPG-, PNG- of WebP-afbeelding.');
 if(file.size>40*1024*1024) throw new Error('Kies een afbeelding kleiner dan 40 MB.');
 const bitmap=await createImageBitmap(file);const scale=Math.min(1,4096/bitmap.width,4096/bitmap.height);
 const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 const ctx=canvas.getContext('2d');if(!ctx) throw new Error('Afbeelding kon niet worden verkleind.');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let out=canvas.toDataURL('image/webp',0.82);if(out.length>2200000) out=canvas.toDataURL('image/webp',0.55);
 if(out.length>2200000) throw new Error('Deze afbeelding is na verkleinen nog te groot voor browseropslag.');return out;
}
