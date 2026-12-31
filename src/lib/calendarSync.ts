import {fromDay, stats, toDay} from './cycle';

export interface CycleCalendarEvent {
  id: string;
  kind: 'period' | 'fertile' | 'ovulation';
  title: string;
  startDate: string; // inclusive YYYY-MM-DD
  endDate: string; // exclusive YYYY-MM-DD (iCalendar DATE convention)
  description: string;
}

const compactDate = (iso: string): string => iso.replace(/-/g, '');

const escapeIcs = (text: string): string =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

export function buildCycleCalendarEvents(
  periods: Array<{start: string; end?: string | null}> | undefined,
  settings: any,
  today: string,
  cycles = 3,
): CycleCalendarEvent[] {
  const list = Array.isArray(periods) ? periods : [];
  if (!list.length) return [];

  const s = stats(list, settings);
  const lastPeriod = s.list[s.list.length - 1];
  if (!lastPeriod) return [];

  const baseStartNum = toDay(lastPeriod.start);
  const nextAnchor = baseStartNum + s.cycle;
  const events: CycleCalendarEvent[] = [];
  const totalCycles = Math.max(1, Math.min(6, Math.round(cycles)));

  for (let i = 0; i < totalCycles; i++) {
    const cycleStart = nextAnchor + i * s.cycle;
    const pStartIso = fromDay(cycleStart);
    const pEndIso = fromDay(cycleStart + s.period);
    events.push({
      id: `tide-period-${pStartIso}`,
      kind: 'period',
      title: 'Perkiraan haid (Tide)',
      startDate: pStartIso,
      endDate: pEndIso,
      description: `Perkiraan periode haid (${s.period} hari) dari catatan Tide.`,
    });

    const ovDay = cycleStart + s.cycle - 14;
    const fStartIso = fromDay(ovDay - 5);
    const fEndIso = fromDay(ovDay + 2);
    events.push({
      id: `tide-fertile-${fStartIso}`,
      kind: 'fertile',
      title: 'Masa subur (Tide)',
      startDate: fStartIso,
      endDate: fEndIso,
      description: 'Perkiraan jendela subur berdasarkan siklus terakhirmu di Tide.',
    });

    const ovIso = fromDay(ovDay);
    events.push({
      id: `tide-ovulation-${ovIso}`,
      kind: 'ovulation',
      title: 'Perkiraan ovulasi (Tide)',
      startDate: ovIso,
      endDate: fromDay(ovDay + 1),
      description: 'Perkiraan hari puncak ovulasi di Tide.',
    });
  }

  return events.filter((ev) => toDay(ev.endDate) > toDay(today));
}

export function buildCycleIcs(
  periods: Array<{start: string; end?: string | null}> | undefined,
  settings: any,
  today: string,
  cycles = 3,
): string {
  const events = buildCycleCalendarEvents(periods, settings, today, cycles);
  const stamp = `${compactDate(today)}T080000Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tide//Cycle Calendar//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Jadwal Siklus Tide',
  ];

  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@tideapp.id`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(ev.startDate)}`,
      `DTEND;VALUE=DATE:${compactDate(ev.endDate)}`,
      `SUMMARY:${escapeIcs(ev.title)}`,
      `DESCRIPTION:${escapeIcs(ev.description)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl(ev: CycleCalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${compactDate(ev.startDate)}/${compactDate(ev.endDate)}`,
    details: ev.description,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
