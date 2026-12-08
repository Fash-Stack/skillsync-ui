/**
 * The API stores `price` as a long in the smallest currency unit (kobo for NGN),
 * with a separate ISO 4217 `currency` code. Format it without inventing values.
 */
export function formatCoursePrice(priceMinorUnits: number, currency: string): string {
  const amount = priceMinorUnits / 100;
  const code = currency?.trim().toUpperCase() || 'NGN';
  const hasFraction = Math.abs(amount % 1) > 1e-9;

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    const fallback = amount.toLocaleString('en-NG', {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    });
    return `${code} ${fallback}`;
  }
}
