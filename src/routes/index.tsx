import { createFileRoute } from "@tanstack/react-router";
import { SchoolbordApp } from "@/sb/App";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Schoolbord — gratis digibord voor in de klas" },
      { name: "description", content: "Timer, stoplicht, namenkiezer, dagplanning en meer op je digibord. Gratis, zonder account en zonder tracking." },
      { property: "og:title", content: "Schoolbord — gratis digibord voor in de klas" },
      { property: "og:description", content: "Klasse-widgets voor op het digibord. Alles blijft in je eigen browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SchoolbordApp,
});
