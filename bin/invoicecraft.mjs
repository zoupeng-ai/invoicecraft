#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { calculateInvoice } from '../src/invoice.mjs';
import {
  exportLedgerCsv,
  exportLedgerJson,
  summarizeAnnualLedger,
} from '../src/ledger.mjs';
import { formatMoney } from '../src/money.mjs';
import { renderInvoiceHtml } from '../src/renderer.mjs';
import { SAMPLE_CROSS_BORDER_INVOICES } from '../src/samples.mjs';

function parseArgs(argv) {
  const args = argv.slice(2);
  const cmd = args[0] || 'help';
  const flags = {};
  for (let i = 1; i < args.length; i += 1) {
    const token = args[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    }
  }
  return { cmd, flags };
}

function printHelp() {
  console.log(`InvoiceCraft CLI — 100% Offline Multi-Currency Invoice & Annual Ledger Tool

Usage:
  invoicecraft render --in <invoice.json> --out <invoice.html>
  invoicecraft ledger --in <invoices.json> --out-dir <dir> [--year 2026] [--base USD]
  invoicecraft sample --out <dir> [--base USD]

Commands:
  render   Render a single invoice JSON (or array) into printable A4 HTML.
  ledger   Aggregate annual multi-currency invoices and export CSV + JSON ledger + HTML invoices.
  sample   Generate 4 realistic cross-border sample invoices (USD/EUR/CNY/HKD) + annual ledger.
`);
}

function main() {
  const { cmd, flags } = parseArgs(process.argv);

  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  if (cmd === 'render') {
    if (!flags.in || !flags.out) {
      throw new Error('render requires --in <invoice.json> and --out <invoice.html>');
    }
    const raw = JSON.parse(readFileSync(resolve(String(flags.in)), 'utf8'));
    const target = Array.isArray(raw) ? raw[0] : raw;
    const calc = calculateInvoice(target);
    const html = renderInvoiceHtml(calc);
    writeFileSync(resolve(String(flags.out)), html, 'utf8');
    console.log(
      `Rendered ${calc.invoiceNumber} (${formatMoney(calc.totals.totalCents, calc.currency)}) -> ${flags.out}`,
    );
    return;
  }

  if (cmd === 'ledger') {
    if (!flags.in || !flags['out-dir']) {
      throw new Error('ledger requires --in <invoices.json> and --out-dir <dir>');
    }
    const raw = JSON.parse(readFileSync(resolve(String(flags.in)), 'utf8'));
    const list = Array.isArray(raw) ? raw : [raw];
    const outDir = resolve(String(flags['out-dir']));
    const baseCurrency = String(flags.base ?? 'USD').toUpperCase();
    const year = flags.year ? Number(flags.year) : null;

    mkdirSync(outDir, { recursive: true });
    const summary = summarizeAnnualLedger(list, { year, baseCurrency });
    writeFileSync(
      join(outDir, 'ledger.csv'),
      exportLedgerCsv(list, { year, baseCurrency, bom: true }),
      'utf8',
    );
    writeFileSync(
      join(outDir, 'ledger.json'),
      exportLedgerJson(list, { year, baseCurrency }),
      'utf8',
    );
    for (const inv of summary.invoices) {
      writeFileSync(
        join(outDir, `${inv.invoiceNumber}.html`),
        renderInvoiceHtml(inv),
        'utf8',
      );
    }
    console.log(
      `Exported ${summary.invoiceCount} invoice(s) | Base Total (${summary.baseCurrency}): ${formatMoney(summary.baseTotalCents, summary.baseCurrency)} -> ${outDir}`,
    );
    return;
  }

  if (cmd === 'sample') {
    const outDir = resolve(String(flags.out ?? './invoicecraft-sample'));
    const baseCurrency = String(flags.base ?? 'USD').toUpperCase();
    mkdirSync(outDir, { recursive: true });
    writeFileSync(
      join(outDir, 'sample-invoices.json'),
      JSON.stringify(SAMPLE_CROSS_BORDER_INVOICES, null, 2),
      'utf8',
    );
    const summary = summarizeAnnualLedger(SAMPLE_CROSS_BORDER_INVOICES, {
      year: 2026,
      baseCurrency,
    });
    writeFileSync(
      join(outDir, 'ledger-2026.csv'),
      exportLedgerCsv(SAMPLE_CROSS_BORDER_INVOICES, {
        year: 2026,
        baseCurrency,
        bom: true,
      }),
      'utf8',
    );
    writeFileSync(
      join(outDir, 'ledger-2026.json'),
      exportLedgerJson(SAMPLE_CROSS_BORDER_INVOICES, {
        year: 2026,
        baseCurrency,
      }),
      'utf8',
    );
    for (const inv of summary.invoices) {
      writeFileSync(
        join(outDir, `${inv.invoiceNumber}.html`),
        renderInvoiceHtml(inv),
        'utf8',
      );
    }
    console.log(
      `Generated ${summary.invoiceCount} cross-border sample invoices (USD/EUR/CNY/HKD) | 2026 Total (${baseCurrency}): ${formatMoney(summary.baseTotalCents, baseCurrency)} -> ${outDir}`,
    );
    return;
  }

  throw new Error(`Unknown command "${cmd}". Run "invoicecraft help" for usage.`);
}

try {
  main();
} catch (err) {
  console.error(`invoicecraft error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
