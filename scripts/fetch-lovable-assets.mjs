// Eenmalige verhuizing: haalt de afbeeldingen die nu op Lovable's CDN staan (src/assets/*.asset.json)
// op van de live site en zet ze als echte bestanden in src/assets/.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";

const site = process.env.SOURCE_SITE ?? "https://schoolbord.melanchthon.xyz";
for (const file of readdirSync("src/assets").filter(f => f.endsWith(".asset.json"))) {
  const meta = JSON.parse(readFileSync(`src/assets/${file}`, "utf8"));
  const target = `src/assets/${file.replace(/\.asset\.json$/, "")}`;
  if (existsSync(target)) continue;
  const res = await fetch(site + meta.url);
  if (!res.ok) throw new Error(`${meta.url}: HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length !== meta.size) console.warn(`Let op: ${target} is ${bytes.length} bytes, verwacht ${meta.size}`);
  writeFileSync(target, bytes);
  console.log(`✓ ${target} (${bytes.length} bytes)`);
}
