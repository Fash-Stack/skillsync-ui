/**
 * The API stores `price` as a long in the smallest currency unit (kobo for NGN).
 * The editor asks for the amount in major units and converts with a ×100
 * assumption, matching the existing catalogue price display.
 */
export function parsePriceToMinorUnits(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');

  if (!/^\d*(?:\.\d{0,2})?$/.test(cleaned) || cleaned === '' || cleaned === '.') {
    return null;
  }

  const amount = Number(cleaned);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  const minorUnits = Math.round(amount * 100);

  return Number.isSafeInteger(minorUnits) ? minorUnits : null;
}

export function formatPriceInput(priceMinorUnits: number): string {
  if (!Number.isFinite(priceMinorUnits) || priceMinorUnits < 0) {
    return '0';
  }

  return (priceMinorUnits / 100).toFixed(priceMinorUnits % 100 === 0 ? 0 : 2);
}

export function formatCourseDate(value: string | null | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatLessonDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) return 'Duration not set';

  return `${minutes} min`;
}
