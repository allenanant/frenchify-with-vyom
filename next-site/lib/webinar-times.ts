function when(ms: number, timeZone: string) {
  const p: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).formatToParts(new Date(ms))) {
    p[part.type] = part.value;
  }
  const period = (p.dayPeriod || '').toUpperCase();
  return {
    /** "Sat 28 Nov" */
    short: `${p.weekday.slice(0, 3)} ${p.day} ${p.month.slice(0, 3)}`,
    /** "28 November" */
    dayMonth: `${p.day} ${p.month}`,
    year: p.year,
    /** "8:00 PM" */
    time: `${p.hour}:${p.minute} ${period}`,
    /** "8 PM" when on the hour, else "8:30 PM" */
    timeShort: p.minute === '00' ? `${p.hour} ${period}` : `${p.hour}:${p.minute} ${period}`,
    zone: p.timeZoneName,
  };
}

/** Local views of the same workshop instant, with Canadian time zones first. */
export function getWorkshopTimes(ms: number, easternTimeZone: string) {
  // B.C.'s PCT is UTC−7 year-round. Use the fixed offset for dates after
  // the transition so even servers with outdated time-zone data get it right.
  // https://news.gov.bc.ca/releases/2026CITZ0009-001073
  const pacific = ms >= Date.UTC(2026, 10, 1, 9)
    ? { ...when(ms, 'Etc/GMT+7'), zone: 'PCT (B.C.)' }
    : when(ms, 'America/Vancouver');
  const eastern = when(ms, easternTimeZone);
  // Intl in en-US displays Kolkata as GMT+5:30 rather than IST.
  const ist = { ...when(ms, 'Asia/Kolkata'), zone: 'IST' };
  return [pacific, eastern, ist] as const;
}
