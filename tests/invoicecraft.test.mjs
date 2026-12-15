import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';

import {
  applyPercentCents,
  calculateInvoice,
  convertCents,
  escapeCsvCell,
  escapeHtml,
  exportLedgerCsv,
  exportLedgerJson,
  formatMoney,
  generateInvoiceNumber,
  multiplyCents,
  renderInvoiceHtml,
  SAMPLE_CROSS_BORDER_INVOICES,
  summarizeAnnualLedger,
  toCents,
} from '../src/index.mjs';

const ROOT = resolve(process.cwd());

describe('Exact Integer-Cents Money Math & Multi-Currency Formatting', () => {
  it('avoids IEEE-754 floating-point drift on 0.1 + 0.2 and 19.99 * 100', () => {
    assert.equal(toCents(0.1) + toCents(0.2), 30);
    assert.equal(toCents(19.99), 1999);
    assert.equal(toCents('1,234.56'), 123456);
    assert.equal(toCents('12.345'), 1235);
    assert.equal(toCents('-42.50'), -4250);
  });

  it('rejects invalid monetary amounts and unsupported currencies', () => {
    assert.throws(() => toCents('abc'), /Invalid monetary/);
    assert.throws(() => toCents(Number.NaN), /Invalid monetary/);
    assert.throws(() => formatMoney(100, 'BTC'), /Unsupported currency/);
  });

  it('multiplies fractional hours cleanly in integer cents', () => {
    // 22.5 hrs * $140.00 = $3,150.00 (315000 cents)
    assert.equal(multiplyCents(14000, 22.5), 315000);
    // 1.3333 hrs * $100.00 = $133.33
    assert.equal(multiplyCents(10000, 1.3333), 13333);
  });

  it('applies fractional percentage rates cleanly (e.g. 6.25% tax)', () => {
    assert.equal(applyPercentCents(10000, 6.25), 625);
    assert.equal(applyPercentCents(3333, 7.5), 250);
    assert.throws(() => applyPercentCents(1000, 105), /between 0 and 100/);
  });

  it('formats USD, CNY, EUR, and HKD with thousand separators and negative signs', () => {
    assert.equal(formatMoney(1234567, 'USD'), '$12,345.67');
    assert.equal(formatMoney(4429000, 'CNY'), '¥44,290.00');
    assert.equal(formatMoney(480000, 'EUR'), '€4,800.00');
    assert.equal(formatMoney(1760000, 'HKD'), 'HK$17,600.00');
    assert.equal(formatMoney(-505, 'USD'), '-$5.05');
  });

  it('converts across currencies deterministically via USD pivot rates', () => {
    const eurToUsd = convertCents(10000, 'EUR', 'USD', { USD: 1, EUR: 1.1, CNY: 0.14, HKD: 0.13 });
    assert.equal(eurToUsd, 11000);
    assert.equal(convertCents(5000, 'CNY', 'CNY'), 5000);
  });
});

