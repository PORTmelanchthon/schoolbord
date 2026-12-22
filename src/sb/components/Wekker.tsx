import { useEffect } from "react";
import { toast } from "sonner";
import { beep } from "../hooks";
import { useBoard } from "../store";
import { ruimRondesOp } from "../wolkronde";

/** Te lang geleden afgelopen (bord stond dicht): dan niet alsnog piepen. */
const TE_LAAT = 60_000;

/** Houdt de timers van alle klassen in de gaten, ook als een andere klas openstaat of het widget is ingeklapt. */
export function Wekker() {
  useEffect(() => {
    const kijk = () => {
      const s = useBoard.getState(), nu = Date.now();
      for (const t of s.tabs) for (const w of t.widgets) {
        if (w.type !== "timer" || !w.data?.running || typeof w.data.endAt !== "number" || w.data.endAt > nu) continue;
        const op = nu - w.data.endAt < TE_LAAT;
        s.updateDataIn(t.id, w.id, { running: false, paused: false, remaining: 0, endAt: null, done: true });
        if (!op) continue;
        beep(3);
        if (t.id !== s.activeTabId) toast(`Timer van ${t.naam} is klaar`, { duration: 10000, action: { label: "Naar klas", onClick: () => useBoard.getState().setActiveTab(t.id) } });
      }
    };
    kijk();
    const id = setInterval(kijk, 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => ruimRondesOp(), []);
  return null;
}
