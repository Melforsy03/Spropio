const usd = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const num = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 0 });

export function formatUSD(value: number) {
  return usd.format(value);
}

export function formatArea(m2: number) {
  return `${num.format(m2)} m²`;
}

/** Cuota mensual de un crédito con amortización francesa. */
export function monthlyPayment(principal: number, annualRate: number, months: number) {
  if (annualRate === 0) return principal / months;
  const r = annualRate / 12;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/** "Olón, Santa Elena, Santa Elena" → "Olón, Santa Elena" (cantón y provincia homónimos). */
export function formatPlace(...parts: (string | null | undefined)[]) {
  return parts.filter((p, i, all): p is string => !!p && all.indexOf(p) === i).join(", ");
}
