// Shared helpers for the price database: find prices in text, format them back.
export const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const R = (s) => String.raw`(?:${s})(?:–(?:${s}))?`; // a number or a range "12–18"
const N = `(?:${NUM})`;
// Local-currency amounts by currency code
export const LOCAL = {
  EUR: String.raw`€(?:${N})(?:–€?(?:${N}))?`,
  JPY: String.raw`¥(?:${N})(?:–¥?(?:${N}))?`,
  INR: String.raw`₹(?:${N})(?:–₹?(?:${N}))?`,
  EGP: String.raw`EGP ?(?:${N})(?:–(?:${N}))?`,
  MXN: String.raw`(?:${N})(?:–(?:${N}))? pesos`,
  AED: String.raw`(?:${N})(?:–(?:${N}))? (?:AED|dirhams)`,
  IDR: String.raw`(?:${N})(?:–(?:${N}))? rupiah`,
  RON: String.raw`(?:${N})(?:–(?:${N}))? lei`,
  NPR: String.raw`NPR ?(?:${N})(?:–(?:${N}))?`,
  KHR: String.raw`(?:${N})(?:–(?:${N}))? riel`,
  THB: String.raw`(?:${N})(?:–(?:${N}))? baht`,
  VND: String.raw`(?:${N})(?:–(?:${N}))? dong`,
  GBP: String.raw`£(?:${N})(?:–£?(?:${N}))?`,
  CAD: String.raw`CAD ?(?:${N})(?:–(?:${N}))?`,
  NOK: String.raw`NOK ?(?:${N})(?:–(?:${N}))?`,
  USD: String.raw`(?!)`, // dollar-only pages: no local amounts
};
export const USD = String.raw`(?:US)?\$(?:${N})(?:–\$?(?:${N}))?`;
const SOFT = String.raw`(?:about |around |roughly |approx\. |approximately |under |over |from )?`;

export function amountRegex(cur) {
  const L = LOCAL[cur], U = USD;
  // order matters: pairs first, then single amounts
  return new RegExp(
    String.raw`(?<lu>(?:${L})\s\(${SOFT}(?:${U})\))|(?<ul>(?:${U})\s\(${SOFT}(?:${L})\))|(?<l>${L})|(?<u>${U})`, 'g');
}
const numRe = new RegExp(NUM, 'g');
export const parseNums = (s) => [...s.matchAll(numRe)].map((m) => ({ v: Number(m[0].replace(/,/g, '')), dec: (m[0].split('.')[1] || '').length, comma: m[0].includes(',') }));

// Turn "€15 ($17)" into a template with numbered slots and the values.
export function templateOf(text, kind) {
  // slots in order of appearance; for pairs we know which numbers are local vs usd
  const parts = []; let tpl = ''; let last = 0; let i = 0;
  const usdStart = (() => {
    if (kind === 'lu') return text.indexOf('$') >= 0 ? text.search(/(US)?\$/) : Infinity;
    if (kind === 'ul') return 0; return kind === 'u' ? 0 : Infinity;
  })();
  const localStart = kind === 'ul' ? text.indexOf('(') : kind === 'lu' ? 0 : kind === 'l' ? 0 : Infinity;
  for (const m of text.matchAll(numRe)) {
    const isUsd = kind === 'u' || (kind === 'lu' && m.index > usdStart) || (kind === 'ul' && m.index < localStart);
    tpl += text.slice(last, m.index) + `{${i}}`; last = m.index + m[0].length;
    parts.push({ side: isUsd ? 'usd' : 'local', v: Number(m[0].replace(/,/g, '')), dec: (m[0].split('.')[1] || '').length, comma: m[0].includes(',') });
    i++;
  }
  tpl += text.slice(last);
  return { tpl, parts };
}
export function fmtNum(v, dec, comma) {
  const s = dec ? v.toFixed(dec) : String(Math.round(v));
  if (!comma && !(v >= 10000)) return s;
  const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : '');
}
export function render(item) {
  return item.tpl.replace(/\{(\d+)\}/g, (_, k) => { const p = item.parts[+k]; return fmtNum(p.v, p.dec, p.comma); });
}
