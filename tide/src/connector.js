// Menerapkan catatan yang dibuat lewat Konektor AI (sama dengan applyConnectorChanges di web).
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function applyConnectorChanges(data, changes) {
  const periods = (data.periods || []).map((p) => ({ ...p }));
  const logs = { ...(data.logs || {}) };
  for (const ch of changes) {
    if (!ch || !DATE_RE.test(ch.date)) continue;
    if (ch.kind === 'log') {
      const { pain, symptoms, ...rest } = ch.payload || {};
      const prev = logs[ch.date] || {};
      logs[ch.date] = {
        ...prev,
        ...rest,
        ...(pain !== undefined ? { painLevel: pain } : {}),
        ...(symptoms ? { symptoms: [...new Set([...(prev.symptoms || []), ...symptoms])] } : {}),
      };
    } else if (ch.kind === 'start_period') {
      if (!periods.some((p) => p.start === ch.date)) periods.push({ start: ch.date, end: null });
      periods.sort((a, b) => a.start.localeCompare(b.start));
    } else if (ch.kind === 'end_period') {
      const open = [...periods].reverse().find((p) => !p.end && p.start <= ch.date);
      if (open) open.end = ch.date;
    }
  }
  return { ...data, periods, logs };
}
