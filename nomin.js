// Nomin（ノミン）：アプリを開いたときの短い映像（世界へ飛び込む）と、
// 図書館の本を借りたままのときに現れる「おまわりさん」の映像、そしてホーム画面へのインストール。
// 映像は動画ファイルではなく、その場で描く（軽く、すぐ始まる）。

const DPR = Math.min(2, window.devicePixelRatio || 1);
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const SERIF = `'Shippori Mincho B1', 'Hiragino Mincho ProN', serif`;
const SANS = `'BIZ UDPGothic', system-ui, sans-serif`;

const css = document.createElement('style');
css.textContent = `#nFilm{position:fixed;inset:0;z-index:10000;background:#000;touch-action:none}#nFilm canvas{position:absolute;inset:0;width:100%;height:100%}
#nFilm .skip{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom,0px) + 18px);padding:10px 16px;border-radius:20px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.35);color:#fff;font:600 14px ${SANS};letter-spacing:.06em}
#nFilm .acts{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translateX(-50%);display:flex;gap:10px;opacity:0;transition:opacity .5s}
#nFilm .acts.on{opacity:1}#nFilm .acts button{min-height:48px;padding:10px 20px;white-space:nowrap;border-radius:24px;border:0;font:800 16px ${SANS}}
#nFilm .acts .ok{background:#f2c84b;color:#1b1406}#nFilm .acts .later{background:rgba(255,255,255,.16);color:#fff}
#nFilm.out{opacity:0;transition:opacity .7s}
#nInstall{display:none;margin:12px auto 0;min-height:44px;padding:8px 18px;border-radius:22px;border:1px solid rgba(240,220,170,.6);background:rgba(20,18,16,.6);color:#f2e6c8;font:700 14px ${SANS}}
html.film body::after{content:'';position:fixed;inset:0;background:#000;z-index:9998}`;
document.head.append(css);

function film(draw, { dur, loop = false, skip = '映像をとばす ›', acts = null }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.id = 'nFilm';
    const cv = document.createElement('canvas'); wrap.append(cv);
    const sk = document.createElement('button'); sk.className = 'skip'; sk.type = 'button'; sk.textContent = skip; wrap.append(sk);
    let actBox = null;
    if (acts) { actBox = document.createElement('div'); actBox.className = 'acts'; acts.forEach(([label, cls, val]) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.onclick = (e) => { e.stopPropagation(); end(val); }; actBox.append(b); }); wrap.append(actBox); sk.style.display = 'none'; }
    document.body.append(wrap); document.documentElement.classList.remove('film');
    const g = cv.getContext('2d');
    let W = 0, H = 0;
    const size = () => { W = cv.width = Math.round(innerWidth * DPR); H = cv.height = Math.round(innerHeight * DPR); };
    size(); addEventListener('resize', size);
    const t0 = performance.now(); let done = false, raf = 0;
    function end(v) { if (done) return; done = true; cancelAnimationFrame(raf); removeEventListener('resize', size); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 700); resolve(v); }
    sk.onclick = (e) => { e.stopPropagation(); end('skip'); };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function frame(now) {
      let t = (now - t0) / 1000; if (reduce && !loop) t = Math.max(t, dur - 1.2);
      draw(g, W, H, t);
      if (actBox && t > (acts.at || 0)) actBox.classList.add('on');
      if (!loop && t >= dur) return end('done');
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  });
}

