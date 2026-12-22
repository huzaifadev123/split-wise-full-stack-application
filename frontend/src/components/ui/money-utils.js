export function roundMoney(value) {
  if (!Number.isFinite(Number(value))) return 0;
  const amount = Number(value);
  const sign = Math.sign(amount);
  return sign * Math.round((Math.abs(amount) + Number.EPSILON) * 100);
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
