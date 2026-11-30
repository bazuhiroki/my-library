// 記録の街への汽車：図書館の前庭の東に駅があり、蒸気機関車でゴスラー（記録の街）まで走る。
// 街そのものは goslar.js（遠くの区画・入ったときに読み込む）。ここは駅・線路・汽車・飛行船と、記録のデータ・札（カード）を受け持つ。
import * as THREE from 'three';

export const TRACK_X = 45;
export const MAIN_STOP = 96;     // 機関車の先頭が止まる z（図書館側）
export const GOSLAR_STOP = 412;  // 機関車の先頭が止まる z（ゴスラー側）
export const TOWN_SPAWN = { x: 41.6, z: 98.5, yaw: -0.25, pitch: 0.05 };          // 図書館側のホーム
export const GOSLAR_ARRIVE = { x: 49.2, z: 400, yaw: -Math.PI / 2, pitch: 0.04 }; // ゴスラー側のホーム
export const GOSLAR_SPAWN = { x: 126, z: 462, yaw: 0.35, pitch: 0.1 };            // マルクト広場
const MINCHO = `'Shippori Mincho B1', 'Hiragino Mincho ProN', serif`;
const CACHE = 'town:v1';
export const LOOK = {
  books: { name: '読書の家', glow: '#ffd890' }, prize: { name: '文学賞の家', glow: '#ffcf7a' }, wish: { name: '読みたい本の店', glow: '#ffe6a8' },
  manga: { name: '漫画堂', glow: '#ffd0a0' }, movies: { name: '映画の家', glow: '#ffb86b' }, videos: { name: '動画の家', glow: '#9fd0ff' },
  run: { name: '走者の家', glow: '#b8ffd0' }, weight: { name: '体重計の家', glow: '#fff0c8' }, places: { name: '旅人の宿', glow: '#ffe0a0' },
  photos: { name: '写真館', glow: '#ffffff' }, notes: { name: '思索の家', glow: '#e0c8ff' }, tasks: { name: '工房', glow: '#ffc890' },
  logs: { name: '作業ログの事務所', glow: '#ffe8c0' }, journal: { name: '日誌の家', glow: '#ffe2b0' }, mind: { name: '心の家', glow: '#b8f0ff' },
  papers: { name: '論文の家', glow: '#d0e8ff' }, mags: { name: '雑誌の店', glow: '#ffe0e0' },
};
export const fmtN = (n, more) => (n || 0).toLocaleString('ja-JP') + (more ? '+' : '');

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { cv }; return t;
}
// 木組み（ファッハヴェルク）の壁：白い漆喰に、こげ茶の柱と斜めの筋かい
export function fachwerkTex(plaster = '#efe6d2', wood = '#3b2618', lit = false, glow = '#ffd890', seed = 1) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = lit ? '#000' : plaster; c.fillRect(0, 0, w, h);
    if (!lit) { for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; c.fillRect(Math.random() * w, Math.random() * h, 6, 6); } }
    const beam = (x, y, ww, hh) => { if (!lit) { c.fillStyle = wood; c.fillRect(x, y, ww, hh); } };
    beam(0, 0, w, 14); beam(0, h - 16, w, 16); beam(0, 0, 14, h); beam(w - 14, 0, 14, h);
    [64, 128, 192].forEach((x) => beam(x - 7, 0, 14, h));
    // 窓（3つ）と、窓のあいだの筋かい
    [[18, 46], [146, 46]].forEach(([x0]) => {
      if (lit) return; c.strokeStyle = wood; c.lineWidth = 11; c.beginPath();
      if ((seed + x0) % 3 === 0) { c.moveTo(x0, 30); c.lineTo(x0 + 40, h - 30); c.moveTo(x0 + 40, 30); c.lineTo(x0, h - 30); }
      else { c.moveTo(x0, h - 20); c.lineTo(x0 + 42, 60); } c.stroke();
    });
    [78, 206].forEach((x) => {
      const wx = x - 6, wy = 70, ww = 44, wh = 96;
      if (lit) { c.fillStyle = glow; c.fillRect(wx + 3, wy + 3, ww - 6, wh - 6); return; }
      c.fillStyle = '#26303a'; c.fillRect(wx, wy, ww, wh);
      c.fillStyle = 'rgba(200,220,240,.25)'; c.fillRect(wx + 4, wy + 4, ww / 2 - 6, wh / 2 - 6);
      c.fillStyle = wood; c.fillRect(wx + ww / 2 - 3, wy, 6, wh); c.fillRect(wx, wy + wh / 2 - 3, ww, 6);
      c.fillStyle = '#2f5a3a'; c.fillRect(wx - 14, wy, 12, wh); c.fillRect(wx + ww + 2, wy, 12, wh);
      c.fillStyle = '#7a4f2e'; c.fillRect(wx - 6, wy + wh, ww + 12, 8);
    });
    if (!lit) { c.fillStyle = wood; c.fillRect(0, 34, w, 10); }
  });
}
// スレート（粘板岩）の屋根：ゴスラー名物の、青黒いうろこ
export function slateTex() {
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#2b3138'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) {
      const cx = x * 32 + (y % 2) * 16, cy = y * 16; const g = 40 + Math.random() * 22;
      c.fillStyle = `rgb(${g},${g + 6},${g + 14})`; c.beginPath(); c.ellipse(cx, cy + 10, 15, 11, 0, 0, Math.PI); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function createTown({ scene, colliders, world, player, zones }) {
  const root = new THREE.Group(); scene.add(root);
  const addCol = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- 歩ける場所：前庭の東から小道、そしてホーム
  world.addWalk({ x0: 31.4, x1: 41.4, z0: 46, z1: 70 });
  world.addWalk({ x0: 30, x1: 43.6, z0: 68, z1: 104 });
  const pathM = std({ color: 0xbdb29c, roughness: 0.95 });
  const lane = add(new THREE.PlaneGeometry(10, 24), pathM, 36.4, 0.012, 58); lane.rotation.x = -Math.PI / 2; lane.castShadow = false;
  const platM = std({ color: 0xa79d8c, roughness: 0.95 });
  add(new THREE.BoxGeometry(13.6, 0.5, 36), platM, 36.8, 0.25, 86);
  add(new THREE.BoxGeometry(0.3, 0.52, 36), std({ color: 0xe8e2d0 }), 43.5, 0.27, 86);

  // ---------------- 線路（図書館の駅から、森のふちを通ってゴスラーまで一本でつながる）
  const len = GOSLAR_STOP + 14 - 62, zc = 62 + len / 2;
  const ballast = add(new THREE.BoxGeometry(3.4, 0.18, len), std({ color: 0x6f665c, roughness: 1 }), TRACK_X, 0.09, zc); ballast.castShadow = false;
  const railM = std({ color: 0x8a8f96, metalness: 0.7, roughness: 0.35 });
  [-0.72, 0.72].forEach((dx) => add(new THREE.BoxGeometry(0.1, 0.16, len), railM, TRACK_X + dx, 0.3, zc));
  const SLEEP = Math.floor(len / 0.9);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 0.26), std({ color: 0x4a3626, roughness: 1 }), SLEEP);
  const dm = new THREE.Object3D();
  for (let i = 0; i < SLEEP; i++) { dm.position.set(TRACK_X, 0.2, 62 + i * 0.9); dm.updateMatrix(); sleepers.setMatrixAt(i, dm.matrix); }
  root.add(sleepers);
  addCol(TRACK_X - 1.4, TRACK_X + 1.4, 62, GOSLAR_STOP + 14);
  add(new THREE.BoxGeometry(2.6, 1, 0.5), std({ color: 0x8a2a22 }), TRACK_X, 0.6, 62.2);
  // 森を抜ける信号機
  for (const z of [140, 240, 340]) { add(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), std({ color: 0x2a2a2e }), TRACK_X - 2.2, 2.1, z); add(new THREE.BoxGeometry(0.5, 0.9, 0.3), std({ color: 0x1a1a1e }), TRACK_X - 2.2, 4, z); }

  // ---------------- 駅舎（ゴスラー風の木組み）
  const fw = new THREE.MeshStandardMaterial({ map: fachwerkTex('#f1e8d4'), roughness: 0.9 });
  const slate = slateTex(); slate.repeat.set(3, 2);
  const roofM = std({ map: slate, roughness: 0.7 });
  const stOff = new THREE.Group(); stOff.position.set(34.6, 0.5, 86); root.add(stOff);
  add(new THREE.BoxGeometry(7, 3.2, 10), fw, 0, 1.6, 0, stOff);
  add(new THREE.BoxGeometry(7.4, 3, 10.4), fw, 0, 4.7, 0, stOff);
  const gable = new THREE.Shape(); gable.moveTo(-4, 0); gable.lineTo(4, 0); gable.lineTo(0, 4.2); gable.lineTo(-4, 0);
  const rg = new THREE.ExtrudeGeometry(gable, { depth: 11, bevelEnabled: false }); rg.translate(0, 0, -5.5);
  add(rg, roofM, 0, 6.2, 0, stOff);
  const clock = add(new THREE.CircleGeometry(0.7, 24), new THREE.MeshBasicMaterial({ color: 0xfff6dc }), 3.75, 5, 0, stOff); clock.rotation.y = Math.PI / 2;
  const hand = add(new THREE.BoxGeometry(0.05, 0.55, 0.02), new THREE.MeshBasicMaterial({ color: 0x222222 }), 3.77, 5, 0, stOff); hand.rotation.y = Math.PI / 2; hand.geometry.translate(0, 0.25, 0);
  addCol(30.9, 38.3, 80.8, 91.2);
  const signTex = canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#1e2430'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d6b25a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#f2dfa0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 70px ${MINCHO}`; c.fillText('記録の街ゆき　汽車のりば', w / 2, 80); c.font = '600 36px sans-serif'; c.fillStyle = '#cfc6b0'; c.fillText('ゴスラー（Goslar）まで　汽車にさわると乗れます', w / 2, 146); });
  const sign = add(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }), 40.4, 3.6, 72); sign.castShadow = false;
  [37.6, 43.2].forEach((x) => add(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6), std({ color: 0x2a2a2e }), x, 1.8, 72));

  // ---------------- 蒸気機関車と客車
  const train = new THREE.Group(); scene.add(train);
  const black = std({ color: 0x1b1c1f, metalness: 0.4, roughness: 0.45 }), red = std({ color: 0x9a2420, roughness: 0.6 }), brass = std({ color: 0xc9a24a, metalness: 0.7, roughness: 0.3 });
  const green = std({ color: 0x24412f, roughness: 0.6 }), cream = std({ color: 0xe9dcc0, roughness: 0.7 });
  const tAdd = (geo, mat, x, y, z) => add(geo, mat, x, y, z, train);
  // 機関車（先頭が +z）
  const boiler = tAdd(new THREE.CylinderGeometry(0.95, 0.95, 6.2, 20), black, 0, 1.9, -3.4); boiler.rotation.x = Math.PI / 2;
  tAdd(new THREE.TorusGeometry(0.93, 0.05, 6, 24), brass, 0, 1.9, -0.28);
  tAdd(new THREE.CylinderGeometry(0.28, 0.38, 1.3, 12), black, 0, 3.3, -1.3);
  tAdd(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0, 2.85, -3.4);
  tAdd(new THREE.BoxGeometry(2.4, 2.4, 2.4), black, 0, 2.5, -7.4);
  tAdd(new THREE.BoxGeometry(2.6, 0.18, 2.8), red, 0, 3.8, -7.4);
  tAdd(new THREE.BoxGeometry(2.6, 0.5, 9.4), red, 0, 0.75, -4.3);
  tAdd(new THREE.BoxGeometry(2.4, 0.3, 0.4), red, 0, 0.9, 0.2);
  const lamp = tAdd(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), 0, 3.05, -0.2);
  const wheels = [];
  for (const z of [-1.6, -3.4, -5.2]) for (const x of [-1.05, 1.05]) { const w = tAdd(new THREE.CylinderGeometry(0.72, 0.72, 0.18, 18), red, x, 0.75, z); w.rotation.z = Math.PI / 2; wheels.push(w); }
  // 炭水車と客車2両
  tAdd(new THREE.BoxGeometry(2.4, 1.8, 3.6), black, 0, 1.6, -10.8);
  const car = (z0, label) => {
    tAdd(new THREE.BoxGeometry(2.7, 2.4, 8.4), green, 0, 2.0, z0);
    tAdd(new THREE.BoxGeometry(2.74, 0.7, 7.6), cream, 0, 2.55, z0);
    const r = tAdd(new THREE.CylinderGeometry(1.5, 1.5, 8.6, 18, 1, false, 0, Math.PI), std({ color: 0x3a3a3e }), 0, 3.1, z0); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2; r.scale.set(1, 1, 0.35);
    for (const z of [z0 - 2.8, z0 + 2.8]) for (const x of [-1.05, 1.05]) { const w = tAdd(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14), black, x, 0.5, z); w.rotation.z = Math.PI / 2; wheels.push(w); }
    const t = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#24412f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8d6a0'; c.font = `800 48px ${MINCHO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, w / 2, h / 2); });
    [-1.37, 1.37].forEach((x) => { const p = tAdd(new THREE.PlaneGeometry(4, 0.6), new THREE.MeshBasicMaterial({ map: t }), x * 1.003, 1.3, z0); p.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; });
  };
  car(-17.2, '記録の街ゆき'); car(-26.2, 'GOSLAR');
  const pickTrain = [];
  train.traverse((o) => { if (o.isMesh) pickTrain.push(o); });
  // 煙
  const smokeTex = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(240,240,240,.9)'); g.addColorStop(1, 'rgba(200,200,200,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const puffs = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); puffs.push({ s, t: Math.random() * 3, x: 0, y: 0, z: 0 }); }
  let trainZ = MAIN_STOP, speed = 0;
  const placeTrain = () => { train.position.set(TRACK_X, 0.32, trainZ); };
  placeTrain();

  // ---------------- 飛行船（世界の上をゆっくり回る）
  const ship = new THREE.Group(); scene.add(ship);
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), std({ color: 0xe8e0cc, roughness: 0.6 })); hull.scale.set(9, 2.6, 2.6); ship.add(hull);
  const gond = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 1.1), std({ color: 0x6b4a33 })); gond.position.y = -2.9; ship.add(gond);
  [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([y, z]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 1.6), std({ color: 0xb03a3a })); f.position.set(-8, y * 1.2, z * 1.2); f.rotation.x = z ? Math.PI / 2 : 0; ship.add(f); });
  const bannerCv = document.createElement('canvas'); bannerCv.width = 1024; bannerCv.height = 128; const bannerTex = new THREE.CanvasTexture(bannerCv); bannerTex.encoding = THREE.sRGBEncoding;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide, toneMapped: false })); banner.position.set(-1, -4.6, 0); ship.add(banner);
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3030 })); navL.position.set(0, -3.4, 0.6); ship.add(navL);
  function drawBanner(s) { const c = bannerCv.getContext('2d'); c.fillStyle = '#b03a3a'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#fff6e0'; c.font = `800 60px ${MINCHO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 512, 68); bannerTex.needsUpdate = true; }
  drawBanner('記録の街ゴスラーへは　汽車で');

  // ---------------- データ
  let data = null; const stats = { total: 0, month: 0, today: 0 }; const listeners = [];
  function apply(d) {
    if (!d || !Array.isArray(d.dbs)) return; data = d;
    let total = 0, month = 0, today = 0;
    for (const x of d.dbs) { total += x.count || 0; month += x.month || 0; today += x.today || 0; }
    Object.assign(stats, { total, month, today });
    drawBanner(`記録の街ゴスラー　人口 ${total.toLocaleString('ja-JP')}　今月 +${month}`);
    listeners.forEach((f) => { try { f(d); } catch (_) {} });
  }
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c) apply(c); } catch (_) {}
  function load() { fetch('/api/meter-notion?mode=town').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.dbs) { apply(d); try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (_) {} } }).catch(() => {}); }
  load(); setInterval(load, 30 * 60 * 1000);

  // ---------------- 札（カード）
  const css = document.createElement('style');
  css.textContent = `#townCard{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);transform:translateX(-50%);z-index:30;width:min(420px,92vw);padding:16px 18px;border-radius:16px;background:rgba(20,22,30,.94);color:#f4ead2;font-family:var(--ui,sans-serif);box-shadow:0 10px 40px rgba(0,0,0,.4);display:none}
#townCard.on{display:block}#townCard h3{margin:0 0 4px;font:800 20px ${MINCHO}}#townCard .tc-n{color:#d6b25a;font-size:14px;margin-bottom:10px}#townCard li{font-size:14px;line-height:1.6;list-style:none;border-top:1px solid rgba(255,255,255,.08);padding:4px 0}#townCard ul{margin:0;padding:0}#townCard li small{color:#a89f8e;margin-left:6px}#townCard .x{position:absolute;top:8px;right:10px;background:none;border:0;color:#cbbfa8;font-size:20px}
#townCard .go{display:block;width:100%;margin-top:12px;min-height:46px;border:0;border-radius:12px;background:#d6b25a;color:#1a1410;font-weight:800;font-size:16px}
#rideSkip{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:31;display:none;padding:10px 16px;border-radius:20px;border:1px solid rgba(240,220,170,.6);background:rgba(20,18,16,.75);color:#f2e6c8;font-size:14px}
#rideFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s;z-index:29}
#rideCap{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:30;color:#fff6e0;font:800 clamp(22px,4vw,34px) ${MINCHO};text-shadow:0 2px 12px rgba(0,0,0,.6);opacity:0;transition:opacity 1s;pointer-events:none;text-align:center}`;
  document.head.append(css);
  const card = document.createElement('div'); card.id = 'townCard'; document.body.append(card);
  const skip = document.createElement('button'); skip.id = 'rideSkip'; skip.type = 'button'; skip.textContent = '到着までとばす ▶'; document.body.append(skip);
  const fade = document.createElement('div'); fade.id = 'rideFade'; document.body.append(fade);
  const cap = document.createElement('div'); cap.id = 'rideCap'; document.body.append(cap);
  card.addEventListener('click', (e) => { if (e.target.closest('.x')) card.classList.remove('on'); });
  function openCard(k) {
    const b = k && data ? data.dbs.find((x) => x.k === k) : null;
    card.innerHTML = `<button type='button' class='x' aria-label='閉じる'>×</button><h3></h3><div class='tc-n'></div><ul></ul>`;
    const ul = card.querySelector('ul');
    if (!k) {
      card.querySelector('h3').textContent = '記録の街ゴスラー';
      card.querySelector('.tc-n').textContent = `人口 ${stats.total.toLocaleString('ja-JP')}・今月 +${stats.month}・きょう +${stats.today}`;
      ((data && data.dbs) || []).forEach((x) => { const li = document.createElement('li'); li.textContent = (LOOK[x.k] || {}).name || x.name; const s = document.createElement('small'); s.textContent = `${fmtN(x.count, x.more)}${x.unit}・今月 +${x.month || 0}`; li.append(s); ul.append(li); });
    } else {
      card.querySelector('h3').textContent = (LOOK[k] || {}).name || (b ? b.name : '…');
      card.querySelector('.tc-n').textContent = b ? `${b.name}　${fmtN(b.count, b.more)}${b.unit}・今月 +${b.month}・きょう +${b.today}` : '記録を数えています';
      (b && b.latest ? b.latest : []).forEach((l) => { const li = document.createElement('li'); li.textContent = l.t; const s = document.createElement('small'); s.textContent = l.d.slice(5); li.append(s); ul.append(li); });
      if (!ul.children.length) { const li = document.createElement('li'); li.textContent = b && b.month ? '今月も記録が積み重なっています' : '中身はひみつ。数だけ数えています'; ul.append(li); }
    }
    card.classList.add('on');
  }
  function openTrainCard() {
    const atMain = trainZ < 200;
    card.innerHTML = `<button type='button' class='x' aria-label='閉じる'>×</button><h3></h3><div class='tc-n'></div><button type='button' class='go'></button>`;
    card.querySelector('h3').textContent = atMain ? '汽車　記録の街ゴスラーゆき' : '汽車　My Libraryゆき';
    card.querySelector('.tc-n').textContent = atMain ? `ドイツの古い鉱山の町をまねた、記録の街へ。人口 ${stats.total.toLocaleString('ja-JP')}` : '森をぬけて、図書館の駅へもどります';
    const go = card.querySelector('.go'); go.textContent = atMain ? '乗る' : '帰る';
    go.onclick = () => { card.classList.remove('on'); startRide(atMain ? 1 : -1); };
    card.classList.add('on');
  }

  // ---------------- 汽車の旅（カメラは線路の西側を並んで走る）
  let ride = null;
  function startRide(dir) {
    if (ride) return;
    ride = { dir, t: 0, phase: 'board', from: trainZ, to: dir > 0 ? GOSLAR_STOP : MAIN_STOP };
    fade.style.opacity = '1'; skip.style.display = 'block'; document.body.classList.add('exploring');
  }
  function finishRide() {
    if (!ride) return;
    const r = ride; trainZ = r.to; speed = 0; placeTrain();
    fade.style.opacity = '1';
    setTimeout(() => {
      const p = r.dir > 0 ? GOSLAR_ARRIVE : TOWN_SPAWN;
      player.x = p.x; player.z = p.z; player.yaw = p.yaw; player.pitch = p.pitch; player.eye = 0;
      fade.style.opacity = '0'; skip.style.display = 'none'; document.body.classList.remove('exploring');
      cap.textContent = r.dir > 0 ? 'ようこそ、ゴスラーへ' : 'My Library 駅'; cap.style.opacity = '1'; setTimeout(() => (cap.style.opacity = '0'), 2600);
    }, 650);
    ride = null;
  }
  skip.onclick = (e) => { e.stopPropagation(); if (ride && zones && ride.dir > 0) zones.load('goslar'); finishRide(); };

  // ---------------- ふれる・見る
  const ray = new THREE.Raycaster(); ray.far = 30; const center = new THREE.Vector2();
  const hitTrain = (ndc, camera) => { ray.setFromCamera(ndc || center, camera); const h = ray.intersectObjects([...pickTrain, sign], false)[0]; return !!h; };

  const api = {
    get data() { return data; }, get total() { return stats.total; }, get month() { return stats.month; }, get today() { return stats.today; },
    get riding() { return !!ride; },
    onData(f) { listeners.push(f); if (data) f(data); },
    openCard, closeCard() { card.classList.remove('on'); },
    hint(camera) { if (ride) return null; return hitTrain(null, camera) ? [trainZ < 200 ? '汽車　記録の街ゴスラーゆき' : '汽車　My Libraryゆき', '　さわると乗れます'] : null; },
    pick(ndc, camera) { if (ride) return true; if (hitTrain(ndc, camera)) { openTrainCard(); return true; } return false; },
    update(dt, time, hour, camera) {
      const night = Math.min(1, Math.max(0, (Math.abs(hour - 12.5) - 5.2) / 1.4));
      const a = time * 0.018; ship.position.set(30 + Math.cos(a) * 110, 50 + Math.sin(time * 0.3) * 1.5, 200 + Math.sin(a) * 240);
      ship.rotation.y = -a - Math.PI / 2; navL.material.color.setRGB(Math.sin(time * 4) > 0 ? 1 : 0.25, 0.1, 0.1);
      hand.rotation.x = -((hour % 12) / 12) * Math.PI * 2;
      lamp.material.color.setRGB(1, 0.95, 0.75 + night * 0.25);
      // 旅
      if (ride) {
        ride.t += dt;
        if (ride.phase === 'board' && ride.t > 0.7) { ride.phase = 'run'; ride.t = 0; fade.style.opacity = '0'; cap.textContent = ride.dir > 0 ? '記録の街ゴスラーへ' : 'My Libraryへ'; cap.style.opacity = '1'; setTimeout(() => (cap.style.opacity = '0'), 2400); }
        if (ride.phase === 'run') {
          const D = Math.abs(ride.to - ride.from), T = 6 + D / 26, k = Math.min(1, ride.t / T);
          const s = k * k * (3 - 2 * k);
          const prev = trainZ; trainZ = ride.from + (ride.to - ride.from) * s; speed = (trainZ - prev) / Math.max(dt, 1e-3); placeTrain();
          const ahead = ride.dir > 0 ? 1 : -1;
          player.x = TRACK_X - 6.2; player.z = trainZ - ahead * 7; player.eye = 3.2;
          player.yaw = ride.dir > 0 ? Math.PI + 0.42 : 0.42 * -1; player.pitch = -0.05;
          if (zones && ride.dir > 0 && k > 0.78 && !ride.loaded) { ride.loaded = true; zones.load('goslar'); }
          if (k >= 1) finishRide();
        }
      }
      // 車輪と煙
      const v = Math.abs(speed);
      wheels.forEach((w) => (w.rotation.x += (speed * dt) / 0.7));
      for (const p of puffs) {
        p.t += dt * (0.6 + v * 0.04);
        if (p.t > 3) { p.t = 0; p.x = TRACK_X; p.y = 3.9 + 0.32; p.z = trainZ - 1.3; }
        p.y += dt * (0.8 + v * 0.02); p.z -= dt * speed * 0.6 * (ride ? 1 : 0);
        p.s.position.set(p.x + Math.sin(p.t * 2) * 0.3, p.y, p.z);
        const sc = 0.8 + p.t * 1.1; p.s.scale.set(sc, sc, 1);
        p.s.material.opacity = (1 - p.t / 3) * (ride || Math.sin(time * 0.7) > 0.2 ? 0.55 : 0.18);
      }
    },
  };
  return api;
}
