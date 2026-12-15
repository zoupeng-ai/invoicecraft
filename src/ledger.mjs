import { calculateInvoice } from './invoice.mjs';
import {
  assertCurrency,
  convertCents,
  DEFAULT_FX_TO_USD,
  formatMoney,
} from './money.mjs';

/**
 * Neutralizes CSV spreadsheet formula injection (=, +, -, @, tab, CR) and quotes RFC 4180 fields.
 */
export function escapeCsvCell(raw) {
  let str = String(raw ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Aggregates freelance invoices into an annual multi-currency income ledger
 * grouped by currency, client, and month, plus base-currency reconciliation totals.
 */
export function summarizeAnnualLedger(
  rawInvoices,
  { year = null, baseCurrency = 'USD', fxToUsd = DEFAULT_FX_TO_USD } = {},
) {
  const base = assertCurrency(baseCurrency);
  const calculated = rawInvoices
    .map((inv) => calculateInvoice(inv))
    .filter((inv) => (year ? inv.issueDate.startsWith(String(year)) : true));

  const byCurrency = {};
  const byClientMap = new Map();
  const byMonthMap = new Map();

  let paidCount = 0;
  let unpaidCount = 0;
  let draftCount = 0;
  let baseTotalCents = 0;
  let baseTaxCents = 0;
  let basePaidCents = 0;
  let baseUnpaidCents = 0;

  for (const inv of calculated) {
    const cur = inv.currency;
    if (!byCurrency[cur]) {
      byCurrency[cur] = {
        currency: cur,
        invoiceCount: 0,
        subtotalCents: 0,
        discountCents: 0,
        taxCents: 0,
        totalCents: 0,
        paidCents: 0,
        unpaidCents: 0,
      };
    }

    const bucket = byCurrency[cur];
    bucket.invoiceCount += 1;
    bucket.subtotalCents += inv.totals.subtotalCents;
    bucket.discountCents += inv.totals.discountCents;
    bucket.taxCents += inv.totals.taxCents;
    bucket.totalCents += inv.totals.totalCents;

    const invBaseTotal = convertCents(inv.totals.totalCents, cur, base, fxToUsd);
    const invBaseTax = convertCents(inv.totals.taxCents, cur, base, fxToUsd);
    baseTotalCents += invBaseTotal;
    baseTaxCents += invBaseTax;

    if (inv.status === 'PAID') {
      paidCount += 1;
      bucket.paidCents += inv.totals.totalCents;
      basePaidCents += invBaseTotal;
    } else if (inv.status === 'DRAFT') {
      draftCount += 1;
    } else {
      unpaidCount += 1;
      bucket.unpaidCents += inv.totals.totalCents;
      baseUnpaidCents += invBaseTotal;
    }

    // By Client
    const clientKey = inv.client.name;
    if (!byClientMap.has(clientKey)) {
      byClientMap.set(clientKey, {
        clientName: clientKey,
        invoiceCount: 0,
        totalsByCurrency: {},
        baseTotalCents: 0,
      });
    }
    const cEntry = byClientMap.get(clientKey);
    cEntry.invoiceCount += 1;
    cEntry.totalsByCurrency[cur] =
      (cEntry.totalsByCurrency[cur] ?? 0) + inv.totals.totalCents;
    cEntry.baseTotalCents += invBaseTotal;

    // By Month (YYYY-MM)
    const monthKey = inv.issueDate.slice(0, 7) || 'unknown';
    if (!byMonthMap.has(monthKey)) {
      byMonthMap.set(monthKey, {
        month: monthKey,
        invoiceCount: 0,
        baseTotalCents: 0,
      });
    }
    const mEntry = byMonthMap.get(monthKey);
    mEntry.invoiceCount += 1;
    mEntry.baseTotalCents += invBaseTotal;
  }

  const byClient = Array.from(byClientMap.values()).sort(
    (a, b) => b.baseTotalCents - a.baseTotalCents || a.clientName.localeCompare(b.clientName),
  );
  const byMonth = Array.from(byMonthMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month),
  );

  return {
    year: year ?? 'ALL',
    baseCurrency: base,
    fxToUsd: { ...fxToUsd },
    invoiceCount: calculated.length,
    paidCount,
    unpaidCount,
    draftCount,
    baseTotalCents,
    baseTaxCents,
    basePaidCents,
    baseUnpaidCents,
    byCurrency,
    byClient,
    byMonth,
    invoices: calculated,
  };
}

export function exportLedgerCsv(
  rawInvoices,
  { year = null, baseCurrency = 'USD', fxToUsd = DEFAULT_FX_TO_USD, bom = false } = {},
) {
  const summary = summarizeAnnualLedger(rawInvoices, { year, baseCurrency, fxToUsd });
  const header = [
    'InvoiceNumber',
    'IssueDate',
    'DueDate',
    'Status',
    'ClientName',
    'Currency',
    'Subtotal',
    'Discount',
    'Tax',
    'Total',
    `TotalIn${summary.baseCurrency}`,
    'Notes',
  ];

  const rows = summary.invoices.map((inv) => {
    const baseCents = convertCents(
      inv.totals.totalCents,
      inv.currency,
      summary.baseCurrency,
      fxToUsd,
    );
    return [
      inv.invoiceNumber,
      inv.issueDate,
      inv.dueDate,
      inv.status,
      inv.client.name,
      inv.currency,
      (inv.totals.subtotalCents / 100).toFixed(2),
      (inv.totals.discountCents / 100).toFixed(2),
      (inv.totals.taxCents / 100).toFixed(2),
      (inv.totals.totalCents / 100).toFixed(2),
      (baseCents / 100).toFixed(2),
      inv.notes,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [header.join(','), ...rows].join('\n') + '\n';
  return bom ? `\uFEFF${csv}` : csv;
}

export function exportLedgerJson(rawInvoices, options = {}) {
  const summary = summarizeAnnualLedger(rawInvoices, options);
  return JSON.stringify(
    {
      schema: 'invoicecraft-ledger-v1',
      generatedAt: new Date().toISOString(),
      ...summary,
      formattedSummary: {
        baseTotal: formatMoney(summary.baseTotalCents, summary.baseCurrency),
        basePaid: formatMoney(summary.basePaidCents, summary.baseCurrency),
        baseUnpaid: formatMoney(summary.baseUnpaidCents, summary.baseCurrency),
        baseTax: formatMoney(summary.baseTaxCents, summary.baseCurrency),
      },
    },
    null,
    2,
  );
}
