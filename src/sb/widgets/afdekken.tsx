import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";

export function Afdekken({ data, update }: WidgetProps) {
  const shown = data.shown === true;
  return <div className={shown ? "sb-cover-revealed flex h-full items-end justify-center p-3" : "flex h-full items-end justify-center bg-primary p-3"}>
    <Button variant="secondary" className="h-12 gap-2 px-5" onClick={() => update({ shown: !shown })}>
      {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}{shown ? "Afdekken" : "Antwoord tonen"}
    </Button>
  </div>;
}