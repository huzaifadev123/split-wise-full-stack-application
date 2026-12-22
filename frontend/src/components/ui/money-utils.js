export function roundMoney(value) {
  if (!Number.isFinite(Number(value))) return 0;
  return Math.round((Number(value) + Number.EPSILON) * 100);
}

export function formatMoney(value, currency = "USD", locale) {
  const cents = roundMoney(value);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
