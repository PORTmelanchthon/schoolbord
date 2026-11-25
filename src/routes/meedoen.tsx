import { createFileRoute } from "@tanstack/react-router";
import { WordCloudJoin } from "@/sb/components/WordCloudJoin";

export const Route = createFileRoute("/meedoen")({
  head: () => ({ meta: [
    { title: "Meedoen met de woordwolk — Schoolbord" },
    { name: "description", content: "Scan de QR-code of typ de pincode om direct woorden naar het digibord te sturen." },
    { property: "og:title", content: "Meedoen met de woordwolk — Schoolbord" },
    { property: "og:description", content: "Doe mee aan de woordwolk van je klas, zonder account. De klas ziet alleen woorden." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex, nofollow" },
    { name: "referrer", content: "no-referrer" },
  ] }),
  component: WordCloudJoin,
});