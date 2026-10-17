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
    { icon: "presentatie", text: "Instructie", offset: 0 },
    { icon: "stilte", text: "Zelfstandig werken", offset: Math.round(duration / 3) },
    { icon: "opruimen", text: "Opruimen & afsluiting", offset: duration - 5 },
  ].map(({ icon, text, offset }) => ({ id: id(), time: timeLabel(start + offset), icon, text, done: false }));
}
export function resizeLesson(rows: LessonRow[], oldDuration: number, newDuration: number): LessonRow[] {
  const first = rows[0];
  if (!first) return rows;
  const start = timeMinutes(first.time);
  return rows.map((row) => ({ ...row, time: timeLabel(start + Math.round(((timeMinutes(row.time) - start + 1440) % 1440) * newDuration / oldDuration)) }));
}
export function symbolPatch(row: LessonRow, icon: string, label: string, standardLabels: string[]) {
  const isDefault = !row.text.trim() || standardLabels.includes(row.text) || row.text === "Opruimen & afsluiting";
  return isDefault ? { icon, text: label } : { icon };
}