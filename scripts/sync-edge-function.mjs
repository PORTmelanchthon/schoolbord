// Kopieert de gedeelde woordwolk-code uit src/sb naar supabase/functions/wordcloud (Deno-imports).
// Gebruik: node scripts/sync-edge-function.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";

const files = [
  ["src/sb/wordcloud.ts", "supabase/functions/wordcloud/wordcloud.ts"],
  ["src/sb/wordcloud.server.ts", "supabase/functions/wordcloud/wordcloud.server.ts"],
  ["src/sb/wordcloud.schemas.ts", "supabase/functions/wordcloud/wordcloud.schemas.ts"],
];
export function toDeno(source) {
  return "// GEGENEREERD door scripts/sync-edge-function.mjs — niet hier bewerken.\n" + source
    .replace(/from "\.\/(wordcloud(?:\.server|\.schemas)?)"/g, 'from "./$1.ts"')
    .replace(/from "@supabase\/supabase-js"/g, 'from "npm:@supabase/supabase-js@2"')
    .replace(/from "zod"/g, 'from "npm:zod@3"');
}
const check = process.argv.includes("--check");
let stale = false;
for (const [src, dest] of files) {
  const want = toDeno(readFileSync(src, "utf8"));
  let have = "";
  try { have = readFileSync(dest, "utf8"); } catch { /* nieuw */ }
  if (have === want) continue;
  if (check) { console.error(`Niet in sync: ${dest} (draai npm run sync:edge)`); stale = true; }
  else writeFileSync(dest, want);
}
if (stale) process.exit(1);