// ---------------- オープニング：星の流れ → 惑星ノミン → 雲を抜けて → 名前
const STARS = Array.from({ length: 420 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), s: 0.4 + Math.random() * 1.6, c: Math.random() }));
const CLOUDS = Array.from({ length: 46 }, () => ({ a: Math.random() * Math.PI * 2, d: Math.random(), s: 0.6 + Math.random() * 1.2 }));
const LAND = Array.from({ length: 26 }, () => ({ u: Math.random(), v: (Math.random() - 0.5) * 1.6, r: 0.08 + Math.random() * 0.22 }));
function drawIntro(g, W, H, t) {
  const cx = W / 2, cy = H / 2, M = Math.max(W, H), m = Math.min(W, H);
  g.globalAlpha = 1; g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H);
  // 1) 星の流れ（ワープ）
  const warp = clamp(1 - (t - 3.2) / 1.0);
  if (warp > 0) {
    const sp = 0.25 + Math.pow(clamp(t / 2.4), 2) * 2.4;
    g.lineCap = 'round';
    for (const s of STARS) {
      const r0 = ((s.r + t * sp * 0.35 * s.s) % 1);
      const r1 = Math.min(1.2, r0 + 0.012 + sp * 0.05 * r0);
      const x0 = cx + Math.cos(s.a) * r0 * M * 0.75, y0 = cy + Math.sin(s.a) * r0 * M * 0.75;
      const x1 = cx + Math.cos(s.a) * r1 * M * 0.75, y1 = cy + Math.sin(s.a) * r1 * M * 0.75;
      g.strokeStyle = s.c > 0.7 ? `rgba(160,200,255,${0.9 * warp})` : s.c > 0.4 ? `rgba(255,230,190,${0.85 * warp})` : `rgba(255,255,255,${0.9 * warp})`;
      g.lineWidth = (0.6 + r0 * 2.6) * DPR; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    const tagA = clamp((t - 0.5) / 0.5) * clamp((2.3 - t) / 0.4);
    if (tagA > 0) { g.globalAlpha = tagA; g.fillStyle = '#e9e2d0'; g.font = `600 ${Math.round(m * 0.042)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('わたしの記録が、世界になる。', cx, cy + m * 0.3); g.globalAlpha = 1; }
  }
  // 2) 惑星ノミンが近づく
  const pk = clamp((t - 1.9) / 2.3);
  if (pk > 0 && t < 4.9) {
    const R = m * (0.04 + Math.pow(pk, 3) * 1.6);
    const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.45);
    glow.addColorStop(0, 'rgba(120,200,255,.55)'); glow.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.45, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    const sea = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    sea.addColorStop(0, '#4fa6c9'); sea.addColorStop(0.7, '#1d5a86'); sea.addColorStop(1, '#0c2742');
    g.fillStyle = sea; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    for (const l of LAND) {
      const u = ((l.u + t * 0.05) % 1) * 2 - 1; const x = cx + u * R * 1.1, y = cy + l.v * R * 0.6;
      g.fillStyle = l.r > 0.2 ? '#cfb27a' : '#5f9a52'; g.beginPath(); g.ellipse(x, y, l.r * R * (1 - Math.abs(u) * 0.5), l.r * R * 0.6, 0.4, 0, Math.PI * 2); g.fill();
    }
    const shade = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.2, cx, cy, R * 1.05);
    shade.addColorStop(0, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,10,.55)');
    g.fillStyle = shade; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore();
    // 輪（記録の環）
    g.strokeStyle = `rgba(242,200,75,${0.75 * clamp(1.4 - pk)})`; g.lineWidth = Math.max(1, R * 0.03);
    g.beginPath(); g.ellipse(cx, cy, R * 1.7, R * 0.42, -0.32, 0, Math.PI * 2); g.stroke();
  }
  // 3) 雲を抜ける（空の色、城と塔の影）
  const ck = clamp((t - 3.9) / 1.4);
  if (ck > 0) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, `rgba(40,90,170,${ck})`); sky.addColorStop(0.6, `rgba(250,190,140,${ck})`); sky.addColorStop(1, `rgba(255,236,200,${ck})`);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 遠くに城と大図書館のシルエットがせりあがる
    const rise = ease((t - 4.4) / 1.2) * H * 0.34;
    g.fillStyle = `rgba(40,36,60,${ck * 0.85})`;
    const base = H + 4 - rise;
    g.fillRect(0, base + H * 0.12, W, H);
    [[0.18, 0.1, 0.22], [0.27, 0.06, 0.32], [0.5, 0.16, 0.18], [0.5, 0.04, 0.4], [0.72, 0.07, 0.28], [0.82, 0.1, 0.16]].forEach(([x, w, h]) => {
      const X = W * x, Wd = W * w, Hh = H * h; g.fillRect(X - Wd / 2, base + H * 0.12 - Hh, Wd, Hh);
      g.beginPath(); g.moveTo(X - Wd * 0.6, base + H * 0.12 - Hh); g.lineTo(X, base + H * 0.12 - Hh - Hh * 0.45); g.lineTo(X + Wd * 0.6, base + H * 0.12 - Hh); g.fill();
    });
    for (const c of CLOUDS) {
      const d = (c.d + ck * 1.3) % 1.3; const r = d * M * 0.85;
      const x = cx + Math.cos(c.a) * r, y = cy + Math.sin(c.a) * r * 0.8; const s = (30 + d * d * 420) * c.s * DPR;
      g.fillStyle = `rgba(255,255,255,${(1 - d / 1.3) * 0.85 * clamp((5.6 - t) / 0.6)})`; g.beginPath(); g.ellipse(x, y, s, s * 0.55, 0, 0, Math.PI * 2); g.fill();
    }
  }
  // 4) 光って、名前
  const flash = clamp(1 - Math.abs(t - 5.35) / 0.4);
  if (flash > 0) { g.fillStyle = `rgba(255,252,240,${flash})`; g.fillRect(0, 0, W, H); }
  const lk = clamp((t - 5.4) / 0.6);
  if (lk > 0) {
    g.fillStyle = `rgba(13,10,7,${lk * 0.55})`; g.fillRect(0, 0, W, H);
    g.globalAlpha = lk; g.textAlign = 'center'; g.textBaseline = 'middle';
    const sz = Math.round(m * 0.2); g.font = `800 ${sz}px ${SERIF}`;
    const sh = g.createLinearGradient(0, cy - sz / 2, 0, cy + sz / 2); sh.addColorStop(0, '#fff6d8'); sh.addColorStop(1, '#e2b04a');
    g.fillStyle = sh; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24 * DPR;
    g.fillText('Nomin', cx, cy - m * 0.02); g.shadowBlur = 0;
    g.fillStyle = '#f3ead6'; g.font = `600 ${Math.round(m * 0.036)}px ${SERIF}`; g.fillText('ノミン　―　あなたの記録でできた世界', cx, cy + sz * 0.62);
    g.globalAlpha = 1;
  }
}

// ---------------- おまわりさん：本を返しなさい
function drawOfficer(g, x, y, s, t, talk, salute) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // 体（制服）
  g.fillStyle = '#1f2f57'; g.beginPath(); g.moveTo(-120, 260); g.quadraticCurveTo(-130, 90, -70, 70); g.lineTo(70, 70); g.quadraticCurveTo(130, 90, 120, 260); g.fill();
  g.fillStyle = '#e8eef6'; g.beginPath(); g.moveTo(-26, 70); g.lineTo(0, 130); g.lineTo(26, 70); g.fill();
  g.fillStyle = '#16213f'; g.beginPath(); g.moveTo(-8, 84); g.lineTo(8, 84); g.lineTo(12, 170); g.lineTo(0, 184); g.lineTo(-12, 170); g.fill();
  g.fillStyle = '#d9b44a'; g.beginPath(); g.moveTo(-82, 116); g.lineTo(-58, 110); g.lineTo(-56, 140); g.lineTo(-70, 150); g.lineTo(-84, 140); g.fill();
  [100, 140, 180].forEach((yy) => { g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(22, yy, 4.5, 0, Math.PI * 2); g.fill(); });
  // 腕：はじめは笛、のちに指さし、最後は敬礼
  g.strokeStyle = '#1f2f57'; g.lineCap = 'round'; g.lineWidth = 34;
  const pointK = ease((t - 2.2) / 0.5);
  g.beginPath(); g.moveTo(92, 100);
  if (salute) { g.lineTo(120, 40); g.lineTo(52, -38); } else { g.lineTo(130 + 40 * pointK, 40 - 40 * pointK); g.lineTo(70 + 120 * pointK, -10 - 10 * pointK); }
  g.stroke();
  g.fillStyle = '#f0c9a4'; g.beginPath(); const hx = salute ? 48 : 70 + 120 * pointK, hy = salute ? -42 : -10 - 10 * pointK; g.arc(hx, hy, 18, 0, Math.PI * 2); g.fill();
  if (!salute && pointK > 0.5) { g.lineWidth = 9; g.strokeStyle = '#f0c9a4'; g.beginPath(); g.moveTo(hx + 10, hy); g.lineTo(hx + 34, hy - 4); g.stroke(); }
  g.beginPath(); g.lineWidth = 34; g.strokeStyle = '#1f2f57'; g.moveTo(-92, 100); g.lineTo(-104, 210); g.stroke();
  // 首と顔
  g.fillStyle = '#e8bf98'; g.fillRect(-18, 40, 36, 34);
  g.fillStyle = '#f0c9a4'; g.beginPath(); g.ellipse(0, 0, 62, 70, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e0ad86'; g.beginPath(); g.ellipse(-62, 6, 10, 16, 0, 0, Math.PI * 2); g.ellipse(62, 6, 10, 16, 0, 0, Math.PI * 2); g.fill();
  const blink = (t % 3.1) > 2.95;
  g.fillStyle = '#20180f'; [-22, 22].forEach((ex) => { g.beginPath(); g.ellipse(ex, 4, 6, blink ? 1 : 7, 0, 0, Math.PI * 2); g.fill(); });
  g.strokeStyle = '#20180f'; g.lineWidth = 6; g.lineCap = 'round';
  const stern = salute ? 0 : 1;
  g.beginPath(); g.moveTo(-34, -14 - 4 * (1 - stern)); g.lineTo(-10, -8 + 4 * stern); g.moveTo(34, -14 - 4 * (1 - stern)); g.lineTo(10, -8 + 4 * stern); g.stroke();
  g.fillStyle = '#7a2a24';
  if (talk) { const o = 6 + Math.abs(Math.sin(t * 18)) * 12; g.beginPath(); g.ellipse(0, 36, 14, o, 0, 0, Math.PI * 2); g.fill(); }
  else { g.strokeStyle = '#7a2a24'; g.lineWidth = 5; g.beginPath(); salute ? g.arc(0, 30, 14, 0.2, Math.PI - 0.2) : (g.moveTo(-12, 38), g.lineTo(12, 38)); g.stroke(); }
  // 笛（はじめの1秒）
  if (t < 1.3) { g.fillStyle = '#cfd6dd'; g.fillRect(-4, 34, 46, 14); g.beginPath(); g.arc(46, 41, 11, 0, Math.PI * 2); g.fill(); }
  // 帽子
  g.fillStyle = '#1a2850'; g.beginPath(); g.moveTo(-70, -36); g.quadraticCurveTo(-74, -100, 0, -104); g.quadraticCurveTo(74, -100, 70, -36); g.fill();
  g.fillStyle = '#0f1630'; g.beginPath(); g.ellipse(0, -34, 78, 16, 0, 0, Math.PI); g.fill();
  g.fillStyle = '#c9a24a'; g.fillRect(-66, -48, 132, 9);
  g.fillStyle = '#e7c35a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 20; g.lineTo(Math.cos(a) * r, -74 + Math.sin(a) * r); } g.fill();
  g.restore();
}
function bubble(g, x, y, w, h, text, size, color = '#1b1406') {
  g.fillStyle = '#fffdf6'; g.strokeStyle = '#1b1406'; g.lineWidth = 4 * DPR;
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 28 * DPR) : g.rect(x, y, w, h); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x + w * 0.56, y + h - 2); g.lineTo(x + w * 0.62, y + h + 34 * DPR); g.lineTo(x + w * 0.7, y + h - 2); g.fill();
  g.fillStyle = color; g.font = `800 ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2);
}
const daysBetween = (d) => { const m = String(d || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if (!m) return null; const due = new Date(+m[1], +m[2] - 1, +m[3]); const now = new Date(); now.setHours(0, 0, 0, 0); return Math.round((due - now) / 86400000); };
function makePolice(loans) {
  const over = loans.filter((x) => { const d = daysBetween(x.due); return d !== null && d < 0; });
  const lines = [['ピピーッ！', 0, 1.3], ['そこのあなた！', 1.3, 2.4], [over.length ? '期限が過ぎた本があるぞ！' : '借りた本を、まだ返していないね？', 2.4, 4.4], ['図書館の本を返しなさい！', 4.4, 99]];
  return (g, W, H, t) => {
    const m = Math.min(W, H);
    // 図書館のカウンター前（暖色の本棚）
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a2516'); bg.addColorStop(1, '#1d120a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 6; r++) { const y = H * 0.06 + r * H * 0.11; g.fillStyle = '#4e3220'; g.fillRect(0, y + H * 0.085, W, H * 0.012); for (let i = 0; i < 40; i++) { const x = ((i * 97 + r * 41) % 100) / 100 * W; const w = W * (0.008 + ((i * 13) % 7) / 600); const hh = H * (0.06 + ((i * 7 + r) % 5) / 200); g.fillStyle = ['#7a2a24', '#2f4a5a', '#c9a24a', '#2f5a3a', '#6b4a33'][(i + r) % 5]; g.fillRect(x, y + H * 0.085 - hh, w, hh); } }
    g.fillStyle = 'rgba(10,6,3,.45)'; g.fillRect(0, 0, W, H);
    // パトランプの光
    const ph = (t * 2.2) % 2;
    const sideL = g.createRadialGradient(0, H * 0.3, 0, 0, H * 0.3, m * 0.9); sideL.addColorStop(0, `rgba(255,40,40,${ph < 1 ? 0.55 : 0.08})`); sideL.addColorStop(1, 'rgba(255,40,40,0)');
    const sideR = g.createRadialGradient(W, H * 0.3, 0, W, H * 0.3, m * 0.9); sideR.addColorStop(0, `rgba(40,110,255,${ph >= 1 ? 0.55 : 0.08})`); sideR.addColorStop(1, 'rgba(40,110,255,0)');
    g.fillStyle = sideL; g.fillRect(0, 0, W, H); g.fillStyle = sideR; g.fillRect(0, 0, W, H);
    // おまわりさん（下から登場して、ピッと止まる）
    const inK = ease(t / 0.6); const shake = t < 1.3 ? Math.sin(t * 60) * 3 * DPR : 0;
    const port = W <= H; const s = m / (port ? 700 : 620); const ox = W * (port ? 0.5 : 0.33) + shake, oy = H * (port ? 0.3 : 0.5) + (1 - inK) * H * 0.6;
    const line = lines.find(([, a, b]) => t >= a && t < b) || lines[lines.length - 1];
    drawOfficer(g, ox, oy, s, t, t < 5.6, t > 6.2);
    // 吹き出し
    const fs = Math.round(m * (line[0].length > 10 ? 0.052 : 0.07));
    g.font = `800 ${fs}px ${SANS}`; const tw = Math.min(W * 0.92, g.measureText(line[0]).width + 70 * DPR);
    const bx = W > H ? Math.min(W - tw - 20 * DPR, ox + 40 * DPR) : (W - tw) / 2, by = oy - s * 330 - fs * 2.4;
    bubble(g, bx, Math.max(16 * DPR, by), tw, fs * 1.9, line[0], fs, line[0] === '図書館の本を返しなさい！' ? '#b0221a' : '#1b1406');
    // 警告書（借りている本）
    const ck = ease((t - 4.8) / 0.6);
    if (ck > 0) {
      const cw = W > H ? W * 0.4 : W * 0.9, rows = Math.min(4, loans.length), ch = (110 + rows * 66 + 30) * DPR * Math.min(1, m / (700 * DPR) + 0.4);
      const k = ch / ((110 + rows * 66 + 30) * DPR);
      const cx = W > H ? W * 0.55 : (W - cw) / 2, cy = W > H ? H * 0.22 : Math.max(H * 0.52, H - ch - 110 * DPR);
      g.save(); g.translate(0, (1 - ck) * H * 0.4); g.rotate(W > H ? -0.02 : 0);
      g.fillStyle = '#fbf6e9'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 30 * DPR; g.fillRect(cx, cy, cw, ch); g.shadowBlur = 0;
      g.fillStyle = '#b0221a'; g.fillRect(cx, cy, cw, 12 * DPR * k);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#b0221a'; g.font = `800 ${Math.round(34 * DPR * k)}px ${SERIF}`; g.fillText('警 告 書', cx + 24 * DPR * k, cy + 58 * DPR * k);
      g.fillStyle = '#4a3a2a'; g.font = `700 ${Math.round(18 * DPR * k)}px ${SANS}`; g.fillText(`葛飾区立図書館の本　${loans.length}冊　未返却`, cx + 24 * DPR * k, cy + 92 * DPR * k);
      loans.slice(0, rows).forEach((x, i) => {
        const y = cy + (128 + i * 66) * DPR * k; const d = daysBetween(x.due);
        g.fillStyle = '#1b1406'; g.font = `800 ${Math.round(21 * DPR * k)}px ${SANS}`;
        let title = String(x.title || '（題名不明）'); const maxW = cw - 48 * DPR * k; while (g.measureText(title).width > maxW && title.length > 2) title = title.slice(0, -2) + '…';
        g.fillText(title, cx + 24 * DPR * k, y);
        g.fillStyle = d !== null && d < 0 ? '#b0221a' : '#6a5a48'; g.font = `700 ${Math.round(17 * DPR * k)}px ${SANS}`;
        g.fillText(d === null ? `返却期限 ${x.due || '不明'}` : d < 0 ? `返却期限 ${x.due}　${-d}日すぎています` : d === 0 ? `返却期限 ${x.due}　きょうまで` : `返却期限 ${x.due}　あと${d}日`, cx + 24 * DPR * k, y + 28 * DPR * k);
      });
      if (loans.length > rows) { g.fillStyle = '#6a5a48'; g.fillText(`ほか ${loans.length - rows}冊`, cx + 24 * DPR * k, cy + ch - 16 * DPR * k); }
      // はんこ
      if (t > 5.6) { g.save(); g.translate(cx + cw - 56 * DPR * k, cy + 46 * DPR * k); g.rotate(-0.25); g.strokeStyle = 'rgba(176,34,26,.85)'; g.lineWidth = 5 * DPR * k; g.beginPath(); g.arc(0, 0, 32 * DPR * k, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(176,34,26,.85)'; g.font = `800 ${Math.round(20 * DPR * k)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('返却', 0, 0); g.restore(); }
      g.restore();
    }
  };
}

// ---------------- 褒める：「返しに行きます」を選んだら
const CONF = Array.from({ length: 90 }, () => ({ x: Math.random(), d: Math.random(), s: 0.6 + Math.random(), c: ['#f2c84b', '#e24b4b', '#4b8de2', '#5cc47a', '#ffffff'][Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
function makePraise(n) {
  const lines = [['よし！えらい！', 0, 1.5], ['ちゃんと返すあなたは立派だ！', 1.5, 3.2], [n > 1 ? `${n}冊とも、待っている人がいるぞ` : '次に読む人が待っているぞ', 3.2, 4.8], ['ご協力、感謝します！', 4.8, 99]];
  return (g, W, H, t) => {
    const m = Math.min(W, H), port = W <= H;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5a3a1e'); bg.addColorStop(1, '#2a1a0c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const sun = g.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.35, m * 0.9); sun.addColorStop(0, 'rgba(255,230,160,.55)'); sun.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
    // 後光
    g.save(); g.translate(W / 2, H * (port ? 0.42 : 0.5)); g.rotate(t * 0.25);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = 'rgba(255,236,170,.10)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(m * 0.9, -m * 0.07); g.lineTo(m * 0.9, m * 0.07); g.fill(); }
    g.restore();
    const s = m / (port ? 620 : 560), ox = W / 2, oy = H * (port ? 0.42 : 0.5) + (1 - ease(t / 0.5)) * H * 0.4;
    drawOfficer(g, ox, oy, s, t + 10, t < 6, true);
    // 紙ふぶき
    for (const c of CONF) {
      const y = ((c.d + t * 0.22 * c.s) % 1.1) * H - H * 0.05, x = c.x * W + Math.sin(t * 2 + c.r) * 20 * DPR;
      g.save(); g.translate(x, y); g.rotate(t * 3 * c.s + c.r); g.fillStyle = c.c; g.fillRect(-5 * DPR, -3 * DPR, 10 * DPR, 6 * DPR); g.restore();
    }
    // はなまる
    const hk = ease((t - 0.3) / 0.5);
    if (hk > 0) {
      const R = m * 0.11 * (0.6 + 0.4 * hk), hx = port ? W * 0.78 : ox + s * 230, hy = port ? H * 0.68 : oy - s * 40;
      g.save(); g.translate(hx, hy); g.rotate(-0.2); g.globalAlpha = hk; g.strokeStyle = '#e24b4b'; g.lineWidth = 8 * DPR;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75, R * 0.42, 0, Math.PI * 2); g.stroke(); }
      g.beginPath(); g.arc(0, 0, R * 0.5, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e24b4b'; g.font = `800 ${Math.round(R * 0.42)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('えらい', 0, 0); g.restore();
    }
    const line = lines.find(([, a, b]) => t >= a && t < b) || lines[lines.length - 1];
    const fs = Math.round(m * (line[0].length > 10 ? 0.05 : 0.07)); g.font = `800 ${fs}px ${SANS}`;
    const tw = Math.min(W * 0.92, g.measureText(line[0]).width + 70 * DPR);
    bubble(g, (W - tw) / 2, Math.max(16 * DPR, oy - s * 330 - fs * 2.4), tw, fs * 1.9, line[0], fs, '#1b6b3a');
  };
}

// ---------------- 始まり
async function loansNow() {
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 14000);
    const r = await fetch('/api/library', { signal: ctl.signal }); clearTimeout(tm);
    const j = await r.json(); return j && j.ok && Array.isArray(j.loans) ? j.loans : [];
  } catch (_) { return []; }
}
async function start() {
  const pending = loansNow();
  await film(drawIntro, { dur: 7.0 });
  const loans = await Promise.race([pending, new Promise((r) => setTimeout(() => r(null), 6000))]);
  if (loans && loans.length) {
    const v = await film(makePolice(loans), { dur: 9, loop: true, acts: Object.assign([['返しに行きます', 'ok', 'yes'], ['あとで', 'later', 'later']], { at: 6.4 }) });
    if (v === 'yes') { try { localStorage.setItem('nomin:promise', new Date().toISOString()); } catch (_) {} await film(makePraise(loans.length), { dur: 6.4, skip: 'とじる ›' }); }
  }
}
document.documentElement.classList.add('film');
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

// ---------------- ホーム画面に入れる（インストール）
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
let deferred = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferred = e;
  const host = document.querySelector('#intro .in'); if (!host) return;
  let b = document.getElementById('nInstall');
  if (!b) { b = document.createElement('button'); b.id = 'nInstall'; b.type = 'button'; b.textContent = 'Nominをホーム画面に入れる'; host.append(b); b.onclick = async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (_) {} deferred = null; b.style.display = 'none'; }; }
  b.style.display = 'block';
});
addEventListener('appinstalled', () => { const b = document.getElementById('nInstall'); if (b) b.style.display = 'none'; });
