const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDate(value) {
  return value ? new Date(`${value}T00:00:00`) : null;
}

export function dateDiffDays(start, end) {
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  if (!startDate || !endDate) return 0;
  return Math.round((endDate - startDate) / DAY_MS);
}

export function addDays(value, days) {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatShortDate(value) {
  const date = parseDate(value);
  if (!date) return "Pending";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatCompactDate(value) {
  const date = parseDate(value);
  if (!date) return "Pending";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function toDateNumber(value) {
  const date = parseDate(value);
  return date ? date.getTime() : null;
}
