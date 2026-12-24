'use strict';
/**
 * OrbitSplit live testnet demo.
 * One Stellar transaction pays every collaborator of an invoice at once,
 * with the invoice id as memo. Anyone can re-verify the split from the
 * transaction hash alone — no server, no database, no trust in OrbitSplit.
 * Ephemeral testnet keys are generated per run and never written to disk.
 */
const fs = require('fs');
const path = require('path');
const StellarSdk = require('@stellar/stellar-sdk');
const { splitByBps } = require('./split');

const HORIZON = 'https://horizon-testnet.stellar.org';
const server = new StellarSdk.Horizon.Server(HORIZON);

async function friendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`friendbot ${res.status} for ${publicKey}`);
  return res.json();
}

async function main() {
  const invoiceId = `INV-${Date.now().toString(36).toUpperCase()}`;
  const totalXlm = process.env.TOTAL_XLM || '10';
  const payer = StellarSdk.Keypair.random();
  const recipients = [
    { name: 'creator', bps: 7000, keypair: StellarSdk.Keypair.random() },
    { name: 'editor', bps: 2000, keypair: StellarSdk.Keypair.random() },
    { name: 'ai-agent', bps: 1000, keypair: StellarSdk.Keypair.random() },
  ];
  console.log(`Funding payer + ${recipients.length} recipients via Friendbot (testnet)…`);
  await friendbot(payer.publicKey());
  for (const r of recipients) await friendbot(r.keypair.publicKey());

  const parts = splitByBps(totalXlm, recipients.map(({ name, bps }) => ({ name, bps })));
  const account = await server.loadAccount(payer.publicKey());
  const builder = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: StellarSdk.Networks.TESTNET,
  }).addMemo(StellarSdk.Memo.text(invoiceId));
  parts.forEach((part, i) => {
    builder.addOperation(StellarSdk.Operation.payment({
      destination: recipients[i].keypair.publicKey(),
      asset: StellarSdk.Asset.native(),
      amount: part.amountXlm,
    }));
  });
  const tx = builder.setTimeout(120).build();
  tx.sign(payer);
  const result = await server.submitTransaction(tx);
  console.log(`Submitted: ${result.hash}`);

  // Independent verification straight from Horizon.
  const onChain = await server.transactions().transaction(result.hash).call();
  const ops = await server.operations().forTransaction(result.hash).call();
  const payments = ops.records.filter((o) => o.type === 'payment')
    .map((o) => ({ to: o.to, amountXlm: o.amount, asset: o.asset_type }));
  const receipt = {
    project: 'OrbitSplit',
    network: 'Stellar testnet',
    invoiceId,
    totalXlm,
    payer: payer.publicKey(),
    splits: parts.map((p, i) => ({ name: p.name, bps: p.bps, amountXlm: p.amountXlm, to: recipients[i].keypair.publicKey() })),
    transactionHash: result.hash,
    ledger: onChain.ledger_attr,
    memo: onChain.memo,
    successful: onChain.successful,
    paymentsOnChain: payments,
    explorer: `https://stellar.expert/explorer/testnet/tx/${result.hash}`,
    horizon: `${HORIZON}/transactions/${result.hash}`,
    createdAt: new Date().toISOString(),
  };
  if (!receipt.successful || payments.length !== parts.length) throw new Error('on-chain verification mismatch');
  fs.writeFileSync(path.join(__dirname, '..', 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify(receipt, null, 2));
}
main().catch((e) => { console.error(e.response?.data || e); process.exit(1); });
