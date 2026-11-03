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
- Widget placement and arrangement share browser-safe geometry helpers; unpinned widgets use an equal grid regardless of widget type so combined tools receive equal space.
- Vandaag uses the existing per-class widget data and persistence; no separate storage mechanism is needed.
