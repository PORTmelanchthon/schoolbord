// Browser-safe numeriek → alpha-2 landcode (vervangt i18n-iso-countries, dat in de bundel crasht).
import codes from "i18n-iso-countries/codes.json";
const map: Record<string, string> = {};
for (const c of codes as string[][]) map[c[2]] = c[0];
export const numericToAlpha2 = (n: string): string | undefined => map[n];
