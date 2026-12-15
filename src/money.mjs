/**
 * Exact integer-cents money math & multi-currency formatting (USD, CNY, EUR, HKD).
 * Zero floating-point drift across line items, taxes, discounts, and FX summaries.
 */

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', labelEn: 'US Dollar (USD)', labelZh: '美元 (USD)' },
  CNY: { code: 'CNY', symbol: '¥', labelEn: 'Chinese Yuan (CNY)', labelZh: '人民币 (CNY)' },
  EUR: { code: 'EUR', symbol: '€', labelEn: 'Euro (EUR)', labelZh: '欧元 (EUR)' },
  HKD: { code: 'HKD', symbol: 'HK$', labelEn: 'Hong Kong Dollar (HKD)', labelZh: '港币 (HKD)' },
};

/**
 * Default indicative FX rates relative to 1 USD (users can override freely).
 */
export const DEFAULT_FX_TO_USD = {
  USD: 1.0,
  CNY: 0.138,
  EUR: 1.08,
  HKD: 0.1285,
};

export function assertCurrency(code) {
  const upper = String(code ?? 'USD').trim().toUpperCase();
  if (!CURRENCIES[upper]) {
    throw new Error(
      `Unsupported currency "${code}". Supported: ${Object.keys(CURRENCIES).join(', ')}`,
    );
  }
  return upper;
}

/**
 * Converts a major-unit numeric or string value (e.g. 19.99 or "1,250.50") to exact integer cents.
 */
export function toCents(majorAmount) {
  if (typeof majorAmount === 'string') {
    const cleaned = majorAmount.replace(/[,\s]/g, '');
    if (cleaned === '' || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
      throw new Error(`Invalid monetary amount: "${majorAmount}"`);
    }
    const negative = cleaned.startsWith('-');
    const unsigned = negative ? cleaned.slice(1) : cleaned;
    const [wholePart, fracPart = ''] = unsigned.split('.');
    const paddedFrac = `${fracPart}000`.slice(0, 3);
    const baseCents = Number(wholePart) * 100 + Number(paddedFrac.slice(0, 2));
    const roundUp = Number(paddedFrac[2]) >= 5 ? 1 : 0;
    const total = baseCents + roundUp;
    return negative ? -total : total;
  }

  if (typeof majorAmount !== 'number' || !Number.isFinite(majorAmount)) {
    throw new Error(`Invalid monetary number: ${String(majorAmount)}`);
  }
  return Math.round((majorAmount + Number.EPSILON * Math.sign(majorAmount)) * 100);
}

/**
 * Multiplies integer unit cents by a numeric quantity (e.g., 12.5 hours) with exact cent rounding.
 */
export function multiplyCents(unitCents, quantity) {
  if (!Number.isInteger(unitCents)) {
    throw new Error(`unitCents must be an integer, received ${unitCents}`);
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity < 0) {
    throw new Error(`Invalid quantity: ${quantity}`);
  }
  // Scale quantity to 1/10000 precision to avoid binary float artifacts
  const scaledQty = Math.round(quantity * 10000);
  return Math.round((unitCents * scaledQty) / 10000);
}

/**
 * Applies a percentage rate (e.g., 6.25% tax or 10% discount) to integer cents cleanly.
 */
export function applyPercentCents(amountCents, ratePercent) {
  if (!Number.isInteger(amountCents)) {
    throw new Error(`amountCents must be an integer, received ${amountCents}`);
  }
  if (
    typeof ratePercent !== 'number' ||
    !Number.isFinite(ratePercent) ||
    ratePercent < 0 ||
    ratePercent > 100
  ) {
    throw new Error(`Percentage rate must be between 0 and 100, received ${ratePercent}`);
  }
  const bpsHundredths = Math.round(ratePercent * 10000); // 6.25% -> 62500
  return Math.round((amountCents * bpsHundredths) / 1000000);
}

/**
 * Converts integer cents between supported currencies using USD pivot rates.
 */
export function convertCents(
  amountCents,
  fromCurrency,
  toCurrency,
  fxToUsd = DEFAULT_FX_TO_USD,
) {
  const from = assertCurrency(fromCurrency);
  const to = assertCurrency(toCurrency);
  if (from === to) return amountCents;
  const fromRate = fxToUsd[from];
  const toRate = fxToUsd[to];
  if (!fromRate || !toRate || fromRate <= 0 || toRate <= 0) {
    throw new Error(`Missing valid FX rates for ${from} -> ${to}`);
  }
  return Math.round((amountCents * fromRate) / toRate);
}

/**
 * Formats integer cents with thousand separators and currency symbol without relying on ICU locales.
 */
export function formatMoney(cents, currency = 'USD') {
  const code = assertCurrency(currency);
  const meta = CURRENCIES[code];
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const wholeWithCommas = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${meta.symbol}${wholeWithCommas}.${frac}`;
}
