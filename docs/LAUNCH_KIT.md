# InvoiceCraft — Launch Kit (EN / 中文)

## 1. Show HN / Reddit (`r/SideProject`, `r/freelance`, `r/webdev`)

**Title**: Show HN: InvoiceCraft – 100% offline bilingual multi-currency invoice & annual freelance ledger (zero deps, zero upload)

**Body**:
Every December I hit the same annoyance: reconciling cross-border freelance & bounty invoices across USD, EUR, CNY, and HKD without uploading my client list, bank details, and tax IDs into a SaaS app that charges $19/month just to export a PDF.

So I built **InvoiceCraft** — a zero-dependency, MIT-licensed tool that runs 100% offline in a single HTML file (or via Node.js 18+ CLI):
- **Live Zero-Upload App**: https://zoupeng-ai.github.io/invoicecraft/
- **Source**: https://github.com/zoupeng-ai/invoicecraft
- **Exact integer-cents math** (no `0.1 + 0.2` drift across fractional hours, percent/fixed discounts, or tax rates)
- **Bilingual EN/ZH + USD/CNY/EUR/HKD** with instant `@media print` A4 PDF saving
- **Annual Income Ledger** grouped by currency, client, and month with FX conversion and formula-injection-safe CSV/JSON export

Zero external CDNs, zero sign-up, zero runtime dependencies. Feedback and PRs welcome!

---

## 2. 中文社区首发（V2EX / 掘金 / 即刻 / 小红书）

**标题**：年底对账报税刚需：写了个 100% 离线、零上传、中英双语多币种发票 + 自由职业年度收入台账工具（开源免费）

**正文**：
年底给海外客户 / 开源悬赏 / 国内公司开 Invoice 和汇总全年多币种收入时，很多在线发票网站都要注册登录、上传客户信息和收款账号，或者导出 PDF 要收费。

顺手做了个完全离线、纯本地浏览器运行的开源工具 **InvoiceCraft**（MIT 协议，零外部 CDN，零服务端上传）：
- 在线直接用（断网也能跑）：https://zoupeng-ai.github.io/invoicecraft/
- GitHub 开源地址：https://github.com/zoupeng-ai/invoicecraft

核心功能：
1. **一键切换中英双语 + USD / CNY / EUR / HKD 四币种**，内置「跨境英文开发合同」与「中文国内技术开发」一键示例；
2. **纯整数分（cents）精确计算**，杜绝小数工时、折扣与税率的浮点误差；
3. **A4 `@media print` 排版优化**，浏览器直接 `Print / Save PDF` 导出干净发票，支持导出独立单文件 HTML；
4. **本地年度自由职业收入台账**：按币种/客户汇总全年已收/待收金额与汇率折算，一键导出防公式注入的 Excel UTF-8 BOM CSV 和 JSON 备份；
5. **自带零依赖 Node.js 18+ CLI**，支持批量 JSON 一键生成整年发票与台账。
