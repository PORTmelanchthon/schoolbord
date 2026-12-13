/* Houdt de vinkjes vast als het venster even opnieuw laadt (bv. bij Groot bekijken / Verkleinen).
   Alleen bij herladen binnen enkele seconden; een nieuw geopende animatie begint gewoon leeg. */
(function(){
  const sleutel="schoolbord-anim:"+location.pathname;
  const vakjes=()=>[...document.querySelectorAll('input[type=checkbox]')];
  addEventListener("pagehide",()=>{try{sessionStorage.setItem(sleutel,JSON.stringify({t:Date.now(),v:vakjes().map(i=>i.checked)}))}catch{}});
  try{
    const s=JSON.parse(sessionStorage.getItem(sleutel)||"null");sessionStorage.removeItem(sleutel);
    if(s&&Date.now()-s.t<5000)vakjes().forEach((i,n)=>{if(n<s.v.length&&i.checked!==s.v[n]){i.checked=s.v[n];i.dispatchEvent(new Event("change",{bubbles:true}))}});
  }catch{}
})();
