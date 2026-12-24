'use strict';
// Re-verify a receipt from its transaction hash alone. Usage: node src/verify.js [hash]
const fs = require('fs');
const path = require('path');
async function main() {
  const receipt = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'receipt.json'), 'utf8'));
  const hash = process.argv[2] || receipt.transactionHash;
  const tx = await (await fetch(`https://horizon-testnet.stellar.org/transactions/${hash}`)).json();
  const ops = await (await fetch(`https://horizon-testnet.stellar.org/transactions/${hash}/operations`)).json();
  const payments = ops._embedded.records.filter((o) => o.type === 'payment');
  const total = payments.reduce((a, p) => a + Math.round(parseFloat(p.amount) * 1e7), 0) / 1e7;
  console.log(JSON.stringify({
    hash, successful: tx.successful, memo: tx.memo, ledger: tx.ledger_attr,
    paymentCount: payments.length, totalXlm: total,
    matchesReceipt: tx.successful && tx.memo === receipt.invoiceId && payments.length === receipt.splits.length,
  }, null, 2));
  if (!tx.successful) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
