// Pin renderer: node scripts/pins/render.mjs scripts/pins/today.json
// Each entry: {id, type:"static"|"motion", photo, pos?, kicker, title, number, sub, chips?[[label,value]], cta, color?}
// Output: pins-out/<id>.jpg (static, 1000x1500) or pins-out/<id>.mp4 (motion, 720x1080, 8 s).
// Needs: npm i --no-save playwright ; Chromium from /opt/pw-browsers or `npx playwright install chromium`; ffmpeg for motion.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const { chromium } = await import('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const FONT = `file://${ROOT}/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2`;
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;');
function page(p, W, H, motion) {
  const k = W / 1000; // scale
  const img = `file://${ROOT}/public/images/${p.photo}`;
  const chips = (p.chips || []).map(([a,b]) => `<span class=chip>${esc(a)} <b>${esc(b)}</b></span>`).join('');
  return `<html><head><meta charset=utf-8><style>
@font-face{font-family:B;src:url('${FONT}') format('woff2');font-weight:200 800}
*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:B;background:#000}
#bg{position:absolute;inset:${motion?'-6%':'0'};background:url('${img}') ${p.pos||'center'}/${p.size||'cover'} no-repeat}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.55) 60%,rgba(0,0,0,.86) 88%)}
.box{position:absolute;left:${64*k}px;right:${64*k}px;bottom:${150*k}px;color:#fff}
#kick{display:inline-block;background:${p.color||'#c8102e'};padding:${14*k}px ${26*k}px;font-size:${38*k}px;font-weight:700;border-radius:${8*k}px;margin-bottom:${26*k}px}
h1{font-size:${104*k}px;line-height:1.02;font-weight:800;letter-spacing:-1px}#num{color:#ffd54a;display:inline-block;transform-origin:left center}
p{font-size:${40*k}px;line-height:1.3;margin-top:${24*k}px;font-weight:500}
#chips{display:flex;flex-wrap:wrap;gap:${12*k}px;margin-top:${28*k}px}
.chip{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);padding:${11*k}px ${20*k}px;border-radius:${40*k}px;font-size:${33*k}px;font-weight:600}.chip b{color:#ffd54a}
#cta{display:inline-block;margin-top:${36*k}px;background:#ffd54a;color:#111;font-size:${40*k}px;font-weight:800;padding:${20*k}px ${36*k}px;border-radius:${60*k}px}
.brand{position:absolute;left:0;right:0;bottom:0;height:${96*k}px;background:#0d1b2a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:${40*k}px;font-weight:700;letter-spacing:1px}
</style></head><body><div id=bg></div><div class=shade></div><div class=box><div id=kick>${esc(p.kicker)}</div>
<h1 id=h>${esc(p.title)}<br><span id=num>${esc(p.number)}</span></h1>${p.sub?`<p id=sub>${esc(p.sub)}</p>`:''}<div id=chips>${chips}</div><div id=cta>${esc(p.cta)} →</div></div><div class=brand>voyagelo.com</div>
<script>
const E=x=>1-Math.pow(1-Math.min(Math.max(x,0),1),3),S=(t,a,b)=>E((t-a)/(b-a));
const NUM=${JSON.stringify(p.number)};const m=NUM.match(/^(\\D*)([\\d,]+)(.*)$/);
function render(t){const q=id=>document.getElementById(id);
 q('bg').style.transform='scale('+(1.04+0.08*t/8)+') translate('+(-1.2*t/8)+'%,'+(-1.5*t/8)+'%)';
 const k=S(t,.2,.8);q('kick').style.opacity=k;q('kick').style.transform='translateX('+((1-k)*-60)+'px)';
 const h=S(t,.5,1.2);q('h').style.opacity=h;q('h').style.transform='translateY('+((1-h)*40)+'px)';
 const c=S(t,1.1,2.6);if(m){const v=Math.round(+m[2].replace(/,/g,'')*c);q('num').textContent=m[1]+v.toLocaleString('en-US')+m[3];}
 q('num').style.transform='scale('+(t>2.6&&t<3.2?1+0.12*Math.sin((t-2.6)/.6*Math.PI):1)+')';
 if(q('sub')){const s=S(t,2.7,3.3);q('sub').style.opacity=s;}
 [...document.querySelectorAll('.chip')].forEach((el,i)=>{const p=S(t,3+i*.25,3.5+i*.25);el.style.opacity=p;el.style.transform='translateY('+((1-p)*30)+'px)'});
 const ct=S(t,4.6,5.2);q('cta').style.opacity=ct;q('cta').style.transform='translateY('+((1-ct)*20)+'px) scale('+(t>5.6?1+0.05*Math.sin((t-5.6)*Math.PI*1.6):1)+')';}
${motion?'render(0)':''}
</script></body></html>`;
}
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = path.join(ROOT, 'pins-out'); fs.mkdirSync(out, { recursive: true });
const pw = '/opt/pw-browsers'; let exe;
if (fs.existsSync(pw)) { const d = fs.readdirSync(pw).find(x => x.startsWith('chromium-')); if (d) exe = `${pw}/${d}/chrome-linux64/chrome`; }
const b = await chromium.launch(exe ? { executablePath: exe } : {});
for (const p of list) {
  const motion = p.type === 'motion'; const [W, H] = motion ? [720, 1080] : [1000, 1500];
  const f = path.join(out, `_${p.id}.html`); fs.writeFileSync(f, page(p, W, H, motion));
  const pg = await b.newPage({ viewport: { width: W, height: H } }); await pg.goto('file://' + f); await pg.waitForTimeout(500);
  if (!motion) { await pg.screenshot({ path: path.join(out, p.id + '.jpg'), type: 'jpeg', quality: 85 }); }
  else { const fr = path.join(out, '_f_' + p.id); fs.mkdirSync(fr, { recursive: true });
    for (let i = 0; i < 240; i++) { await pg.evaluate(t => render(t), i / 30); await pg.screenshot({ path: `${fr}/${String(i).padStart(4,'0')}.jpg`, type: 'jpeg', quality: 88 }); }
    execFileSync('ffmpeg', ['-loglevel','error','-y','-framerate','30','-i',`${fr}/%04d.jpg`,'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart', path.join(out, p.id + '.mp4')]);
    fs.rmSync(fr, { recursive: true }); }
  fs.rmSync(f); await pg.close(); console.log('rendered', p.id);
}
await b.close();
