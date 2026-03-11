import { badRequest } from './httpErrors.js';

export function parseDateOnly(input: string) {
  // Expect YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) throw badRequest('Invalid date format (expected YYYY-MM-DD)');
  const d = new Date(`${input}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) throw badRequest('Invalid date');
  return d;
}

export function monthStart(yyyyMm: string) {
  if (!/^\d{4}-\d{2}$/.test(yyyyMm)) throw badRequest('Invalid month format (expected YYYY-MM)');
  return parseDateOnly(`${yyyyMm}-01`);
}

