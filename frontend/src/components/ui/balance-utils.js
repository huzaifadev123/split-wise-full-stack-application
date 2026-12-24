export function getBalanceWidth(value, maximum) {
  const amount = Number.isFinite(Number(value))
    ? Math.max(0, Number(value))
    : 0;
  const limit = Number.isFinite(Number(maximum))
    ? Math.max(0, Number(maximum))
    : 0;
  if (limit === 0 || amount === 0) return 0;
  return Math.min(100, Math.round((amount / limit) * 10000) / 100);
}

export function getBalanceBarProps(label, value, maximum) {
  return {
    role: "progressbar",
    ariaLabel: `${label} contribution`,
    ariaValueMin: 0,
    ariaValueMax: 100,
    ariaValueNow: getBalanceWidth(value, maximum),
  };
}
