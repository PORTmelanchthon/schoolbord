import { useRef, useState } from "react";
import { Delete } from "lucide-react";
import type { WidgetProps } from "../registry";
import { evaluate, formatResult } from "../calc";
import { cn } from "@/lib/utils";

interface Som { som: string; uit: string }

/** Toets, naam van het vak in het raster en (voor de schermlezer) een omschrijving. */
const TOETSEN: [toets: string, vak: string, label?: string][] = [
  ["C", "wis", "Alles wissen"], ["±", "teken", "Plus of min"], ["%", "procent", "Procent"], ["÷", "deel", "Gedeeld door"],
  ["7", "n7"], ["8", "n8"], ["9", "n9"], ["×", "keer", "Keer"],
  ["4", "n4"], ["5", "n5"], ["6", "n6"], ["−", "min", "Min"],
  ["1", "n1"], ["2", "n2"], ["3", "n3"], ["+", "plus", "Plus"],
  ["0", "n0"], [",", "komma", "Komma"], ["⌫", "terug", "Laatste wissen"], ["=", "is", "Is"],
];
const FUNCTIES: [toets: string, vak: string][] = [["sin", "f1"], ["cos", "f2"], ["tan", "f3"], ["√", "f4"], ["x²", "f5"], ["π", "f6"], ["(", "f7"], [")", "f8"]];
const soort = (k: string) => k === "=" ? "is" : "÷×−+".includes(k) ? "reken" : k === "C" ? "wis" : /[0-9,]/.test(k) ? "cijfer" : "hulp";

export function Rekenmachine({ data, update }: WidgetProps) {
  const [expr, setExpr] = useState("");
  const [res, setRes] = useState<string | null>(null);
  const [som, setSom] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const eerder: Som[] = Array.isArray(data.eerder) ? data.eerder : [];

  const press = (k: string) => {
    if (k === "C") { setExpr(""); setRes(null); setSom(""); return; }
    if (k === "=") {
      if (!expr || res !== null) return;
      let uit = "Fout";
      try { uit = formatResult(evaluate(expr, data.deg)); } catch { /* blijft "Fout" */ }
      setSom(expr); setRes(uit); setExpr(uit === "Fout" ? "" : uit);
      if (uit !== "Fout") update({ eerder: [...eerder, { som: expr, uit }].slice(-8) });
      return;
    }
    // Na = begint een cijfer of functie een nieuwe som; een bewerking rekent door met de uitkomst.
    const nieuw = res !== null && /^([0-9,(π√]|sin|cos|tan)$/.test(k);
    setRes(null); setSom("");
    if (k === "⌫") { setExpr((e) => e.replace(/(sin\(|cos\(|tan\(|√\(|.)$/, "")); return; }
    if (k === "±") { setExpr((e) => (e.startsWith("−(") && e.endsWith(")") ? e.slice(2, -1) : e ? `−(${e})` : "−")); return; }
    if (k === "x²") { setExpr((e) => (e ? `(${e})^2` : e)); return; }
    const erbij = ["sin", "cos", "tan", "√"].includes(k) ? `${k}(` : k;
    setExpr((e) => (nieuw ? "" : e) + erbij);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const map: Record<string, string> = { Enter: "=", "=": "=", Escape: "C", Backspace: "⌫", "*": "×", "/": "÷", "-": "−", ".": "," };
    const k = map[e.key] ?? (/^[0-9+()%^,]$/.test(e.key) ? e.key : null);
    if (k) { e.preventDefault(); press(k); }
  };
  const groot = res ?? (expr || "0");

  return (
    <div ref={ref} tabIndex={0} onKeyDown={onKey} onPointerDown={() => ref.current?.focus()} className={cn("rk", data.sci && "rk-sci")}>
      <div className="rk-scherm">
        <div className="rk-keuze">
          <button type="button" aria-pressed={!!data.sci} title="Wetenschappelijke functies" onClick={() => update({ sci: !data.sci })}>f(x)</button>
          {data.sci && <button type="button" title="Graden of radialen" onClick={() => update({ deg: !data.deg })}>{data.deg ? "graden" : "rad"}</button>}
        </div>
        <ol className="rk-eerder" aria-label="Eerdere sommen">
          {[...eerder].reverse().map((s, i) => (
            <li key={eerder.length - i}><button type="button" title="Reken verder met deze uitkomst" onClick={() => { setExpr(s.uit); setRes(null); setSom(""); }}><span>{s.som} =</span> <b>{s.uit}</b></button></li>
          ))}
        </ol>
        <div className="rk-uitkomst">
          <div className="rk-som">{som ? `${som} =` : ""}</div>
          <div className="rk-getal" aria-live="polite" style={{ "--len": Math.max(5, groot.length) } as React.CSSProperties}><bdi>{groot}</bdi></div>
        </div>
      </div>
      <div className="rk-toetsen">
        {data.sci && FUNCTIES.map(([k, vak]) => <button type="button" key={k} onClick={() => press(k)} style={{ gridArea: vak }} className="rk-toets rk-hulp">{k}</button>)}
        {TOETSEN.map(([k, vak, label]) => (
          <button type="button" key={k} aria-label={label} onClick={() => press(k)} style={{ gridArea: vak }} className={`rk-toets rk-${soort(k)}`}>{k === "⌫" ? <Delete /> : k}</button>
        ))}
      </div>
    </div>
  );
}
