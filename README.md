# InvoiceCraft — 100% Offline Bilingual Multi-Currency Invoice & Annual Freelance Ledger

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-10b981.svg)](./package.json)
[![Live Offline Web App](https://img.shields.io/badge/GitHub_Pages-Live_App-2563eb.svg)](https://zoupeng-ai.github.io/invoicecraft/)

**Live Zero-Upload Browser App:** https://zoupeng-ai.github.io/invoicecraft/

**InvoiceCraft** 是一个 **100% 离线、零外链、零注册、零服务端上传** 的中英双语多币种发票生成器与年度自由职业收入台账工具，专为独立开发者、远程外包工程师与开源悬赏领取者打造。

Built for indie developers, remote contractors, and open-source bounty hunters preparing year-end reconciliation, tax filing, and cross-border billing — with **zero runtime dependencies**, **exact integer-cents math** (zero floating-point drift), **A4 `@media print` PDF export**, and **multi-currency CSV/JSON annual ledger aggregation**.

---

## Core Features / 核心特性

- **100% Offline & Zero External CDNs / 纯离线零外链**: Both the GitHub Pages web app (`docs/index.html`) and exported single-file HTML invoices run completely in local browser memory with zero network requests, zero tracking, and zero external CSS/JS/font links.
- **Exact Integer-Cents Arithmetic / 精确整数分运算**: All subtotals, fractional hours (`22.5 hrs × $140.00`), percent/fixed discounts, taxes, and FX conversions operate strictly on integer cents—eliminating JavaScript `0.1 + 0.2` float rounding bugs.
- **Bilingual Multi-Currency / 中英双语多币种**: Instant switching between **English** and **中文**, supporting **USD (`$`)**, **CNY (`¥`)**, **EUR (`€`)**, and **HKD (`HK$`)**.
- **A4 Print-Ready PDF / A4 完美打印 PDF**: Built-in `@page { size: A4; }` and `@media print` rules let you hit **Print / Save PDF** straight from any browser.
- **Annual Freelance Income Ledger / 年度自由职业收入台账**: Aggregate invoices by currency, client, and month with base-currency FX conversion; export **Excel-ready UTF-8 BOM CSV** (with spreadsheet formula-injection protection) and **JSON backups**.
- **Batch CLI Included / 附带零依赖命令行工具**: Generate single A4 HTML invoices or batch-export an entire fiscal year from JSON via Node.js 18+.

---

## Instant Usage / 快速开始

### 1. Browser App (Zero Install / 浏览器即开即用)
Open **https://zoupeng-ai.github.io/invoicecraft/** directly — click **Load Cross-Border USD Sample** or **加载中文技术开发示例**, edit live, click **Print / Save PDF (A4)**, and export your annual CSV/JSON ledger.

### 2. CLI Batch Mode (Node.js 18+, Zero `npm install` Needed!)

```bash
git clone https://github.com/zoupeng-ai/invoicecraft.git
cd invoicecraft

# Run all 19 native Node.js tests (zero external deps!)
npm test

# Generate 4 cross-border sample invoices (USD/EUR/CNY/HKD) + 2026 CSV/JSON ledger
node bin/invoicecraft.mjs sample --out ./out-sample

# Render a single invoice JSON into A4 printable HTML
node bin/invoicecraft.mjs render --in ./out-sample/sample-invoices.json --out ./INV-2026-001.html

# Aggregate a custom JSON array into annual CSV + JSON + HTML invoices
node bin/invoicecraft.mjs ledger --in ./out-sample/sample-invoices.json --out-dir ./out-2026 --year 2026 --base USD
```

---

## Companion Open-Source Indie Dev Tools

- **[YearCraft](https://zoupeng-ai.github.io/yearcraft/)** — Local-first annual review & milestone visual generator
- **[AgentGuard](https://github.com/zoupeng-ai/agentguard)** — Security guardrails & safety audits for AI coding agents
- **[TokenLens](https://github.com/zoupeng-ai/tokenlens)** — Zero-upload AI token & spend analyzer
- **[MCPCheck](https://github.com/zoupeng-ai/mcpcheck)** — Static & runtime MCP server verification tool

## License

[MIT](./LICENSE) © 2026 zoupeng-ai
