// Browser-safe numeriek → alpha-2 landcode (vervangt i18n-iso-countries, dat in de bundel crasht).
import codes from "i18n-iso-countries/codes.json";
const map: Record<string, string> = {};
for (const [a2, , num] of codes as [string, string, string][]) map[num] = a2;
export const numericToAlpha2 = (n: string): string | undefined => map[n];
