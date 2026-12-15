/**
 * Realistic cross-border freelance software engineering & open-source bounty sample invoices
 * (zero personal data, safe for demos and offline testing).
 */

export const SAMPLE_CROSS_BORDER_INVOICES = [
  {
    invoiceNumber: 'INV-2026-001',
    issueDate: '2026-03-28',
    dueDate: '2026-04-11',
    currency: 'USD',
    language: 'en',
    status: 'PAID',
    seller: {
      name: 'Lin Studio — Independent Systems Engineering',
      email: 'billing@linstudio.example',
      address: 'Room 1402, Tech Park Tower B, Shenzhen, China',
      taxId: 'CN-IND-2026-8841',
    },
    client: {
      name: 'Northstar Cloud Labs Inc.',
      email: 'ap@northstarlabs.example',
      address: '548 Market St, Suite 41200, San Francisco, CA 94104, USA',
      taxId: 'US-EIN-94-3829104',
    },
    items: [
      {
        description: 'Distributed Query Engine & MCP Adapter Architecture (Milestone 1)',
        quantity: 64,
        unitPrice: 150,
      },
      {
        description: 'Deterministic Integration Test Harness & CI Benchmarks',
        quantity: 22.5,
        unitPrice: 140,
      },
      {
        description: 'Production Rollout Runbook & Engineering Handoff Workshop',
        quantity: 1,
        unitPrice: 1200,
      },
    ],
    discountType: 'PERCENT',
    discountValue: 5,
    taxRate: 0,
    paymentDetails:
      'Wise Business / ACH Wire (USD)\nAccount Name: Lin Studio\nRouting: 026073150 | Account: 8310004921\nSWIFT/BIC: CMFGUS33 | Reference: INV-2026-001',
    notes:
      'Cross-border software engineering services rendered outside the United States (0% US withholding per W-8BEN on file). Net 14 terms.',
  },
  {
    invoiceNumber: 'INV-2026-002',
    issueDate: '2026-06-30',
    dueDate: '2026-07-15',
    currency: 'EUR',
    language: 'en',
    status: 'PAID',
    seller: {
      name: 'Lin Studio — Independent Systems Engineering',
      email: 'billing@linstudio.example',
      address: 'Room 1402, Tech Park Tower B, Shenzhen, China',
      taxId: 'CN-IND-2026-8841',
    },
    client: {
      name: 'AlpenGrid Energy GmbH',
      email: 'finance@alpengrid.example',
      address: 'Friedrichstrasse 114, 10117 Berlin, Germany',
      taxId: 'DE-298441023',
    },
    items: [
      {
        description: 'Telemetry Collector Rust/TypeScript Optimization Sprint',
        quantity: 40,
        unitPrice: 125,
      },
    ],
    discountType: 'FIXED',
    discountValue: 200,
    taxRate: 0,
    paymentDetails: 'SEPA / Wise EUR IBAN: BE68 9670 1122 3344 | Ref: INV-2026-002',
    notes: 'Reverse-charge B2B cross-border digital services outside EU VAT territory.',
  },
  {
    invoiceNumber: 'INV-2026-003',
    issueDate: '2026-09-25',
    dueDate: '2026-10-10',
    currency: 'CNY',
    language: 'zh',
    status: 'PAID',
    seller: {
      name: '林氏独立软件工作室',
      email: 'billing@linstudio.example',
      address: '中国广东省深圳市南山区科技园 B 座 1402 室',
      taxId: '91440300MA5EXAMPLE',
    },
    client: {
      name: '星云智造科技有限公司',
      email: 'finance@xingyun.example',
      address: '中国上海市浦东新区张江高科技园区科苑路 88 号',
      taxId: '91310115MA1EXAMPLE',
    },
    items: [
      {
        description: '企业级 AI Agent 网关与安全审计插件定制开发（第一期）',
        quantity: 1,
        unitPrice: 36000,
      },
      {
        description: '私有化部署文档与运维团队现场培训（2 人日）',
        quantity: 2,
        unitPrice: 3500,
      },
    ],
    discountType: 'PERCENT',
    discountValue: 0,
    taxRate: 3,
    paymentDetails:
      '对公银行转账：招商银行深圳科技园支行\n户名：林氏独立软件工作室\n账号：7559 0012 3456 7890（请备注发票编号 INV-2026-003）',
    notes: '含 3% 增值税普通发票（电子版），收款后 3 个工作日内开具。',
  },
  {
    invoiceNumber: 'INV-2026-004',
    issueDate: '2026-12-10',
    dueDate: '2026-12-24',
    currency: 'HKD',
    language: 'en',
    status: 'UNPAID',
    seller: {
      name: 'Lin Studio — Independent Systems Engineering',
      email: 'billing@linstudio.example',
      address: 'Room 1402, Tech Park Tower B, Shenzhen, China',
      taxId: 'CN-IND-2026-8841',
    },
    client: {
      name: 'HarbourFin Quant Limited',
      email: 'ops@harbourfin.example',
      address: '18/F, Two International Finance Centre, Central, Hong Kong',
      taxId: 'HK-BR-71204911',
    },
    items: [
      {
        description: 'Open-Source Security Audit & Release Compliance Tooling Advisory',
        quantity: 16,
        unitPrice: 1100,
      },
    ],
    discountType: 'PERCENT',
    discountValue: 0,
    taxRate: 0,
    paymentDetails: 'FPS / HSBC HKD Account: 808-123456-838 | Ref: INV-2026-004',
    notes: 'Year-end Q4 advisory retainer. Payment due within 14 calendar days.',
  },
];
