import {
  applyPercentCents,
  assertCurrency,
  multiplyCents,
  toCents,
} from './money.mjs';

export const BILINGUAL_LABELS = {
  en: {
    invoice: 'INVOICE',
    invoiceNo: 'Invoice No.',
    issueDate: 'Issue Date',
    dueDate: 'Due Date',
    status: 'Status',
    billFrom: 'Bill From',
    billTo: 'Bill To',
    description: 'Description',
    qty: 'Qty / Hours',
    unitRate: 'Unit Rate',
    amount: 'Amount',
    subtotal: 'Subtotal',
    discount: 'Discount',
    tax: 'Tax',
    totalDue: 'Total Due',
    paymentDetails: 'Payment & Remittance Details',
    notes: 'Notes & Terms',
    paid: 'PAID',
    unpaid: 'UNPAID',
    draft: 'DRAFT',
    taxId: 'Tax / Business ID',
  },
  zh: {
    invoice: '发票 / INVOICE',
    invoiceNo: '发票编号',
    issueDate: '开票日期',
    dueDate: '到期日期',
    status: '收款状态',
    billFrom: '开票方 / 收款人',
    billTo: '付款方 / 客户',
    description: '服务项目说明',
    qty: '数量 / 工时',
    unitRate: '单价',
    amount: '小计',
    subtotal: '项目小计',
    discount: '折扣减免',
    tax: '税费',
    totalDue: '应付总额',
    paymentDetails: '收款账户与汇款信息',
    notes: '备注与条款',
    paid: '已收款',
    unpaid: '待收款',
    draft: '草稿',
    taxId: '税号 / 商业登记号',
  },
};

export function generateInvoiceNumber({
  prefix = 'INV',
  year = new Date().getUTCFullYear(),
  sequence = 1,
} = {}) {
  const cleanPrefix = String(prefix)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '') || 'INV';
  const seq = Math.max(1, Math.floor(Number(sequence) || 1));
  return `${cleanPrefix}-${year}-${String(seq).padStart(3, '0')}`;
}

/**
 * Computes exact integer-cent totals for a single invoice.
 * Accepts either unitCents (integer) or unitPrice (major number/string) on each item.
 */
export function calculateInvoice(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invoice payload must be an object.');
  }

  const currency = assertCurrency(raw.currency ?? 'USD');
  const language = raw.language === 'zh' ? 'zh' : 'en';
  const status = ['PAID', 'UNPAID', 'DRAFT'].includes(String(raw.status ?? 'UNPAID').toUpperCase())
    ? String(raw.status ?? 'UNPAID').toUpperCase()
    : 'UNPAID';

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  if (rawItems.length === 0) {
    throw new Error('Invoice must contain at least one line item.');
  }

  const items = rawItems.map((item, idx) => {
    const description = String(item.description ?? '').trim();
    if (!description) {
      throw new Error(`Line item #${idx + 1} is missing description.`);
    }
    const quantity = Number(item.quantity ?? 1);
    if (!Number.isFinite(quantity) || quantity < 0) {
      throw new Error(`Line item #${idx + 1} has invalid quantity: ${item.quantity}`);
    }
    const unitCents =
      typeof item.unitCents === 'number' && Number.isInteger(item.unitCents)
        ? item.unitCents
        : toCents(item.unitPrice ?? 0);
    if (unitCents < 0) {
      throw new Error(`Line item #${idx + 1} unit price cannot be negative.`);
    }
    const lineTotalCents = multiplyCents(unitCents, quantity);
    return {
      description,
      quantity,
      unitCents,
      lineTotalCents,
    };
  });

  const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);

  let discountCents = 0;
  const discountType = raw.discountType === 'FIXED' ? 'FIXED' : 'PERCENT';
  const discountValue = Number(raw.discountValue ?? 0);
  if (!Number.isFinite(discountValue) || discountValue < 0) {
    throw new Error(`Invalid discountValue: ${raw.discountValue}`);
  }
  if (discountType === 'PERCENT') {
    discountCents = applyPercentCents(subtotalCents, Math.min(100, discountValue));
  } else {
    discountCents = Math.min(subtotalCents, toCents(discountValue));
  }

  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxRate = Number(raw.taxRate ?? 0);
  const taxCents = applyPercentCents(taxableCents, taxRate);
  const totalCents = taxableCents + taxCents;

  return {
    invoiceNumber: String(
      raw.invoiceNumber || generateInvoiceNumber({ sequence: 1 }),
    ).trim(),
    issueDate: String(raw.issueDate || new Date().toISOString().slice(0, 10)).trim(),
    dueDate: String(raw.dueDate || raw.issueDate || new Date().toISOString().slice(0, 10)).trim(),
    currency,
    language,
    status,
    seller: {
      name: String(raw.seller?.name ?? '').trim() || 'Independent Developer',
      email: String(raw.seller?.email ?? '').trim(),
      address: String(raw.seller?.address ?? '').trim(),
      taxId: String(raw.seller?.taxId ?? '').trim(),
    },
    client: {
      name: String(raw.client?.name ?? '').trim() || 'Client',
      email: String(raw.client?.email ?? '').trim(),
      address: String(raw.client?.address ?? '').trim(),
      taxId: String(raw.client?.taxId ?? '').trim(),
    },
    items,
    discountType,
    discountValue,
    taxRate,
    paymentDetails: String(raw.paymentDetails ?? '').trim(),
    notes: String(raw.notes ?? '').trim(),
    totals: {
      subtotalCents,
      discountCents,
      taxableCents,
      taxCents,
      totalCents,
    },
  };
}
