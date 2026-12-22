import type { BoardState, Settings, Tab } from "./types";

/** Wat dit venster het laatst las of opsloeg. Klassen die nog precies hetzelfde object zijn, zijn hier niet gewijzigd. */
export interface Basis { tabs: Map<string, Tab>; settings: Settings | null }

/** Voegt de opgeslagen borden van een ander tabblad samen met dit venster, per klas:
 *  een klas die hier gewijzigd is blijft zoals hier, elke andere klas volgt de opslag. */
export function voegSamen(lokaal: { tabs: Tab[]; settings: Settings; activeTabId: string }, basis: Basis, extern: BoardState): { tabs: Tab[]; settings: Settings; activeTabId: string } {
  const hier = new Map(lokaal.tabs.map((t) => [t.id, t]));
  const gewijzigd = (t: Tab) => basis.tabs.get(t.id) !== t;
  const tabs: Tab[] = [];
  for (const t of extern.tabs) {
    const eigen = hier.get(t.id);
    if (eigen) tabs.push(gewijzigd(eigen) ? eigen : t);
    else if (!basis.tabs.has(t.id)) tabs.push(t); // elders toegevoegd; stond hij wel in de basis, dan is hij hier gesloten
  }
  const opgeslagen = new Set(extern.tabs.map((t) => t.id));
  // Hier toegevoegd, of elders gesloten terwijl er hier nog aan gewerkt is: bewaren.
  for (const t of lokaal.tabs) if (!opgeslagen.has(t.id) && gewijzigd(t)) tabs.push(t);
  if (!tabs.length) tabs.push(...lokaal.tabs);
  return {
    tabs,
    settings: lokaal.settings === basis.settings ? extern.settings : lokaal.settings,
    activeTabId: tabs.some((t) => t.id === lokaal.activeTabId) ? lokaal.activeTabId : tabs[0]!.id,
  };
}
