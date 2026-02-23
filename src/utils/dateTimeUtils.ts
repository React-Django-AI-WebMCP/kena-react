import { format, parse, addMinutes } from 'date-fns';

/** Format date for date input YYYY-MM-DD */
export const toDateInputValue = (d: Date): string => format(d, 'yyyy-MM-dd');

/** Format time for time input HH:mm */
export const toTimeInputValue = (d: Date): string => format(d, 'HH:mm');

/** Parse date + time strings (YYYY-MM-DD, HH:mm) to Date in UTC */
export const parseDateAndTime = (dateStr: string, timeStr: string): Date => {
  const combined = `${dateStr}T${timeStr}:00.000Z`;
  return new Date(combined);
};

/** Total hours between start and end (decimal) */
export const durationHours = (start: Date, end: Date): number =>
  (end.getTime() - start.getTime()) / (1000 * 60 * 60);

/** Given date, start time, and duration in hours, return new end Date */
export const endTimeFromDuration = (
  dateStr: string,
  startTimeStr: string,
  durationHoursValue: number
): Date => {
  const start = parseDateAndTime(dateStr, startTimeStr);
  return addMinutes(start, Math.round(durationHoursValue * 60));
};

/** Build ISO string for API from date + time inputs */
export const toISOString = (dateStr: string, timeStr: string): string => {
  const d = parseDateAndTime(dateStr, timeStr);
  return d.toISOString();
};
