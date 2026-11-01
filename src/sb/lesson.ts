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
export function migrateLessonRows(rows: LessonRow[], duration: number): LessonRow[] {
  const start = timeMinutes(rows[0]?.time ?? "00:00");
  return rows.map((row, i) => ({ ...row, time: rows[i + 1]?.time ?? timeLabel(start + duration), done: false }));
}
