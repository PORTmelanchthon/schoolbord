// Kleine rekenparser zonder eval(): + - * / ^ % ( ) sin cos tan sqrt pi
type Tok = { t: "n"; v: number } | { t: "op"; v: string } | { t: "id"; v: string };

function tokenize(src: string): Tok[] {
  const s = src
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt")
    .replace(/,/g, ".");
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === " ") { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j]!)) j++;
      const v = Number(s.slice(i, j));
      if (!Number.isFinite(v)) throw new Error("Ongeldig getal");
      out.push({ t: "n", v });
      i = j;
    } else if (/[a-z]/i.test(c)) {
      let j = i;
      while (j < s.length && /[a-z]/i.test(s[j]!)) j++;
      out.push({ t: "id", v: s.slice(i, j).toLowerCase() });
      i = j;
    } else if ("+-*/^%()".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
    } else throw new Error("Onbekend teken");
  }
  return out;
}

export function evaluate(src: string, deg = true): number {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === "op" && peek()!.v === v;
  const toRad = (x: number) => (deg ? (x * Math.PI) / 180 : x);
  const fns: Record<string, (x: number) => number> = {
    sin: (x) => Math.sin(toRad(x)),
    cos: (x) => Math.cos(toRad(x)),
    tan: (x) => Math.tan(toRad(x)),
    sqrt: Math.sqrt,
  };

  function expr(): number {
    let v = term();
    while (isOp("+") || isOp("-")) {
      const o = toks[p++]!.v;
      const r = term();
      v = o === "+" ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = power();
    while (isOp("*") || isOp("/")) {
      const o = toks[p++]!.v;
      const r = power();
      v = o === "*" ? v * r : v / r;
    }
    return v;
  }
  function power(): number {
    const b = unary();
    if (isOp("^")) { p++; return Math.pow(b, power()); }
    return b;
  }
  function unary(): number {
    if (isOp("-")) { p++; return -unary(); }
    if (isOp("+")) { p++; return unary(); }
    return postfix();
  }
  function postfix(): number {
    let v = primary();
    while (isOp("%")) { p++; v = v / 100; }
    return v;
  }
  function primary(): number {
    const t = toks[p++];
    if (!t) throw new Error("Onvolledig");
    if (t.t === "n") return t.v;
    if (t.t === "id") {
      if (t.v === "pi") return Math.PI;
      const f = fns[t.v];
      if (!f) throw new Error("Onbekende functie");
      return f(primary());
    }
    if (t.v === "(") {
      const v = expr();
      if (isOp(")")) p++;
      return v;
    }
    throw new Error("Syntaxfout");
  }
  const v = expr();
  if (p < toks.length) throw new Error("Syntaxfout");
  return Math.abs(v) < 1e-12 ? 0 : v;
}

export function formatResult(v: number) {
  if (!Number.isFinite(v)) return "Fout";
  const r = Number(v.toPrecision(12));
  return String(r).replace(".", ",");
}
