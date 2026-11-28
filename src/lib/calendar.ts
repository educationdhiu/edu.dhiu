import type { UpdateItem } from '../types';
import { stripHtmlToText } from './format';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseClockTime(raw: string): { hour: number; minute: number } | null {
  const match = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function formatUtcStamp(date: Date): string {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

/**
 * Generates an RFC 5545 .ics calendar invite for a departmental event and triggers download.
 */
export function downloadEventIcs(event: UpdateItem, organizerName: string): void {
  const [yearStr, monthStr, dayStr] = event.date.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!year || !month || !day) {
    return;
  }

  const dateCompact = `${year}${pad2(month)}${pad2(day)}`;
  let dtStartLine = `DTSTART;VALUE=DATE:${dateCompact}`;
  let dtEndLine = '';

  if (event.time) {
    const cleaned = event.time.replace(/\bIST\b/gi, '').trim();
    const parts = cleaned.split(/[–—-]/).map((s) => s.trim());
    const start = parts[0] ? parseClockTime(parts[0]) : null;
    const end = parts[1] ? parseClockTime(parts[1]) : null;

    if (start) {
      // Convert IST (UTC+05:30) to UTC for portable calendar accuracy
      const startUtc = new Date(Date.UTC(year, month - 1, day, start.hour, start.minute) - 330 * 60 * 1000);
      const endUtc = end
        ? new Date(Date.UTC(year, month - 1, day, end.hour, end.minute) - 330 * 60 * 1000)
        : new Date(startUtc.getTime() + 90 * 60 * 1000);

      dtStartLine = `DTSTART:${formatUtcStamp(startUtc)}`;
      dtEndLine = `DTEND:${formatUtcStamp(endUtc)}`;
    }
  }

  if (!dtEndLine) {
    const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
    dtEndLine = `DTEND;VALUE=DATE:${nextDay.getUTCFullYear()}${pad2(nextDay.getUTCMonth() + 1)}${pad2(nextDay.getUTCDate())}`;
  }

  const plainDescription = stripHtmlToText(event.description);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${escapeIcsText(organizerName)}//Academic Calendar//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.slug}@dhiu-elm`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(plainDescription)}`,
    ...(event.location ? [`LOCATION:${escapeIcsText(event.location)}`] : []),
    ...(event.link ? [`URL:${event.link}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${event.slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
