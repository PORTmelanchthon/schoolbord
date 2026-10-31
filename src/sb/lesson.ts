export interface LessonRow { id: string; time: string; text: string; icon: string; done: boolean }
export const LESSON_DURATIONS = [45, 60, 75] as const;
export const lessonDuration = (value: unknown): number => LESSON_DURATIONS.some((d) => d === value) ? Number(value) : 45;
export const timeMinutes = (time: string): number => {
  const [h, m] = time.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? (h ?? 0) * 60 + (m ?? 0) : 0;
};
export const timeLabel = (minutes: number): string => {
  const t = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const id = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export function initialLessonRows(now = new Date(), duration = 45): LessonRow[] {
  const start = now.getHours() * 60 + now.getMinutes();
  return [
    { icon: "presentatie", text: "Instructie", offset: Math.round(duration / 3) },
    { icon: "stilte", text: "Zelfstandig werken", offset: duration - 5 },
    { icon: "opruimen", text: "Opruimen & afsluiting", offset: duration },
  ].map(({ icon, text, offset }) => ({ id: id(), time: timeLabel(start + offset), icon, text, done: false }));
}
export function resizeLesson(rows: LessonRow[], oldDuration: number, newDuration: number, startTime?: string): LessonRow[] {
  const first = rows[0];
  if (!first) return rows;
  const start = startTime ? timeMinutes(startTime) : timeMinutes(first.time) - Math.round(oldDuration / 3);
  return rows.map((row) => ({ ...row, time: timeLabel(start + Math.round(((timeMinutes(row.time) - start + 1440) % 1440) * newDuration / oldDuration)) }));
}

/** Times are phase deadlines, never start times. Midnight is handled relative to lesson start. */
export function lessonEnds(rows: LessonRow[], startTime: string): number[] {
  const start = timeMinutes(startTime);
  return rows.map((row) => (timeMinutes(row.time) - start + 1440) % 1440);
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
export function symbolPatch(row: LessonRow, icon: string, label: string, standardLabels: string[]) {
  const isDefault = !row.text.trim() || standardLabels.includes(row.text) || row.text === "Opruimen & afsluiting";
  return isDefault ? { icon, text: label } : { icon };
}