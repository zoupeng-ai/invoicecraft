/**
 * WorkProof -> InvoiceCraft client-side `#workproof=<base64url-json>` hash decoder & validator.
 * Zero runtime dependencies; enforces strict schema allowlist, numeric bounds,
 * fatal UTF-8, prototype-pollution protection, and 16 KiB size ceiling.
 */

export const HANDOFF_SCHEMA = 'invoicecraft-workproof/v1';
export const MAX_HANDOFF_ENCODED_CHARS = 16384;
export const MAX_HANDOFF_ITEMS = 50;
const ALLOWED_CURRENCIES = new Set(['USD', 'CNY', 'EUR', 'HKD']);
const ALLOWED_STATUSES = new Set(['DRAFT', 'UNPAID', 'PAID']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function hasForbiddenProtoKey(value, depth = 0) {
  if (depth > 8 || !value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenProtoKey(item, depth + 1));
  }
  if (hasOwn(value, '__proto__') || hasOwn(value, 'constructor') || hasOwn(value, 'prototype')) {
    return true;
  }
  return Object.values(value).some((v) => hasForbiddenProtoKey(v, depth + 1));
}

function base64UrlToBytes(encoded) {
  if (typeof encoded !== 'string' || encoded.length === 0) {
    throw new Error('HANDOFF_EMPTY');
  }
  if (encoded.length > MAX_HANDOFF_ENCODED_CHARS) {
    throw new RangeError('HANDOFF_TOO_LARGE');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('HANDOFF_INVALID_BASE64URL');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (encoded.length % 4)) % 4);
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(padded, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function cleanString(value, maxLen) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new TypeError('HANDOFF_INVALID_STRING');
  }
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, '')
    .trim()
    .slice(0, maxLen);
}

function validateFiniteNumber(value, label, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`HANDOFF_INVALID_${label.toUpperCase()}`);
  }
  return value;
}

/**
 * Extract the base64url payload from a full location.hash (`#workproof=...`) or raw encoded string.
 * Returns `null` if the hash does not carry a `#workproof=` handoff.
 */
export function extractWorkProofHashToken(hash) {
  if (typeof hash !== 'string') return null;
  const trimmed = hash.trim();
  if (!trimmed) return null;
  const withoutHash = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (!withoutHash.startsWith('workproof=')) return null;
  return withoutHash.slice('workproof='.length);
}

/**
 * Decode and strictly validate a `#workproof=<base64url-json>` hash payload into
 * a sanitized InvoiceCraft invoice object ready for `calculateInvoice()`.
 */
export function parseWorkProofHandoffHash(hash) {
  const token = extractWorkProofHashToken(hash);
  if (token === null) return null;

  const bytes = base64UrlToBytes(token);
  let jsonText;
  try {
    jsonText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('HANDOFF_INVALID_UTF8');
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('HANDOFF_INVALID_JSON');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('HANDOFF_INVALID_OBJECT');
  }
  if (hasForbiddenProtoKey(parsed)) {
    throw new Error('HANDOFF_FORBIDDEN_KEY');
  }
  if (parsed.v !== 1 || parsed.schema !== HANDOFF_SCHEMA) {
    throw new Error('HANDOFF_UNSUPPORTED_SCHEMA');
  }

  const currency = cleanString(parsed.currency, 8).toUpperCase();
  if (!ALLOWED_CURRENCIES.has(currency)) {
    throw new Error('HANDOFF_INVALID_CURRENCY');
  }

  const language = parsed.language === 'zh' ? 'zh' : parsed.language === 'en' ? 'en' : null;
  if (!language) {
    throw new Error('HANDOFF_INVALID_LANGUAGE');
  }

  const rawStatus = hasOwn(parsed, 'status') ? cleanString(parsed.status, 16).toUpperCase() : 'DRAFT';
  if (!ALLOWED_STATUSES.has(rawStatus)) {
    throw new Error('HANDOFF_INVALID_STATUS');
  }

  const today = new Date().toISOString().slice(0, 10);
  const issueDate = hasOwn(parsed, 'issueDate') && parsed.issueDate !== ''
    ? cleanString(parsed.issueDate, 10)
    : today;
  const dueDate = hasOwn(parsed, 'dueDate') && parsed.dueDate !== ''
    ? cleanString(parsed.dueDate, 10)
    : issueDate;
  if (!ISO_DATE_RE.test(issueDate) || !ISO_DATE_RE.test(dueDate)) {
    throw new Error('HANDOFF_INVALID_DATE');
  }

  if (!Array.isArray(parsed.items) || parsed.items.length === 0 || parsed.items.length > MAX_HANDOFF_ITEMS) {
    throw new Error('HANDOFF_INVALID_ITEMS');
  }

  const items = parsed.items.map((rawItem) => {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      throw new Error('HANDOFF_INVALID_ITEM');
    }
    const description = cleanString(rawItem.description, 300);
    if (!description) {
      throw new Error('HANDOFF_EMPTY_ITEM_DESCRIPTION');
    }
    const quantity = validateFiniteNumber(rawItem.quantity, 'quantity', 0, 10000);
    const unitPrice = validateFiniteNumber(rawItem.unitPrice, 'unit_price', 0, 10_000_000);
    return { description, quantity, unitPrice };
  });

  const taxRate = hasOwn(parsed, 'taxRate')
    ? validateFiniteNumber(parsed.taxRate, 'tax_rate', 0, 100)
    : 0;
  const discountValue = hasOwn(parsed, 'discountValue')
    ? validateFiniteNumber(parsed.discountValue, 'discount_value', 0, 10_000_000)
    : 0;

  const sellerName =
    parsed.seller && typeof parsed.seller === 'object'
      ? cleanString(parsed.seller.name, 120)
      : '';
  const clientName =
    parsed.client && typeof parsed.client === 'object'
      ? cleanString(parsed.client.name, 120)
      : '';
  const invoiceNumber = cleanString(parsed.invoiceNumber, 64) || 'WP-2026-001';
  const notes = cleanString(parsed.notes, 1000);
  const proofDigest = cleanString(parsed.proofDigest, 80);

  return {
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    language,
    status: rawStatus,
    seller: {
      name: sellerName || 'Independent Engineer',
      email: '',
      address: '',
      taxId: '',
    },
    client: {
      name: clientName || 'Client Organization',
      email: '',
      address: '',
      taxId: '',
    },
    items,
    discountType: 'PERCENT',
    discountValue,
    taxRate,
    paymentDetails: '',
    notes,
    proofDigest,
  };
}
