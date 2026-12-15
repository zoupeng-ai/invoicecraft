import { BILINGUAL_LABELS, calculateInvoice } from './invoice.mjs';
import { formatMoney } from './money.mjs';

/**
 * Strictly escapes untrusted user strings for HTML output and strips control chars.
 */
export function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nl2brEscaped(raw) {
  return escapeHtml(raw).replace(/\r?\n/g, '<br>');
}

/**
 * Generates a 100% self-contained, zero-external-CDN, A4 `@media print`-ready HTML invoice.
 */
export function renderInvoiceHtml(rawInvoice) {
  const inv = calculateInvoice(rawInvoice);
  const t = BILINGUAL_LABELS[inv.language];
  const statusLabel =
    inv.status === 'PAID' ? t.paid : inv.status === 'DRAFT' ? t.draft : t.unpaid;
  const statusBg =
    inv.status === 'PAID'
      ? '#dcfce7;color:#166534'
      : inv.status === 'DRAFT'
        ? '#f3f4f6;color:#374151'
        : '#fef3c7;color:#92400e';

  const lineRows = inv.items
    .map(
      (item) => `
      <tr>
        <td class="col-desc">${nl2brEscaped(item.description)}</td>
        <td class="num">${escapeHtml(String(item.quantity))}</td>
        <td class="num">${escapeHtml(formatMoney(item.unitCents, inv.currency))}</td>
        <td class="num strong">${escapeHtml(formatMoney(item.lineTotalCents, inv.currency))}</td>
      </tr>`,
    )
    .join('');

  const discountRow =
    inv.totals.discountCents > 0
      ? `<tr><td>${escapeHtml(t.discount)}${inv.discountType === 'PERCENT' ? ` (${escapeHtml(String(inv.discountValue))}%)` : ''}</td><td class="num">-${escapeHtml(formatMoney(inv.totals.discountCents, inv.currency))}</td></tr>`
      : '';

  const taxRow =
    inv.taxRate > 0 || inv.totals.taxCents > 0
      ? `<tr><td>${escapeHtml(t.tax)} (${escapeHtml(String(inv.taxRate))}%)</td><td class="num">${escapeHtml(formatMoney(inv.totals.taxCents, inv.currency))}</td></tr>`
      : '';

  return `<!DOCTYPE html>
<html lang="${inv.language === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(inv.invoiceNumber)} — ${escapeHtml(inv.seller.name)}</title>
<style>
  :root { --ink: #0f172a; --muted: #475569; --line: #e2e8f0; --accent: #1d4ed8; --bg: #f8fafc; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 24px; background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Roboto, sans-serif;
    font-size: 13px; line-height: 1.55;
  }
  .sheet {
    max-width: 210mm; min-height: 270mm; margin: 0 auto; background: #fff;
    padding: 18mm 16mm; border: 1px solid var(--line); border-radius: 6px;
    box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
  }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--ink); padding-bottom: 16px; margin-bottom: 22px; }
  .brand h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: 0.04em; color: var(--ink); }
  .brand .seller { font-size: 14px; font-weight: 600; color: var(--accent); }
  .meta { text-align: right; font-size: 12px; }
  .meta-row { margin-bottom: 3px; }
  .meta-label { color: var(--muted); margin-right: 6px; }
  .pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
  .party h2 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .party .name { font-size: 15px; font-weight: 700; margin-bottom: 4px; }
  .party .detail { color: var(--muted); font-size: 12px; }
  table.items { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
  table.items th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); border-bottom: 1px solid var(--ink); padding: 8px 6px; }
  table.items td { border-bottom: 1px solid var(--line); padding: 10px 6px; vertical-align: top; }
  table.items th.num, table.items td.num { text-align: right; white-space: nowrap; }
  .strong { font-weight: 600; }
  .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 26px; }
  table.totals { width: 280px; border-collapse: collapse; }
  table.totals td { padding: 6px 4px; border-bottom: 1px solid var(--line); }
  table.totals tr.grand td { border-top: 2px solid var(--ink); border-bottom: none; font-size: 16px; font-weight: 700; padding-top: 10px; color: var(--ink); }
  .box { background: #f8fafc; border: 1px solid var(--line); border-radius: 4px; padding: 12px 14px; margin-bottom: 14px; page-break-inside: avoid; }
  .box h3 { margin: 0 0 5px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); }
  .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 11px; color: var(--muted); display: flex; justify-content: space-between; }
  @page { size: A4; margin: 12mm; }
  @media print {
    body { background: #fff; padding: 0; }
    .sheet { border: none; box-shadow: none; padding: 0; max-width: none; min-height: auto; }
  }
</style>
</head>
<body>
  <main class="sheet">
    <header class="header">
      <div class="brand">
        <h1>${escapeHtml(t.invoice)}</h1>
        <div class="seller">${escapeHtml(inv.seller.name)}</div>
      </div>
      <div class="meta">
        <div class="meta-row"><span class="meta-label">${escapeHtml(t.invoiceNo)}:</span><strong>${escapeHtml(inv.invoiceNumber)}</strong></div>
        <div class="meta-row"><span class="meta-label">${escapeHtml(t.issueDate)}:</span>${escapeHtml(inv.issueDate)}</div>
        <div class="meta-row"><span class="meta-label">${escapeHtml(t.dueDate)}:</span>${escapeHtml(inv.dueDate)}</div>
        <div class="meta-row"><span class="meta-label">${escapeHtml(t.status)}:</span><span class="pill" style="background:${statusBg}">${escapeHtml(statusLabel)}</span></div>
      </div>
    </header>

    <section class="parties">
      <div class="party">
        <h2>${escapeHtml(t.billFrom)}</h2>
        <div class="name">${escapeHtml(inv.seller.name)}</div>
        ${inv.seller.email ? `<div class="detail">${escapeHtml(inv.seller.email)}</div>` : ''}
        ${inv.seller.address ? `<div class="detail">${nl2brEscaped(inv.seller.address)}</div>` : ''}
        ${inv.seller.taxId ? `<div class="detail">${escapeHtml(t.taxId)}: ${escapeHtml(inv.seller.taxId)}</div>` : ''}
      </div>
      <div class="party">
        <h2>${escapeHtml(t.billTo)}</h2>
        <div class="name">${escapeHtml(inv.client.name)}</div>
        ${inv.client.email ? `<div class="detail">${escapeHtml(inv.client.email)}</div>` : ''}
        ${inv.client.address ? `<div class="detail">${nl2brEscaped(inv.client.address)}</div>` : ''}
        ${inv.client.taxId ? `<div class="detail">${escapeHtml(t.taxId)}: ${escapeHtml(inv.client.taxId)}</div>` : ''}
      </div>
    </section>

    <table class="items">
      <thead>
        <tr>
          <th>${escapeHtml(t.description)}</th>
          <th class="num">${escapeHtml(t.qty)}</th>
          <th class="num">${escapeHtml(t.unitRate)}</th>
          <th class="num">${escapeHtml(t.amount)}</th>
        </tr>
      </thead>
      <tbody>${lineRows}</tbody>
    </table>

    <div class="totals-wrap">
      <table class="totals">
        <tr><td>${escapeHtml(t.subtotal)}</td><td class="num">${escapeHtml(formatMoney(inv.totals.subtotalCents, inv.currency))}</td></tr>
        ${discountRow}
        ${taxRow}
        <tr class="grand"><td>${escapeHtml(t.totalDue)} (${escapeHtml(inv.currency)})</td><td class="num">${escapeHtml(formatMoney(inv.totals.totalCents, inv.currency))}</td></tr>
      </table>
    </div>

    ${inv.paymentDetails ? `<section class="box"><h3>${escapeHtml(t.paymentDetails)}</h3><div>${nl2brEscaped(inv.paymentDetails)}</div></section>` : ''}
    ${inv.notes ? `<section class="box"><h3>${escapeHtml(t.notes)}</h3><div>${nl2brEscaped(inv.notes)}</div></section>` : ''}

    <footer class="footer">
      <span>${escapeHtml(inv.invoiceNumber)} • ${escapeHtml(inv.currency)}</span>
      <span>Generated offline with InvoiceCraft</span>
    </footer>
  </main>
</body>
</html>`;
}
