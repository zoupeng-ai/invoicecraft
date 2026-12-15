import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HANDOFF_SCHEMA,
  MAX_HANDOFF_ENCODED_CHARS,
  calculateInvoice,
  parseWorkProofHandoffHash,
  renderInvoiceHtml,
} from '../src/index.mjs';

function encodeBase64UrlJson(obj) {
  const json = typeof obj === 'string' ? obj : JSON.stringify(obj);
  return Buffer.from(json, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/u, '');
}

test('parseWorkProofHandoffHash decodes valid USD WorkProof payload with exact calculateInvoice parity', () => {
  const raw = {
    v: 1,
    schema: HANDOFF_SCHEMA,
    invoiceNumber: 'WP-2026-042',
    status: 'DRAFT',
    language: 'en',
    currency: 'USD',
    issueDate: '2026-12-16',
    dueDate: '2026-12-30',
    seller: { name: 'Peng Zou Studio' },
    client: { name: 'Acme Cloud Inc.' },
    items: [
      { description: 'Feature: Auth & Billing — 5 commits (+420/-35)', quantity: 3.5, unitPrice: 120 },
      { description: 'Security Hardening — 2 commits (+90/-12)', quantity: 1.5, unitPrice: 120 },
    ],
    taxRate: 0,
    discountValue: 0,
    notes: 'Verified 7 commits. SHA-256 Proof Digest: sha256-abcdef0123456789',
    proofDigest: 'sha256-abcdef0123456789',
  };
  const hash = `#workproof=${encodeBase64UrlJson(raw)}`;
  const decoded = parseWorkProofHandoffHash(hash);
  assert.ok(decoded);
  assert.equal(decoded.invoiceNumber, 'WP-2026-042');
  assert.equal(decoded.currency, 'USD');
  assert.equal(decoded.items.length, 2);

  const calculated = calculateInvoice(decoded);
  assert.equal(calculated.totals.subtotalCents, 60000);
  assert.equal(calculated.totals.totalCents, 60000);
  assert.equal(calculated.client.name, 'Acme Cloud Inc.');
  assert.equal(calculated.seller.name, 'Peng Zou Studio');
});

test('parseWorkProofHandoffHash preserves Chinese UTF-8 CNY payload and calculates exact cents', () => {
  const raw = {
    v: 1,
    schema: HANDOFF_SCHEMA,
    invoiceNumber: 'WP-2026-088',
    status: 'DRAFT',
    language: 'zh',
    currency: 'CNY',
    issueDate: '2026-12-16',
    dueDate: '2026-12-30',
    seller: { name: '独立全栈工作室' },
    client: { name: '星河科技有限公司' },
    items: [
      { description: '安全审计与补丁修复 — 4 次提交', quantity: 4.25, unitPrice: 800 },
    ],
    taxRate: 6,
    discountValue: 0,
    notes: '离线工作证明核验通过',
    proofDigest: 'sha256-1234567890abcdef',
  };
  const decoded = parseWorkProofHandoffHash(`#workproof=${encodeBase64UrlJson(raw)}`);
  const calc = calculateInvoice(decoded);
  assert.equal(calc.currency, 'CNY');
  assert.equal(calc.language, 'zh');
  assert.equal(calc.totals.subtotalCents, 340000);
  assert.equal(calc.totals.taxCents, 20400);
  assert.equal(calc.totals.totalCents, 360400);
});

test('parseWorkProofHandoffHash returns null for unrelated or empty hashes', () => {
  assert.equal(parseWorkProofHandoffHash(''), null);
  assert.equal(parseWorkProofHandoffHash('#section-2'), null);
  assert.equal(parseWorkProofHandoffHash(null), null);
});

test('parseWorkProofHandoffHash rejects malformed, oversized, invalid-currency, and __proto__ payloads', () => {
  assert.throws(
    () => parseWorkProofHandoffHash(`#workproof=${'A'.repeat(MAX_HANDOFF_ENCODED_CHARS + 1)}`),
    RangeError
  );
  assert.throws(
    () => parseWorkProofHandoffHash('#workproof=not*valid*base64!'),
    /HANDOFF_INVALID_BASE64URL/
  );
  assert.throws(
    () => parseWorkProofHandoffHash(`#workproof=${encodeBase64UrlJson('{not json')}`),
    /HANDOFF_INVALID_JSON/
  );
  assert.throws(
    () =>
      parseWorkProofHandoffHash(
        `#workproof=${encodeBase64UrlJson('{"v":1,"schema":"invoicecraft-workproof/v1","__proto__":{"polluted":true}}')}`
      ),
    /HANDOFF_FORBIDDEN_KEY/
  );
  assert.throws(
    () =>
      parseWorkProofHandoffHash(
        `#workproof=${encodeBase64UrlJson({
          v: 1,
          schema: HANDOFF_SCHEMA,
          currency: 'BTC',
          language: 'en',
          items: [{ description: 'Test', quantity: 1, unitPrice: 100 }],
        })}`
      ),
    /HANDOFF_INVALID_CURRENCY/
  );
  assert.throws(
    () =>
      parseWorkProofHandoffHash(
        `#workproof=${encodeBase64UrlJson({
          v: 1,
          schema: HANDOFF_SCHEMA,
          currency: 'USD',
          language: 'en',
          items: [{ description: 'Bad Qty', quantity: -5, unitPrice: 100 }],
        })}`
      ),
    RangeError
  );
});

test('XSS strings in WorkProof handoff are sanitized and safely HTML-escaped when rendered', () => {
  const raw = {
    v: 1,
    schema: HANDOFF_SCHEMA,
    invoiceNumber: 'WP-2026-XSS',
    status: 'DRAFT',
    language: 'en',
    currency: 'USD',
    issueDate: '2026-12-16',
    dueDate: '2026-12-30',
    seller: { name: 'Dev <script>alert(1)</script>' },
    client: { name: 'Client <img src=x onerror=alert(2)>' },
    items: [
      { description: 'Deliverable <svg onload=alert(3)>\u0000', quantity: 1, unitPrice: 250 },
    ],
    notes: 'Notes <b>bold</b>',
  };
  const decoded = parseWorkProofHandoffHash(`#workproof=${encodeBase64UrlJson(raw)}`);
  assert.equal(decoded.items[0].description.includes('\u0000'), false);
  const calc = calculateInvoice(decoded);
  const html = renderInvoiceHtml(calc);
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.equal(html.includes('<svg onload='), false);
  assert.ok(html.includes('&lt;script&gt;'));
});