describe('Invoice Calculation, Tax/Discount Boundaries & Auto Numbering', () => {
  it('generates standardized padded invoice numbers', () => {
    assert.equal(generateInvoiceNumber({ prefix: 'inv', year: 2026, sequence: 7 }), 'INV-2026-007');
    assert.equal(generateInvoiceNumber({ prefix: 'DEV', year: 2026, sequence: 120 }), 'DEV-2026-120');
  });

  it('computes exact subtotal, percent discount, tax after discount, and grand total', () => {
    const inv = calculateInvoice(SAMPLE_CROSS_BORDER_INVOICES[0]);
    // 64*150 + 22.5*140 + 1*1200 = 9600 + 3150 + 1200 = $13,950.00 (1395000 cents)
    // 5% discount = $697.50 (69750 cents) -> total = $13,252.50 (1325250 cents)
    assert.equal(inv.totals.subtotalCents, 1395000);
    assert.equal(inv.totals.discountCents, 69750);
    assert.equal(inv.totals.taxCents, 0);
    assert.equal(inv.totals.totalCents, 1325250);
  });

  it('computes Chinese CNY invoice with 3% VAT accurately', () => {
    const inv = calculateInvoice(SAMPLE_CROSS_BORDER_INVOICES[2]);
    // 36000 + 2*3500 = 43000 CNY -> 3% tax = 1290 CNY -> 44290 CNY
    assert.equal(inv.totals.subtotalCents, 4300000);
    assert.equal(inv.totals.taxCents, 129000);
    assert.equal(inv.totals.totalCents, 4429000);
  });

  it('clamps fixed discount exceeding subtotal so grand total never goes negative', () => {
    const inv = calculateInvoice({
      currency: 'USD',
      items: [{ description: 'Mini Fix', quantity: 1, unitPrice: 100 }],
      discountType: 'FIXED',
      discountValue: 500,
      taxRate: 10,
    });
    assert.equal(inv.totals.discountCents, 10000);
    assert.equal(inv.totals.taxableCents, 0);
    assert.equal(inv.totals.taxCents, 0);
    assert.equal(inv.totals.totalCents, 0);
  });

  it('rejects empty line items or negative prices', () => {
    assert.throws(() => calculateInvoice({ currency: 'USD', items: [] }), /at least one/);
    assert.throws(
      () =>
        calculateInvoice({
          currency: 'USD',
          items: [{ description: 'Bad', quantity: 1, unitPrice: -10 }],
        }),
      /cannot be negative/,
    );
  });
});

