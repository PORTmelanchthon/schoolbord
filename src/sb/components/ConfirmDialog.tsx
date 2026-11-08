import { useEffect, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Ask { title: string; body?: string; ok?: string; resolve: (v: boolean) => void }
let push: ((a: Ask) => void) | null = null;

/** Rustige Schoolbord-bevestiging in plaats van window.confirm. */
export function confirmDialog(title: string, opts: { body?: string; ok?: string } = {}): Promise<boolean> {
  return new Promise((resolve) => { if (push) push({ title, ...opts, resolve }); else resolve(false); });
}

export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null);
  useEffect(() => { push = setAsk; return () => { push = null; }; }, []);
  const close = (v: boolean) => { ask?.resolve(v); setAsk(null); };
  return (
    <AlertDialog open={!!ask} onOpenChange={(o) => { if (!o) close(false); }}>
      <AlertDialogContent className="max-w-md rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl">{ask?.title}</AlertDialogTitle>
          {ask?.body && <AlertDialogDescription className="text-base">{ask.body}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-11 px-5 text-base" onClick={() => close(false)}>Annuleren</AlertDialogCancel>
          <AlertDialogAction className={cn(buttonVariants({ variant: "destructive" }), "h-11 px-5 text-base")} onClick={() => close(true)}>{ask?.ok ?? "Ja, doorgaan"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
