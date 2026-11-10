import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Move one persistent animation surface, never reload its iframe on enlarge/return. */
export function AnimationScreen({ children, title }: { children: ReactNode; title: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);

  useEffect(() => {
    const element = document.createElement("div");
    element.className = "flex h-full min-h-0 flex-1 flex-col bg-background text-foreground";
    slot.current?.appendChild(element);
    setHost(element);
    return () => { element.remove(); };
  }, []);

  const close = () => {
    if (!host || !openRef.current) return;
    openRef.current = false;
    if (document.fullscreenElement === host) document.exitFullscreen().catch(() => {});
    slot.current?.appendChild(host);
    host.className = "flex h-full min-h-0 flex-1 flex-col bg-background text-foreground";
    setOpen(false);
    trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
    };
    const fullscreen = () => { if (!document.fullscreenElement) close(); };
    const board = document.querySelector<HTMLElement>(".sb-root");
    const wasInert = board?.inert ?? false;
    if (board) board.inert = true;
    closeButton.current?.focus();
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      if (board) board.inert = wasInert;
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [open, host]);

  const enlarge = () => {
    if (!host) return;
    document.body.appendChild(host);
    host.className = "fixed inset-0 z-[2000000] flex min-h-0 flex-col bg-background text-foreground";
    openRef.current = true;
    setOpen(true);
    // Native fullscreen also lets Escape work while focus is inside the external iframe.
    host.requestFullscreen?.().catch(() => { /* Fixed full-window surface remains available. */ });
  };

  return <div ref={slot} className="flex min-h-0 flex-1 flex-col">
    {host && createPortal(<>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-card px-3 py-2">
        <span className="min-w-0 truncate text-sm font-semibold">{title}</span>
        {open ? <Button ref={closeButton} variant="secondary" className="h-12 shrink-0 gap-2 px-4" onClick={close}><X />Verkleinen</Button>
          : <Button ref={trigger} variant="secondary" className="h-12 shrink-0 gap-2 px-4" onClick={enlarge}><Maximize />Groot bekijken</Button>}
      </div>
      {children}
    </>, host)}
  </div>;
}