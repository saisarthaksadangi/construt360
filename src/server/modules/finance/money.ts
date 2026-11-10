// Decimal money and rates. Values are canonical strings so currency math
// never depends on binary floating point. Scale is fixed: money has 2
// fraction digits, rates and quantities have 4.

export type Money = string;
export type Rate = string;
export type Quantity = string;

const MONEY_SCALE = 2;
const RATE_SCALE = 4;

export class DecimalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DecimalError";
  }
}

export function parseDecimal(input: string | number, scale: number): bigint {
  const raw = typeof input === "number" ? input.toFixed(scale + 4) : String(input).trim();
  if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    throw new DecimalError(`Invalid decimal value '${input}'`);
  }
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole, fraction = ""] = unsigned.split(".");
  const padded = (fraction + "0".repeat(scale + 1)).slice(0, scale + 1);
  const kept = padded.slice(0, scale);
  const roundDigit = padded.length > scale ? Number(padded[scale]) : 0;
  let minor = BigInt(whole) * 10n ** BigInt(scale) + BigInt(kept || "0");
  if (roundDigit >= 5) minor += 1n;
  return negative ? -minor : minor;
}

export function formatMinor(minor: bigint, scale: number): string {
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const text = abs.toString().padStart(scale + 1, "0");
  const whole = text.slice(0, text.length - scale);
  const fraction = text.slice(text.length - scale);
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new DecimalError("Division by zero");
  if (denominator < 0n) return divRound(-numerator, -denominator);
  const negative = numerator < 0n;
  const absolute = negative ? -numerator : numerator;
  const quotient = absolute / denominator;
  const remainder = absolute % denominator;
  const rounded = remainder * 2n >= denominator ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

export function money(input: string | number): Money {
  return formatMinor(parseDecimal(input, MONEY_SCALE), MONEY_SCALE);
}

export function rate(input: string | number): Rate {
  return formatMinor(parseDecimal(input, RATE_SCALE), RATE_SCALE);
}

export function quantity(input: string | number): Quantity {
  return formatMinor(parseDecimal(input, RATE_SCALE), RATE_SCALE);
}

export function addMoney(left: Money, right: Money): Money {
  return formatMinor(parseDecimal(left, MONEY_SCALE) + parseDecimal(right, MONEY_SCALE), MONEY_SCALE);
}

export function subtractMoney(left: Money, right: Money): Money {
  return formatMinor(parseDecimal(left, MONEY_SCALE) - parseDecimal(right, MONEY_SCALE), MONEY_SCALE);
}

export function sumMoney(values: Money[]): Money {
  return values.reduce((total, value) => addMoney(total, value), money(0));
}

export function compareMoney(left: Money, right: Money): number {
  const delta = parseDecimal(left, MONEY_SCALE) - parseDecimal(right, MONEY_SCALE);
  if (delta > 0n) return 1;
  if (delta < 0n) return -1;
  return 0;
}

export function minMoney(left: Money, right: Money): Money {
  return compareMoney(left, right) <= 0 ? money(left) : money(right);
}

export function isNegativeMoney(value: Money): boolean {
  return parseDecimal(value, MONEY_SCALE) < 0n;
}

export function isPositiveMoney(value: Money): boolean {
  return parseDecimal(value, MONEY_SCALE) > 0n;
}

export function isZeroMoney(value: Money): boolean {
  return parseDecimal(value, MONEY_SCALE) === 0n;
}

/** amount * (ratePercent / 100), rounded half away from zero to cents. */
export function percentOf(amount: Money, ratePercent: Rate): Money {
  const minor = parseDecimal(amount, MONEY_SCALE);
  const rateMinor = parseDecimal(ratePercent, RATE_SCALE);
  // minor(2) * rate(4) / 100 / 10^4 = minor * rate / 10^6
  return formatMinor(divRound(minor * rateMinor, 1_000_000n), MONEY_SCALE);
}

/** amount * numerator / denominator. Numerator and denominator are 2-decimal quantities. */
export function prorate(amount: Money, numerator: string, denominator: string): Money {
  const base = parseDecimal(amount, MONEY_SCALE);
  const num = parseDecimal(numerator, MONEY_SCALE);
  const den = parseDecimal(denominator, MONEY_SCALE);
  return formatMinor(divRound(base * num, den), MONEY_SCALE);
}

/** quantity(4dp) * unit price(2dp) = money. */
export function multiplyQuantityPrice(qty: Quantity, unitPrice: Money): Money {
  const q = parseDecimal(qty, RATE_SCALE);
  const p = parseDecimal(unitPrice, MONEY_SCALE);
  return formatMinor(divRound(q * p, 10n ** BigInt(RATE_SCALE)), MONEY_SCALE);
}

/** minutes * hourlyRate * multiplier / 60. Multiplier is a 4-decimal factor such as 1.5000. */
export function hourlyAmount(minutes: number, hourlyRate: Money, multiplier: Rate): Money {
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new DecimalError("Minutes must be a non-negative integer");
  }
  const rateMinor = parseDecimal(hourlyRate, MONEY_SCALE);
  const factor = parseDecimal(multiplier, RATE_SCALE);
  const numerator = BigInt(minutes) * rateMinor * factor;
  const denominator = 60n * 10n ** BigInt(RATE_SCALE);
  return formatMinor(divRound(numerator, denominator), MONEY_SCALE);
}

export function inclusiveDayCount(periodStart: string, periodEnd: string): string {
  const start = parseIsoDate(periodStart);
  const end = parseIsoDate(periodEnd);
  if (end < start) throw new DecimalError("Period end is before period start");
  const days = Math.round((end - start) / 86_400_000) + 1;
  return money(days);
}

export function parseIsoDate(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new DecimalError(`Expected an ISO date (YYYY-MM-DD), received '${value}'`);
  }
  const [year, month, day] = value.split("-").map(Number);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new DecimalError(`Invalid calendar date '${value}'`);
  }
  return utc;
}

export const ZERO = "0.00";
export const ZERO_RATE = "0.0000";
export const ZERO_QTY = "0.0000";
