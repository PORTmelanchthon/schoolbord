<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Schoolbord app lives in `src/sb/`: add widgets only via one entry in `src/sb/registry.tsx` — keeps header/dock/storage untouched when extending.
- All board state is client-only (zustand in `src/sb/store.ts`, localStorage `schoolbord:v1`, validated on load/import) — product promise: no backend, no account, no tracking.
- Lesson timing and symbol-text rules live in the browser-safe `src/sb/lesson.ts` module so widget defaults, settings and tests use the same logic.
- Lesson rows store phase deadlines with timingVersion 2; legacy start-time rows migrate on use without overwriting their text, and a stored lesson start anchors the countdown across reloads.
- Score arithmetic is kept in the browser-safe `src/sb/score.ts` module so the scoreboard and tests share scoring behavior.
- Simple permission-style classroom rules use a separate `klasregels` data field; legacy custom rule lists remain preserved in board storage.
- Widget placement, content-priority arrangement (repeat clicks cycle smart → mirrored → equal grid, fitted to one board) and linked edge resizing (columns only: left/right edges linked, heights free per widget) share browser-safe geometry helpers; resize updates geometry atomically while preserving live widget data so adjacent panels never cover each other during a shared-edge resize.
- Vandaag uses the existing per-class widget data and persistence; no separate storage mechanism is needed.

- Atlas rendering uses browser-safe Equal Earth helpers and separate source layers under src/data/ak; reuse them so map backgrounds and lessons stay aligned.
- Backgrounds are validated inside each class tab; legacy global backgrounds remain the fallback so old boards still load.
- Each class saves viewport dimensions with widget geometry and an arrangement flag; viewport resize converts manual geometry proportionally or reapplies content-priority arrangement, with board overflow instead of unreadably narrow content columns.
- Only explicitly classified PB2002 boundaries may be given a tectonic type; blank source values stay unknown to avoid teaching invented classifications.
- Global theme colour lives in Settings and is applied via browser-safe src/sb/theme.ts — one source for contrast-safe primary/accent across all classes.
- Large widget files (screenshots) are stored in IndexedDB via src/sb/files.ts, not localStorage — keeps the board save small.
- Confirmations use confirmDialog() from src/sb/components/ConfirmDialog.tsx (host mounted once in App), never window.confirm — consistent touch-friendly styling.
- Animation enlargement moves a persistent portal host rather than remounting its iframe — preserves the lesson position when returning to the board.
- Widget enlargement moves a persistent portal host into a full-window surface without changing saved geometry — preserves tool state and restoration.
- Dock and picker share client-only floating-position clamping; drawing controls are portaled into the dock — keeps movable controls together and reachable.
- Board resets retain global appearance and leave one empty class; backup imports are validated before replacing boards — avoids losing preferences or importing invalid data.
- Viewer sizing and section navigation use browser-safe `src/sb/viewer.ts`; PDF rendering follows displayed width and native scrolling — keeps enlarged documents sharp and touch-readable without extracting their layout.

- Widget title bar is a full-width in-flow drag bar; a per-widget `data.kaal` flag hides card and bar in rest (shown on hover/selection) — tabs are never covered and dragging stays easy.
- Word-cloud rounds use temporary Lovable Cloud tables accessed only via validated TanStack server functions (`src/sb/wordcloud.functions.ts` / `src/sb/wordcloud.server.ts`) with 4-digit join codes and private host/participant tokens kept out of board localStorage — works across school Wi-Fi and 4G/5G while Schoolbord itself remains local-only without accounts, and clearing/unmounting/expiry deletes all round data.
- Word-cloud validation and projections live in browser-safe `src/sb/wordcloud.ts` and server projections in `src/sb/wordcloud.server.ts`; host tokens stay in URL fragments, names appear only in the non-anonymous lobby or on explicit teacher request, and student snapshots contain only their own name — prevents accidental classroom disclosure.
- Word-cloud placement uses dynamically imported d3-cloud with collision checks and a complete fallback — repeated answers grow without silently hiding words.
- Word-cloud moderation uses canonical aliases and per-question answers with a database quota guard; question transitions retain participant tokens — preserves spelling, privacy and limits during concurrent submissions.
- Mobile board navigation hides persistent widget hosts instead of unmounting them; saved desktop geometry is unchanged — switching widgets keeps rounds and tool state alive.- The "Menselijk lichaam" widget loads per-system model files from public/anatomie/ (built by scripts/anatomie/maak-anatomie.py from Human Atlas/BodyParts3D, CC BY 4.0, attribution shown in the widget) — only enabled systems download, and Dutch organ names/explanations live in src/sb/data/lichaam.ts.
- Widget menu lives in `src/sb/components/WidgetMenu.tsx` (search/usage/grid rules in browser-safe `src/sb/widgetmenu.ts`): everything visible at once, never scrolls, fixed window size per filter. A new widget also gets a small drawing in `menuPlaatjes.tsx` (a test checks this).
