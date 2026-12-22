import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** Aantal kolommen waarbij n vakken zo groot mogelijk worden in een vlak met verhouding breedte/hoogte.
 *  vak = gewenste verhouding (breedte/hoogte) van één vak. */
export function besteKolommen(n: number, verhouding: number, vak: number): number {
  let beste = 1, maat = 0;
  for (let c = 1; c <= n; c++) {
    const m = Math.min(verhouding / c / vak, 1 / Math.ceil(n / c));
    if (m > maat + 1e-6) { maat = m; beste = c; }
  }
  return beste;
}

/** Verdeelt n vakken over het beschikbare vlak zonder te scrollen: hang `ref` aan het vlak, gebruik `kolommen` en `rijen`. */
export function usePassend(n: number, vak: number) {
  const [verhouding, setVerhouding] = useState(1.5);
  const kijker = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    kijker.current?.disconnect();
    if (!el) return;
    const meet = () => { if (el.clientHeight > 0) setVerhouding(el.clientWidth / el.clientHeight); };
    meet();
    kijker.current = new ResizeObserver(meet);
    kijker.current.observe(el);
  }, []);
  const kolommen = besteKolommen(Math.max(1, n), verhouding, vak);
  return { ref, kolommen, rijen: Math.ceil(Math.max(1, n) / kolommen) };
}

/** Verdeling met een ondergrens voor de letters: past niet alles leesbaar, dan minder vakken per blad.
 *  b en h zijn de maten van één vak in em. */
export function leesbareBladen(n: number, vlak: { w: number; h: number }, b: number, h: number, minimum = 16, maximum = 40) {
  for (let per = Math.max(1, n); per >= 1; per--) {
    const kolommen = besteKolommen(per, vlak.w / Math.max(1, vlak.h), b / h), rijen = Math.ceil(per / kolommen);
    const letter = Math.min(maximum, vlak.w / kolommen / b, vlak.h / rijen / h);
    if (letter >= minimum || per === 1) return { per, kolommen, rijen, letter: Math.max(11, Math.floor(letter * 10) / 10) };
  }
  return { per: 1, kolommen: 1, rijen: 1, letter: minimum };
}

/** Maat van een vlak in CSS-pixels. */
export function useMaat() {
  const [maat, setMaat] = useState({ w: 480, h: 300 });
  const kijker = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    kijker.current?.disconnect();
    if (!el) return;
    const meet = () => { if (el.clientHeight > 0) setMaat({ w: el.clientWidth, h: el.clientHeight }); };
    meet();
    kijker.current = new ResizeObserver(meet);
    kijker.current.observe(el);
  }, []);
  return { ref, maat };
}

/** Scrolt er iets verticaal in dit vlak (tekstvakken niet meegerekend)? */
const looptOver = (el: HTMLElement) => {
  if (el.scrollHeight > el.clientHeight + 2) return true;
  for (const e of el.querySelectorAll<HTMLElement>("*")) {
    if (e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0 && e.tagName !== "TEXTAREA" && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true;
  }
  return false;
};
const STAPPEN = [1, 0.92, 0.85, 0.78, 0.71, 0.65];

/** Past de inhoud niet, dan tekent de browser het vlak alsof het venster groter is, en dan verkleind.
 *  Onder 65% wordt het onleesbaar; dan blijft scrollen over. */
export function useKrimp(ref: RefObject<HTMLElement | null>, aan: boolean, sleutel: unknown) {
  const pas = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    for (const stap of aan ? STAPPEN : [1]) {
      el.style.zoom = stap === 1 ? "" : String(stap);
      if (!aan || !looptOver(el)) break;
    }
  }, [ref, aan]);
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || !aan) { pas(); return; }
    // Het venster zelf volgen (niet het vlak), anders reageert de meting op haar eigen verkleining.
    let raf = 0;
    const straks = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(pas); };
    const maat = new ResizeObserver(straks);
    maat.observe(el);
    const inhoud = new MutationObserver(straks);
    if (ref.current) inhoud.observe(ref.current, { childList: true, subtree: true });
    void document.fonts?.ready.then(straks);
    return () => { cancelAnimationFrame(raf); maat.disconnect(); inhoud.disconnect(); };
  }, [ref, aan, pas, sleutel]);
}
