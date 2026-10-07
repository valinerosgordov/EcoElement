function parseOrderDate(value: string): Date {
  // Older SQLite responses omitted the UTC suffix.
  return new Date(/(?:[zZ]|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`);
}

const dateOptions: Intl.DateTimeFormatOptions = {
  timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric',
};

export function formatOrderDate(value: string): string {
  const date = parseOrderDate(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('ru-RU', dateOptions);
}

export function formatOrderDateTime(value: string): string {
  const date = parseOrderDate(value);
  return Number.isNaN(date.getTime()) ? '—' : `${date.toLocaleString('ru-RU', {
    ...dateOptions, hour: '2-digit', minute: '2-digit',
  })} (МСК)`;
}
