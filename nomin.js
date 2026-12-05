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

// ---------------- 実写の警官ふたり（鬼塚巡査部長と白石巡査）：本を返しなさい
// 映像は public/cop.mp4（3秒の映像を往復させた6秒）、褒める場面は public/cop-still.jpg。
const media = { v: null, img: null };
function prepMedia() {
  if (media.v) return;
  const v = document.createElement('video'); v.src = '/cop.mp4'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.load(); media.v = v;
  const img = new Image(); img.src = '/cop-still.jpg'; media.img = img;
}
function cover(g, el, W, H, z = 1, fx = 0.5, fy = 0.4) {
  const iw = el.videoWidth || el.naturalWidth, ih = el.videoHeight || el.naturalHeight; if (!iw || !ih) return false;
  const k = Math.max(W / iw, H / ih) * z, dw = iw * k, dh = ih * k;
  g.drawImage(el, (W - dw) * fx, (H - dh) * fy, dw, dh); return true;
}
function grade(g, W, H, warm) {
  const vg = g.createRadialGradient(W / 2, H * 0.4, Math.min(W, H) * 0.3, W / 2, H * 0.45, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (warm) { g.fillStyle = 'rgba(255,190,90,.12)'; g.fillRect(0, 0, W, H); }
}
function subtitle(g, W, H, y, who, text, col) {
  const m = Math.min(W, H), fs = Math.round(m * (text.length > 14 ? 0.05 : 0.062));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${fs}px ${SANS}`; const tw = Math.min(W * 0.94, g.measureText(text).width + 40 * DPR);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect((W - tw) / 2, y - fs * 0.85, tw, fs * 1.7);
  g.lineJoin = 'round'; g.lineWidth = 6 * DPR; g.strokeStyle = '#000'; g.strokeText(text, W / 2, y); g.fillStyle = col || '#fff'; g.fillText(text, W / 2, y);
  if (who) { g.font = `700 ${Math.round(fs * 0.62)}px ${SANS}`; g.lineWidth = 4 * DPR; g.strokeText(who, W / 2, y - fs * 1.3); g.fillStyle = '#ffd86b'; g.fillText(who, W / 2, y - fs * 1.3); }
}
const daysBetween = (d) => { const m = String(d || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if (!m) return null; const due = new Date(+m[1], +m[2] - 1, +m[3]); const now = new Date(); now.setHours(0, 0, 0, 0); return Math.round((due - now) / 86400000); };
function drawCard(g, W, H, t, loans, ck) {
  const m = Math.min(W, H);
  const cw = W > H ? W * 0.4 : W * 0.9, rows = Math.min(4, loans.length), ch = (110 + rows * 66 + 30) * DPR * Math.min(1, m / (700 * DPR) + 0.4);
  const k = ch / ((110 + rows * 66 + 30) * DPR);
  const cx = W > H ? W * 0.55 : (W - cw) / 2, cy = W > H ? H * 0.22 : Math.max(H * 0.52, H - ch - 110 * DPR);
  g.save(); g.translate(0, (1 - ck) * H * 0.4); g.rotate(W > H ? -0.02 : 0);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx + 8 * DPR, cy + 10 * DPR, cw, ch); g.fillStyle = '#fbf6e9'; g.fillRect(cx, cy, cw, ch);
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
  if (t > 5.6) { g.save(); g.translate(cx + cw - 56 * DPR * k, cy + 46 * DPR * k); g.rotate(-0.25); g.strokeStyle = 'rgba(176,34,26,.85)'; g.lineWidth = 5 * DPR * k; g.beginPath(); g.arc(0, 0, 32 * DPR * k, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(176,34,26,.85)'; g.font = `800 ${Math.round(20 * DPR * k)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('返却', 0, 0); g.restore(); }
  g.restore();
}
const ONI = '鬼塚巡査部長', SHIRO = '白石巡査';
function makePolice(loans) {
  prepMedia();
  const over = loans.filter((x) => { const d = daysBetween(x.due); return d !== null && d < 0; });
  const soon = loans.map((x) => daysBetween(x.due)).filter((d) => d !== null && d >= 0).sort((a, b) => a - b)[0];
  const lines = [
    [ONI, 'ピピーッ！ そこのあなた！', 0, 1.4],
    [ONI, '図書館の本、まだ返していないな？', 1.4, 2.9],
    [SHIRO, over.length ? `期限を過ぎた本が${over.length}冊あります` : soon !== undefined ? `返却期限まで、あと${soon}日です` : '借りたままの本がありますね', 2.9, 4.4],
    [ONI, '図書館の本を返しなさい！', 4.4, 99],
  ];
  let started = false;
  return (g, W, H, t) => {
    const v = media.v; if (!started && v) { started = true; try { v.currentTime = 0; } catch (_) {} v.play().catch(() => {}); }
    g.fillStyle = '#120b08'; g.fillRect(0, 0, W, H);
    g.save();
    if (t < 0.7) g.translate(Math.sin(t * 70) * 6 * DPR, Math.cos(t * 55) * 4 * DPR);
    const z = 1.02 + t * 0.012;
    if (!(v && v.readyState >= 2 && cover(g, v, W, H, z))) { if (media.img && media.img.complete) cover(g, media.img, W, H, z); }
    g.restore();
    grade(g, W, H, false);
    const ph = (t * 2.2) % 2, m = Math.min(W, H);
    const sideL = g.createRadialGradient(0, H * 0.3, 0, 0, H * 0.3, m * 0.9); sideL.addColorStop(0, `rgba(255,30,30,${ph < 1 ? 0.5 : 0.06})`); sideL.addColorStop(1, 'rgba(255,30,30,0)');
    const sideR = g.createRadialGradient(W, H * 0.3, 0, W, H * 0.3, m * 0.9); sideR.addColorStop(0, `rgba(40,110,255,${ph >= 1 ? 0.5 : 0.06})`); sideR.addColorStop(1, 'rgba(40,110,255,0)');
    g.fillStyle = sideL; g.fillRect(0, 0, W, H); g.fillStyle = sideR; g.fillRect(0, 0, W, H);
    if (t < 0.25) { g.fillStyle = `rgba(255,255,255,${0.6 * (1 - t / 0.25)})`; g.fillRect(0, 0, W, H); }
    const ck = ease((t - 4.8) / 0.6);
    const [who, text] = lines.find(([, , a, b]) => t >= a && t < b) || lines[lines.length - 1];
    const y = ck > 0.05 && W <= H ? H * 0.1 : H * (W > H ? 0.86 : 0.8);
    subtitle(g, W, H, y, who, text, text === '図書館の本を返しなさい！' ? '#ff5a4a' : '#fff');
    if (ck > 0) drawCard(g, W, H, t, loans, ck);
  };
}

// ---------------- 褒める：「返しに行きます」を選んだら
const CONF = Array.from({ length: 90 }, () => ({ x: Math.random(), d: Math.random(), s: 0.6 + Math.random(), c: ['#f2c84b', '#e24b4b', '#4b8de2', '#5cc47a', '#ffffff'][Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
function makePraise(n) {
  const lines = [[ONI, 'よし！ えらい！', 0, 1.6], [SHIRO, 'ちゃんと返すあなたは、立派です', 1.6, 3.3], [ONI, n > 1 ? `${n}冊とも、次の人が待ってるぞ` : '次に読む人が待ってるぞ', 3.3, 4.9], ['ふたり', 'ご協力、感謝します！', 4.9, 99]];
  if (media.v) media.v.pause();
  return (g, W, H, t) => {
    const m = Math.min(W, H);
    g.fillStyle = '#120b08'; g.fillRect(0, 0, W, H);
    if (media.img && media.img.complete) cover(g, media.img, W, H, 1.04 + t * 0.015, 0.5, 0.35);
    grade(g, W, H, true);
    const sun = g.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, m * 0.9); sun.addColorStop(0, 'rgba(255,230,160,.35)'); sun.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
    for (const c of CONF) {
      const y = ((c.d + t * 0.22 * c.s) % 1.1) * H - H * 0.05, x = c.x * W + Math.sin(t * 2 + c.r) * 20 * DPR;
      g.save(); g.translate(x, y); g.rotate(t * 3 * c.s + c.r); g.fillStyle = c.c; g.fillRect(-5 * DPR, -3 * DPR, 10 * DPR, 6 * DPR); g.restore();
    }
    const hk = ease((t - 0.3) / 0.5);
    if (hk > 0) {
      const R = m * 0.12 * (0.6 + 0.4 * hk), hx = W * (W <= H ? 0.2 : 0.14), hy = H * (W <= H ? 0.64 : 0.6);
      g.save(); g.translate(hx, hy); g.rotate(-0.2); g.globalAlpha = hk; g.fillStyle = 'rgba(255,253,246,.85)'; g.beginPath(); g.arc(0, 0, R * 1.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e24b4b'; g.lineWidth = 8 * DPR;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75, R * 0.42, 0, Math.PI * 2); g.stroke(); }
      g.beginPath(); g.arc(0, 0, R * 0.5, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e24b4b'; g.font = `800 ${Math.round(R * 0.42)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('えらい', 0, 0); g.restore();
    }
    const [who, text] = lines.find(([, , a, b]) => t >= a && t < b) || lines[lines.length - 1];
    subtitle(g, W, H, H * (W > H ? 0.86 : 0.82), who, text, '#fff3c4');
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
  const pending = loansNow(); pending.then((l) => { if (l && l.length) prepMedia(); });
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
