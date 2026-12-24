'use strict';
// Exact stroop arithmetic: 1 XLM = 10,000,000 stroops. No floats for money.
const STROOPS_PER_XLM = 10000000n;

function xlmToStroops(xlm) {
  const s = String(xlm).trim();
  if (!/^\d+(\.\d{1,7})?$/.test(s)) throw new Error(`invalid XLM amount: ${xlm}`);
  const [whole, frac = ''] = s.split('.');
  return BigInt(whole) * STROOPS_PER_XLM + BigInt(frac.padEnd(7, '0') || '0');
}
function stroopsToXlm(stroops) {
  const v = BigInt(stroops);
  const whole = v / STROOPS_PER_XLM;
  const frac = (v % STROOPS_PER_XLM).toString().padStart(7, '0').replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : `${whole}`;
}
// Split total by basis points; remainder stroops go to first recipients
// deterministically so the parts always sum exactly to the total.
function splitByBps(totalXlm, shares) {
  if (!Array.isArray(shares) || shares.length === 0) throw new Error('shares required');
  const bpsSum = shares.reduce((a, s) => a + s.bps, 0);
  if (bpsSum !== 10000) throw new Error(`bps must sum to 10000, got ${bpsSum}`);
  const total = xlmToStroops(totalXlm);
  let assigned = 0n;
  const parts = shares.map((s) => {
    const v = (total * BigInt(s.bps)) / 10000n;
    assigned += v;
    return { ...s, stroops: v };
  });
  let remainder = total - assigned;
  for (let i = 0; remainder > 0n; i = (i + 1) % parts.length) {
    parts[i].stroops += 1n;
    remainder -= 1n;
  }
  return parts.map((p) => ({ ...p, amountXlm: stroopsToXlm(p.stroops), stroops: p.stroops.toString() }));
}
module.exports = { xlmToStroops, stroopsToXlm, splitByBps, STROOPS_PER_XLM };