describe('XSS-Safe Printable HTML Renderer & Zero External CDN Guarantee', () => {
  it('strictly escapes HTML/script payloads across seller, client, items, and notes', () => {
    const html = renderInvoiceHtml({
      invoiceNumber: 'INV-<script>alert(1)</script>',
      currency: 'USD',
      language: 'en',
      seller: { name: '<b>Dev</b>' },
      client: { name: '<img src=x onerror=alert(2)>' },
      items: [{ description: 'Work <svg onload=evil()>', quantity: 1, unitPrice: 100 }],
      notes: 'Pay via "Wise" & <script>steal()</script>',
    });
    assert.equal(html.includes('<script>alert(1)</script>'), false);
    assert.equal(html.includes('<img src=x'), false);
    assert.equal(html.includes('<svg onload='), false);
    assert.equal(html.includes('&lt;script&gt;steal()&lt;/script&gt;'), true);
    assert.equal(escapeHtml('a&b<c>"\''), 'a&amp;b&lt;c&gt;&quot;&#39;');
  });

  it('renders bilingual Chinese template cleanly with @media print A4 rules and ZERO external CDNs', () => {
    const html = renderInvoiceHtml(SAMPLE_CROSS_BORDER_INVOICES[2]);
    assert.equal(html.includes('发票 / INVOICE'), true);
    assert.equal(html.includes('@media print'), true);
    assert.equal(html.includes('size: A4'), true);
    assert.equal(/https?:\/\/|<link\s+rel="stylesheet"|<script\s+src=/i.test(html), false);
  });

  it('guarantees docs/index.html GitHub Pages web app has ZERO external CDN/font/script links', () => {
    const pagesHtml = readFileSync(resolve(ROOT, 'docs/index.html'), 'utf8');
    assert.equal(/<script[^>]+src=["']https?:/i.test(pagesHtml), false);
    assert.equal(/<link[^>]+href=["']https?:/i.test(pagesHtml), false);
    assert.equal(/@import\s+url\(["']?https?:/i.test(pagesHtml), false);
    assert.equal(pagesHtml.includes('@media print'), true);
    assert.equal(pagesHtml.includes('YearCraft'), true);
    assert.equal(pagesHtml.includes('AgentGuard'), true);
    assert.equal(pagesHtml.includes('TokenLens'), true);
    assert.equal(pagesHtml.includes('MCPCheck'), true);
  });
});

describe('Annual Multi-Currency Ledger Aggregation & CSV/JSON Export', () => {
  it('aggregates all 4 sample cross-border currencies accurately by currency, client, and month', () => {
    const summary = summarizeAnnualLedger(SAMPLE_CROSS_BORDER_INVOICES, {
      year: 2026,
      baseCurrency: 'USD',
    });
    assert.equal(summary.invoiceCount, 4);
    assert.equal(summary.paidCount, 3);
    assert.equal(summary.unpaidCount, 1);
    assert.deepEqual(Object.keys(summary.byCurrency).sort(), ['CNY', 'EUR', 'HKD', 'USD']);
    assert.equal(summary.byClient.length, 4);
    assert.equal(summary.byClient[0].clientName, 'Northstar Cloud Labs Inc.');
    assert.equal(summary.byMonth.length, 4);
    assert.ok(summary.baseTotalCents > 2500000);
  });

  it('filters invoices strictly by requested fiscal year', () => {
    const s2025 = summarizeAnnualLedger(SAMPLE_CROSS_BORDER_INVOICES, { year: 2025 });
    assert.equal(s2025.invoiceCount, 0);
    assert.equal(s2025.baseTotalCents, 0);
  });

  it('neutralizes CSV spreadsheet formula injection (=, +, -, @) and quotes commas cleanly', () => {
    assert.equal(escapeCsvCell('=HYPERLINK("http://evil")'), `"'=HYPERLINK(""http://evil"")"`);
    assert.equal(escapeCsvCell('+SUM(A1:A2)'), `'+SUM(A1:A2)`);
    assert.equal(escapeCsvCell('Acme, Inc.'), '"Acme, Inc."');
    const csv = exportLedgerCsv(SAMPLE_CROSS_BORDER_INVOICES, { year: 2026, baseCurrency: 'USD', bom: true });
    assert.equal(csv.startsWith('\uFEFFInvoiceNumber,'), true);
    assert.equal(csv.includes('INV-2026-001'), true);
    assert.equal(csv.includes('INV-2026-004'), true);
  });

  it('exports structured JSON ledger backup with schema version and formatted totals', () => {
    const raw = exportLedgerJson(SAMPLE_CROSS_BORDER_INVOICES, { year: 2026, baseCurrency: 'CNY' });
    const parsed = JSON.parse(raw);
    assert.equal(parsed.schema, 'invoicecraft-ledger-v1');
    assert.equal(parsed.baseCurrency, 'CNY');
    assert.equal(parsed.formattedSummary.baseTotal.startsWith('¥'), true);
  });
});

describe('CLI End-to-End Batch Workflows', () => {
  it('runs `invoicecraft sample`, `render`, and `ledger` cleanly offline', () => {
    const work = mkdtempSync(join(tmpdir(), 'invoicecraft-cli-test-'));
    try {
      const bin = resolve(ROOT, 'bin/invoicecraft.mjs');
      const sampleDir = join(work, 'sample-out');
      const sampleStdout = execFileSync('node', [bin, 'sample', '--out', sampleDir], {
        encoding: 'utf8',
      });
      assert.match(sampleStdout, /Generated 4 cross-border sample invoices/);
      assert.equal(existsSync(join(sampleDir, 'INV-2026-001.html')), true);
      assert.equal(existsSync(join(sampleDir, 'ledger-2026.csv')), true);
      assert.equal(existsSync(join(sampleDir, 'ledger-2026.json')), true);

      const singleHtml = join(work, 'single.html');
      const renderStdout = execFileSync(
        'node',
        [bin, 'render', '--in', join(sampleDir, 'sample-invoices.json'), '--out', singleHtml],
        { encoding: 'utf8' },
      );
      assert.match(renderStdout, /Rendered INV-2026-001/);
      assert.equal(readFileSync(singleHtml, 'utf8').includes('Northstar Cloud Labs Inc.'), true);

      const customIn = join(work, 'custom.json');
      writeFileSync(customIn, JSON.stringify(SAMPLE_CROSS_BORDER_INVOICES.slice(0, 2)));
      const ledgerDir = join(work, 'ledger-out');
      const ledgerStdout = execFileSync(
        'node',
        [bin, 'ledger', '--in', customIn, '--out-dir', ledgerDir, '--year', '2026', '--base', 'EUR'],
        { encoding: 'utf8' },
      );
      assert.match(ledgerStdout, /Exported 2 invoice\(s\)/);
      assert.equal(existsSync(join(ledgerDir, 'ledger.csv')), true);
      assert.equal(existsSync(join(ledgerDir, 'ledger.json')), true);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  });
});
