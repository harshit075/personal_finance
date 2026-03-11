export function lastMonths(count: number, now = new Date()) {
  const months: { label: string; start: Date; end: Date }[] = [];
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  for (let i = count - 1; i >= 0; i--) {
    const start = new Date(d);
    start.setUTCMonth(start.getUTCMonth() - i);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    months.push({ label: start.toISOString().slice(0, 7), start, end });
  }
  return months;
}

