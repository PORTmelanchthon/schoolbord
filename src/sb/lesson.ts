export interface LessonRow { id: string; time: string; text: string; icon: string; done: boolean }
export const timeMinutes = (time: string): number => {
  const [h, m] = time.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? (h ?? 0) * 60 + (m ?? 0) : 0;
};
export const timeLabel = (minutes: number): string => {
  const t = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const id = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/** Next whole hour or quarter from now (08:07 -> 08:15). */
export const nextQuarter = (now = new Date()): string => timeLabel(Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15);

/** Standard activities; the lesson length is simply the sum of their minutes. */
export const DEFAULT_ACTIVITIES = [
  { icon: "presentatie", text: "Instructie", minutes: 10 },
  { icon: "stilte", text: "Zelfstandig werken", minutes: 25 },
  { icon: "opruimen", text: "Afsluiting", minutes: 10 },
];
/** Build rows (end times) from a start time and minutes per activity. */
export function rowsFromMinutes(startTime: string, items: { icon: string; text: string; minutes: number; id?: string }[]): LessonRow[] {
  let acc = timeMinutes(startTime);
  return items.map((item) => { acc += Math.max(1, Math.round(item.minutes)); return { id: item.id ?? id(), icon: item.icon, text: item.text, time: timeLabel(acc), done: false }; });
}
export function initialLessonRows(startTime: string): LessonRow[] {
  return rowsFromMinutes(startTime, DEFAULT_ACTIVITIES);
}

/** Times are phase deadlines, never start times. Midnight is handled relative to lesson start. */
export function lessonEnds(rows: LessonRow[], startTime: string): number[] {
  const start = timeMinutes(startTime);
  return rows.map((row) => (timeMinutes(row.time) - start + 1440) % 1440);
}
export const activityMinutes = (rows: LessonRow[], startTime: string): number[] => {
  const ends = lessonEnds(rows, startTime);
  return ends.map((end, i) => end - (ends[i - 1] ?? 0));
};
/** Total lesson length = sum of activity minutes. */
export const lessonTotal = (rows: LessonRow[], startTime: string): number => lessonEnds(rows, startTime).at(-1) ?? 0;
/** Moving the start keeps every activity's minutes. */
export function shiftLesson(rows: LessonRow[], oldStart: string, newStart: string): LessonRow[] {
  const delta = timeMinutes(newStart) - timeMinutes(oldStart);
  return rows.map((row) => ({ ...row, time: timeLabel(timeMinutes(row.time) + delta) }));
}
export function validLesson(rows: LessonRow[], startTime: string): boolean {
  const ends = lessonEnds(rows, startTime);
  return ends.length > 0 && ends.every((end, i) => end > (ends[i - 1] ?? 0) && end <= 240);
}
export function lessonPhase(rows: LessonRow[], startTime: string, elapsedMinutes: number) {
  const ends = lessonEnds(rows, startTime);
  const index = ends.findIndex((end) => elapsedMinutes < end);
  const end = ends[index] ?? 0;
  const begin = ends[index - 1] ?? 0;
  return { index, remaining: Math.max(0, end - elapsedMinutes), progress: index < 0 ? 1 : Math.max(0, Math.min(1, (elapsedMinutes - begin) / Math.max(1, end - begin))) };
}
export function extendLesson(rows: LessonRow[], index: number, minutes = 5): LessonRow[] {
  return rows.map((row, i) => i >= index ? { ...row, time: timeLabel(timeMinutes(row.time) + minutes) } : row);
}
/** −5 tijdens de les: nooit korter dan verstreken tijd + 1 minuut. */
export function shortenLesson(rows: LessonRow[], startTime: string, index: number, elapsed: number, minutes = 5): LessonRow[] {
  const ends = lessonEnds(rows, startTime);
  const end = ends[index];
  if (end === undefined) return rows;
  const begin = ends[index - 1] ?? 0;
  const floor = Math.max(begin + 1, Math.ceil(elapsed) + 1);
  const delta = Math.max(0, Math.min(minutes, end - floor));
  return delta ? extendLesson(rows, index, -delta) : rows;
}
/** Volgende: huidige activiteit eindigt nu, de rest schuift mee. */
export function skipPhase(rows: LessonRow[], startTime: string, index: number, elapsed: number): LessonRow[] {
  const end = lessonEnds(rows, startTime)[index];
  if (end === undefined) return rows;
  return extendLesson(rows, index, -Math.max(0, end - elapsed));
}
/** +5 na "Les afgerond": laatste activiteit loopt uit tot nu + minuten. */
export function extendFinished(rows: LessonRow[], startTime: string, elapsed: number, minutes = 5): LessonRow[] {
  const last = rows.length - 1;
  const end = lessonEnds(rows, startTime)[last];
  if (end === undefined) return rows;
  return extendLesson(rows, last, Math.max(end, Math.ceil(elapsed)) + minutes - end);
}
/** Voeg een activiteit direct na index in; eerdere tijden blijven gelijk. */
export function insertActivity(rows: LessonRow[], startTime: string, index: number, item: { icon: string; text: string; minutes: number; id?: string }): LessonRow[] {
  const mins = activityMinutes(rows, startTime);
  const items: { icon: string; text: string; minutes: number; id?: string }[] = rows.map((r, i) => ({ id: r.id, icon: r.icon, text: r.text, minutes: mins[i] ?? 5 }));
  items.splice(Math.max(0, index + 1), 0, item);
  return rowsFromMinutes(startTime, items);
}
/** Verplaats een activiteit (slepen); duur per activiteit blijft gelijk, eindtijden schuiven mee. */
export function moveActivity(rows: LessonRow[], startTime: string, from: number, to: number): LessonRow[] {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows;
  const mins = activityMinutes(rows, startTime);
  const items = rows.map((r, i) => ({ id: r.id, icon: r.icon, text: r.text, minutes: mins[i] ?? 5 }));
  const [moved] = items.splice(from, 1);
  items.splice(to, 0, moved!);
  return rowsFromMinutes(startTime, items);
}
/** Verwijder een activiteit; latere activiteiten schuiven naar voren. */
export function removeActivity(rows: LessonRow[], startTime: string, rowId: string): LessonRow[] {
  const mins = activityMinutes(rows, startTime);
  return rowsFromMinutes(startTime, rows.map((r, i) => ({ id: r.id, icon: r.icon, text: r.text, minutes: mins[i] ?? 5 })).filter((r) => r.id !== rowId));
}
/** Hervatten na pauze: huidige en komende activiteiten schuiven de pauzeduur op. */
export function resumeLesson(rows: LessonRow[], index: number, pausedMs: number): LessonRow[] {
  return extendLesson(rows, Math.max(0, index), Math.round(pausedMs / 60000));
}
export function migrateLessonRows(rows: LessonRow[], duration: number): LessonRow[] {
  const start = timeMinutes(rows[0]?.time ?? "00:00");
  return rows.map((row, i) => ({ ...row, time: rows[i + 1]?.time ?? timeLabel(start + duration), done: false }));
}
/** −5: altijd naar het vorige 5-tal, nooit onder 5 minuten (6 → 5, 10 → 5, 12 → 10). */
export function stepDown5(m: number): number { return Math.max(5, Math.ceil(m / 5) * 5 - 5); }
/** +5: altijd naar het volgende 5-tal (1 → 5, 6 → 10, 10 → 15), maximaal 120. */
export function stepUp5(m: number): number { return Math.min(120, Math.floor(m / 5) * 5 + 5); }
