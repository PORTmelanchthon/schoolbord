import { useState } from "react";
import { Check, Pencil, BookOpen, List, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";

export function Vandaag({ data, update }: WidgetProps) {
  const [editing, setEditing] = useState(!data.lesdoel && !data.programma && !data.huiswerk);
  const sections = [
    { key: "lesdoel", label: "Lesdoel", Icon: BookOpen },
    { key: "programma", label: "Programma", Icon: List },
    { key: "huiswerk", label: "Huiswerk", Icon: NotebookPen },
  ] as const;
  return (
    <div className="sb-today flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 justify-end px-4 pt-2">
        <Button variant={editing ? "default" : "ghost"} size="icon" aria-label={editing ? "Klaar" : "Vandaag bewerken"} title={editing ? "Klaar" : "Bewerken"} onClick={() => setEditing(!editing)}>
          {editing ? <Check /> : <Pencil />}
        </Button>
      </div>
      <div className="sb-selectable min-h-0 flex-1 overflow-auto px-5 pb-5">
        {sections.map(({ key, label, Icon }) => (
          <section key={key} className="sb-today-section border-b border-border last:border-0">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><Icon className="h-5 w-5 shrink-0" />{label}</h2>
            {editing ? key === "lesdoel" ? (
              <input aria-label={label} value={data[key] ?? ""} onChange={(e) => update({ [key]: e.target.value.replace(/[\r\n]/g, " ") })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-ring" />
            ) : (
              <textarea aria-label={label} rows={3} value={data[key] ?? ""} onChange={(e) => update({ [key]: e.target.value })} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-ring" />
            ) : key === "lesdoel" ? (
              <p className="sb-today-goal font-bold">{data[key] || "—"}</p>
            ) : (
              <ul className="sb-today-list space-y-2">
                {String(data[key] ?? "").split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => <li key={index} className="flex gap-3"><span className="text-accent">•</span><span className="min-w-0">{line}</span></li>)}
                {!String(data[key] ?? "").trim() && <li className="text-muted-foreground">—</li>}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}