// Minimal iCalendar (.ics) parser. Handles the common subset exported by
// Google Calendar and Outlook: VEVENT blocks with SUMMARY / DTSTART / DTEND.
// Line folding (RFC 5545) is unfolded first. Recurring events (RRULE) are not
// expanded — single occurrences import fine, which covers the typical
// "export my day" use case.

export interface IcsEvent {
  title: string;
  start: Date;
  end: Date | null;
  allDay: boolean;
}

function unescapeText(value: string): string {
  return value
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

// Parse a DTSTART/DTEND value into a Date.
// - "YYYYMMDD"               → all-day (local midnight)
// - "YYYYMMDDTHHMMSSZ"       → UTC instant
// - "YYYYMMDDTHHMMSS"        → local (floating / TZID treated as local)
function parseDate(value: string): { date: Date | null; allDay: boolean } {
  const v = value.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return { date: new Date(Number(y), Number(m) - 1, Number(d)), allDay: true };
  }
  const dt = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(v);
  if (dt) {
    const [, y, mo, d, h, mi, s, z] = dt;
    if (z) {
      return {
        date: new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s))),
        allDay: false,
      };
    }
    return {
      date: new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)),
      allDay: false,
    };
  }
  return { date: null, allDay: false };
}

export function parseIcs(text: string): IcsEvent[] {
  // Unfold folded lines: a CRLF (or LF) followed by a space or tab is a continuation.
  const unfolded = text.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
  const lines = unfolded.split(/\r\n|\n|\r/);

  const events: IcsEvent[] = [];
  let cur: { title?: string; start?: Date; end?: Date | null; allDay?: boolean } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "BEGIN:VEVENT") {
      cur = {};
      continue;
    }
    if (trimmed === "END:VEVENT") {
      if (cur && cur.title && cur.start) {
        events.push({
          title: cur.title,
          start: cur.start,
          end: cur.end ?? null,
          allDay: !!cur.allDay,
        });
      }
      cur = null;
      continue;
    }
    if (!cur) continue;

    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const left = line.slice(0, idx);
    const value = line.slice(idx + 1);
    const name = left.split(";")[0].toUpperCase();

    if (name === "SUMMARY") {
      cur.title = unescapeText(value).trim();
    } else if (name === "DTSTART") {
      const { date, allDay } = parseDate(value);
      if (date) {
        cur.start = date;
        cur.allDay = allDay;
      }
    } else if (name === "DTEND") {
      const { date } = parseDate(value);
      if (date) cur.end = date;
    }
  }

  return events;
}

function sameLocalDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

// Timed events that occur today, in chronological order.
export function todaysTimedEvents(events: IcsEvent[], now = new Date()): IcsEvent[] {
  return events
    .filter((e) => !e.allDay && sameLocalDay(e.start, now))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}
