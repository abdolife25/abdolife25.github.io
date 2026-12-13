// Monthly exchange rates for the price database. ECB reference rates (via Frankfurter) for EUR, JPY,
// INR, MXN, IDR, RON, THB, GBP, CAD and NOK; open.er-api.com for the Egyptian pound, Nepalese rupee, Cambodian riel and Vietnamese dong; the dirham is pegged at 3.6725 per dollar.
// Writes src/data/prices/_rates.json as dollars per one unit of local currency.
import fs from 'node:fs';
const OUT = 'src/data/prices/_rates.json';
const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': 'voyagelo-prices' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const usdPer = {}, source = {};
const ecb = await get('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,JPY,INR,MXN,IDR,RON,THB,GBP,CAD,NOK');
for (const [c, perUsd] of Object.entries(ecb.rates)) { usdPer[c] = 1 / perUsd; source[c] = 'ECB'; }
const ecbDate = ecb.date;
try {
  const er = await get('https://open.er-api.com/v6/latest/USD');
  if (er.result === 'success') for (const c of ['EGP', 'NPR', 'KHR', 'VND']) if (er.rates[c]) { usdPer[c] = 1 / er.rates[c]; source[c] = 'market'; }
} catch (e) { console.warn('EGP rate not available:', e.message); }
usdPer.AED = 1 / 3.6725; source.AED = 'peg';
const out = { date: ecbDate, fetched: new Date().toISOString(), usdPer, source };
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log('rates', ecbDate, Object.fromEntries(Object.entries(usdPer).map(([c, v]) => [c, +(1 / v).toFixed(4)])));
