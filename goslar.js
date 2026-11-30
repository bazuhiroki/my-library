// 記録の街ゴスラー：ドイツ・ハルツ山地のふもとの古い鉱山の町をまねた区画（入ったときに読み込む）。
// 木組みの家ひとつが Notion のデータベースひとつ。記録が多いほど階が高く、今月ふえたぶんだけ夜に窓がともる。
// マルクト広場（鷲の噴水・カイザーヴォルト・市庁舎・仕掛け時計）、二つの塔のマルクト教会、皇帝居城（カイザープファルツ）、ラメルスベルク山。
import * as THREE from 'three';
import { LOOK, fmtN, canvasTex, fachwerkTex, slateTex, TRACK_X } from './town.js';

const MINCHO = `'Shippori Mincho B1', 'Hiragino Mincho ProN', serif`;
const ORDER = ['books', 'prize', 'wish', 'manga', 'notes', 'papers', 'movies', 'videos', 'photos', 'mags', 'run', 'weight', 'places', 'tasks', 'logs', 'journal', 'mind'];
const SQ = { x0: 104, x1: 156, z0: 430, z1: 472, cx: 130, cz: 451 };

export function createGoslar({ scene, colliders, world, town }) {
  const root = new THREE.Group(); scene.add(root);
  const addCol = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const flat = (w, d, mat, x, y, z) => { const m = add(new THREE.PlaneGeometry(w, d), mat, x, y, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
  const pickables = [];

  // ---------------- 地面と道
  const cob = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#857b6c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const g = 100 + Math.random() * 50; c.fillStyle = `rgb(${g},${g - 8},${g - 20})`; c.beginPath(); c.ellipse(x * 16 + (y % 2) * 8 + 8, y * 16 + 8, 7, 6.5, 0, 0, Math.PI * 2); c.fill(); } });
  cob.wrapS = cob.wrapT = THREE.RepeatWrapping;
  const cobM = (rx, ry) => { const t = cob.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return std({ map: t, roughness: 0.95 }); };
  flat(220, 170, std({ color: 0x5f8a44, roughness: 1 }), 135, 0.008, 458);
  flat(68, 10, cobM(17, 2.5), 84, 0.014, 400);
  flat(9, 36, cobM(2.2, 9), 114, 0.014, 413);
  flat(SQ.x1 - SQ.x0 + 4, SQ.z1 - SQ.z0 + 4, cobM(14, 11), SQ.cx, 0.016, SQ.cz);
  flat(66, 62, std({ color: 0x79a356, roughness: 1 }), 198, 0.012, 470);
  flat(5, 34, cobM(1.2, 8), 168, 0.014, 452).rotation.z = Math.PI / 2;
  [{ x0: 46.5, x1: 60, z0: 384, z1: 414 }, { x0: 50, x1: 119, z0: 395, z1: 405 }, { x0: 109, x1: 119, z0: 395, z1: 432 }, { x0: SQ.x0, x1: SQ.x1 + 2, z0: SQ.z0 - 2, z1: SQ.z1 + 2 }, { x0: 156, x1: 232, z0: 438, z1: 476 }].forEach((r) => world.addWalk(r));

  // ---------------- ゴスラー駅
  const platM = std({ color: 0xa79d8c, roughness: 0.95 });
  add(new THREE.BoxGeometry(4, 0.5, 30), platM, 48.6, 0.25, 399);
  const fwBase = new THREE.MeshStandardMaterial({ map: fachwerkTex('#efe3c9', '#3b2618', false, '#ffd890', 3), roughness: 0.9 });
  const slate = slateTex(); slate.repeat.set(3, 2); const roofM = std({ map: slate, roughness: 0.7 });
  const gableGeo = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  add(new THREE.BoxGeometry(8, 6.4, 10), fwBase, 55, 3.2, 383);
  add(gableGeo(9, 4.6, 11), roofM, 55, 6.4, 383);
  addCol(51, 59, 378, 388);
  const stSign = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1e2430'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#1e2430'; c.font = '800 88px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GOSLAR', w / 2, 70); c.font = `700 34px ${MINCHO}`; c.fillText('ゴスラー（記録の街）', w / 2, 130); });
  const ss = add(new THREE.PlaneGeometry(5, 0.8), new THREE.MeshBasicMaterial({ map: stSign }), 50.95, 4.6, 383); ss.rotation.y = -Math.PI / 2; ss.castShadow = false;

  // ---------------- 木組みの家（データベースひとつにつき一軒）
  const PLASTER = ['#f1e8d4', '#eadcbf', '#e9d4c4', '#dfe3d6', '#f2e2b6'];
  const WOOD = ['#3b2618', '#4a2c1a', '#2e2a26', '#5a3220'];
  const mats = {}; const glowMats = [];
  function facadeMat(i, lit, glow) {
    const key = i + (lit ? 'L' + glow : 'D');
    if (mats[key]) return mats[key];
    const m = new THREE.MeshStandardMaterial({ map: fachwerkTex(PLASTER[i % PLASTER.length], WOOD[i % WOOD.length], false, glow, i), roughness: 0.9 });
    if (lit) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = fachwerkTex('#000', '#000', true, glow, i); m.emissiveIntensity = 0; glowMats.push(m); }
    return (mats[key] = m);
  }
  const stoneM = std({ color: 0xb8ab94, roughness: 0.95 });
  const doorCols = [0x2f4a5a, 0x6b2a22, 0x2f5a3a, 0x3b2618];
  const lots = [];
  for (let i = 0; i < 5; i++) lots.push({ x: 64 + i * 9, z: 390, face: 0 });
  for (let i = 0; i < 5; i++) lots.push({ x: 64 + i * 9, z: 410, face: Math.PI });
  for (let i = 0; i < 4; i++) lots.push({ x: 100, z: 438 + i * 9, face: Math.PI / 2 });
  lots.push({ x: 124, z: 424, face: 0 }, { x: 131, z: 424, face: 0 });
  for (let i = 0; i < 3; i++) lots.push({ x: 140 + i * 7, z: 476, face: Math.PI });
  const houses = {};
  function buildHouse(lot, i, k) {
    const g = new THREE.Group(); g.position.set(lot.x, 0, lot.z); g.rotation.y = lot.face; root.add(g);
    const w = lot.face === 0 || lot.face === Math.PI ? 6.2 + (i % 3) * 0.3 - (lot.x === 124 || lot.x === 131 ? 0.8 : 0) : 6.4, d = 7;
    lot.w = w; lot.d = d; lot.g = g; lot.k = k; lot.i = i;
    const rot = Math.abs(Math.sin(lot.face)) > 0.5;
    const hw = (rot ? d : w) / 2 + 0.6, hd = (rot ? w : d) / 2 + 0.6;
    addCol(lot.x - hw, lot.x + hw, lot.z - hd, lot.z + hd);
    return lot;
  }
  function shapeHouse(lot, d) {
    const g = lot.g; while (g.children.length) g.remove(g.children[0]);
    for (let i = pickables.length - 1; i >= 0; i--) if (pickables[i].userData.lot === lot) pickables.splice(i, 1);
    const look = LOOK[lot.k] || { name: '民家', glow: '#ffd890' };
    const count = d ? d.count || 0 : 0, month = d ? d.month || 0 : 0;
    const floors = lot.k ? Math.max(1, Math.min(5, 1 + Math.round(Math.log2(1 + count) / 2.2))) : 1 + (lot.i % 2);
    const litFloors = month > 0 ? Math.min(floors, 1 + Math.floor(Math.log2(1 + month))) : 0;
    const w = lot.w, dd = lot.d;
    // 1階：石積み、扉
    const base = add(new THREE.BoxGeometry(w, 3.1, dd), stoneM, 0, 1.55, 0, g);
    base.userData.lot = lot; pickables.push(base);
    add(new THREE.BoxGeometry(1.3, 2.3, 0.12), std({ color: doorCols[lot.i % 4] }), w * 0.18, 1.15, dd / 2 + 0.02, g);
    add(new THREE.BoxGeometry(1.6, 1.4, 0.1), std({ color: 0x26303a, roughness: 0.3 }), -w * 0.22, 1.7, dd / 2 + 0.02, g);
    // 上の階：木組み、少しずつ張り出す
    let y = 3.1, ww = w, wd = dd;
    for (let f = 0; f < floors; f++) {
      ww += 0.22; wd += 0.22;
      const m = add(new THREE.BoxGeometry(ww, 2.6, wd), facadeMat(lot.i + f, f < litFloors, look.glow), 0, y + 1.3, 0, g);
      m.userData.lot = lot; pickables.push(m);
      add(new THREE.BoxGeometry(ww + 0.06, 0.16, wd + 0.06), std({ color: WOOD[lot.i % 4] }), 0, y, 0, g);
      y += 2.6;
    }
    // 急なスレート屋根（妻側を通りへ向ける）と煙突
    const rh = ww * 0.95;
    const roof = add(gableGeo(ww + 0.5, rh, wd + 0.6), roofM, 0, y, 0, g); roof.userData.lot = lot; pickables.push(roof);
    add(new THREE.BoxGeometry(0.6, 1.8, 0.6), std({ color: 0x7a5a48 }), ww * 0.22, y + rh * 0.55, -wd * 0.2, g);
    // 突き出し看板（記録の名前と数）
    if (lot.k) {
      const t = canvasTex(256, 192, (c, W, H) => {
        c.fillStyle = '#1d1a17'; c.beginPath(); c.roundRect ? c.roundRect(6, 6, W - 12, H - 12, 18) : c.rect(6, 6, W - 12, H - 12); c.fill();
        c.strokeStyle = '#c9a24a'; c.lineWidth = 5; c.stroke();
        c.fillStyle = '#f2dfa0'; c.textAlign = 'center'; c.font = `800 34px ${MINCHO}`; c.fillText(look.name, W / 2, 70);
        c.fillStyle = look.glow; c.font = '700 28px sans-serif'; c.fillText(d ? fmtN(d.count, d.more) + (d.unit || '') : '…', W / 2, 118);
        c.fillStyle = '#b8ae98'; c.font = '600 22px sans-serif'; c.fillText(d && d.month ? '今月 +' + d.month : ' ', W / 2, 156);
      });
      add(new THREE.BoxGeometry(0.08, 0.08, 1.9), std({ color: 0x1a1a1a, metalness: 0.6 }), w / 2 - 0.4, 3.6, dd / 2 + 0.9, g);
      [1, -1].forEach((sd) => {
        const sg = add(new THREE.PlaneGeometry(1.5, 1.12), new THREE.MeshBasicMaterial({ map: t }), w / 2 - 0.4 + sd * 0.01, 2.95, dd / 2 + 1.25, g);
        sg.rotation.y = sd * Math.PI / 2; sg.castShadow = false; sg.userData.lot = lot; pickables.push(sg);
      });
    }
    lot.h = y + rh;
  }
  lots.forEach((lot, i) => { buildHouse(lot, i, ORDER[i] || null); shapeHouse(lot, null); if (ORDER[i]) houses[ORDER[i]] = lot; });

  // ---------------- マルクト広場の噴水（青銅の二段の水盤と、金の鷲）
  const bronze = std({ color: 0x4e5a48, metalness: 0.6, roughness: 0.45 }), gold = std({ color: 0xd4a73a, metalness: 0.85, roughness: 0.25 });
  add(new THREE.CylinderGeometry(3.4, 3.6, 0.8, 8), stoneM, SQ.cx, 0.4, SQ.cz);
  const water = add(new THREE.CylinderGeometry(3.1, 3.1, 0.06, 24), std({ color: 0x3e6f86, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.85 }), SQ.cx, 0.72, SQ.cz); water.castShadow = false;
  add(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 10), bronze, SQ.cx, 1.9, SQ.cz);
  add(new THREE.SphereGeometry(1.7, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bronze, SQ.cx, 2.9, SQ.cz);
  add(new THREE.CylinderGeometry(0.22, 0.28, 1.4, 10), bronze, SQ.cx, 3.6, SQ.cz);
  add(new THREE.SphereGeometry(1.05, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bronze, SQ.cx, 4.4, SQ.cz);
  add(new THREE.CylinderGeometry(0.35, 0.3, 0.5, 10), gold, SQ.cx, 4.65, SQ.cz);
  const eagle = new THREE.Group(); eagle.position.set(SQ.cx, 5.1, SQ.cz); root.add(eagle);
  const eb = add(new THREE.SphereGeometry(0.35, 12, 10), gold, 0, 0.2, 0, eagle); eb.scale.set(0.8, 1.3, 0.7);
  add(new THREE.SphereGeometry(0.17, 10, 8), gold, 0, 0.72, 0.05, eagle);
  [-1, 1].forEach((s) => { const wg = add(new THREE.BoxGeometry(0.9, 0.5, 0.06), gold, s * 0.55, 0.45, 0, eagle); wg.rotation.z = s * 0.5; });
  addCol(SQ.cx - 3.6, SQ.cx + 3.6, SQ.cz - 3.6, SQ.cz + 3.6);
  const drops = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(120 * 3), 3)), new THREE.PointsMaterial({ color: 0xcfe6f2, size: 0.08, transparent: true, opacity: 0.8 }));
  root.add(drops);

  // ---------------- カイザーヴォルト（広場の南。アーケードと赤い壁のギルド会館）
  const kw = new THREE.Group(); kw.position.set(126, 0, 476); root.add(kw);
  const kwTex = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#b4624a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const x = 30 + i * 82; c.fillStyle = '#e8d9b8'; c.fillRect(x - 6, 40, 52, 120); c.fillStyle = '#2a3036'; c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 70); c.arc(x + 20, 70, 20, Math.PI, 0); c.lineTo(x + 40, 150); c.fill(); }
    c.fillStyle = '#d9c39a'; c.fillRect(0, 180, w, 14); c.fillRect(0, 0, w, 12);
    for (let i = 0; i < 8; i++) { const x = 20 + i * 62; c.fillStyle = '#8f4a36'; c.fillRect(x, 200, 34, 46); c.fillStyle = '#d4a73a'; c.beginPath(); c.arc(x + 17, 216, 9, 0, Math.PI * 2); c.fill(); }
  });
  add(new THREE.BoxGeometry(20, 7, 8), std({ map: kwTex }), 0, 7.4, 0, kw);
  add(new THREE.BoxGeometry(20, 3.9, 0.4), std({ color: 0x8f4a36 }), 0, 1.95, 3.7, kw);
  for (let i = 0; i < 6; i++) { const x = -9 + i * 3.6; add(new THREE.BoxGeometry(0.7, 3.9, 0.7), std({ color: 0xc9b48e }), x, 1.95, -3.6, kw); if (i < 5) { const ar = add(new THREE.TorusGeometry(1.45, 0.3, 6, 12, Math.PI), std({ color: 0xc9b48e }), x + 1.8, 3.3, -3.6, kw); ar.castShadow = false; } }
  add(new THREE.BoxGeometry(20.6, 0.4, 8.4), std({ color: 0xc9b48e }), 0, 3.95, 0, kw);
  const kwRoof = add(new THREE.ConeGeometry(11, 7, 4), roofM, 0, 14.4, 0, kw); kwRoof.rotation.y = Math.PI / 4; kwRoof.scale.set(1, 1, 0.42);
  [-6, 0, 6].forEach((x) => { add(new THREE.BoxGeometry(1.4, 1.4, 1.2), fwBase, x, 12.2, -2.6, kw); add(gableGeo(1.8, 1, 1.5), roofM, x, 12.9, -2.6, kw); });
  addCol(116, 136, 472.5, 480);

  // ---------------- 市庁舎（広場の東。ゴシックのアーケード）と仕掛け時計の館
  const rh = new THREE.Group(); rh.position.set(163, 0, 443); rh.rotation.y = -Math.PI / 2; root.add(rh);
  const rhTex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#c8bda8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const x = 26 + i * 70; c.fillStyle = '#2a3036'; c.beginPath(); c.moveTo(x, 220); c.lineTo(x, 70); c.lineTo(x + 18, 36); c.lineTo(x + 36, 70); c.lineTo(x + 36, 220); c.fill(); c.fillStyle = '#c8bda8'; c.fillRect(x + 16, 40, 4, 180); c.fillRect(x, 130, 36, 4); } });
  add(new THREE.BoxGeometry(22, 6.5, 11), std({ map: rhTex }), 0, 7.25, 0, rh);
  for (let i = 0; i < 7; i++) { const x = -10.2 + i * 3.4; add(new THREE.BoxGeometry(0.6, 4, 0.6), std({ color: 0xb9ae98 }), x, 2, 5.2, rh); }
  add(new THREE.BoxGeometry(22, 4, 0.3), std({ color: 0x6d6556 }), 0, 2, -5, rh);
  add(new THREE.BoxGeometry(22.6, 0.5, 11.4), std({ color: 0xb9ae98 }), 0, 4.2, 0, rh);
  add(gableGeo(11.6, 8, 22.8), roofM, 0, 10.5, 0, rh).rotation.y = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.6, 0.8, 2.4, 8), std({ color: 0x4a5a5e }), 0, 19.6, 0, rh);
  add(new THREE.ConeGeometry(0.8, 2.6, 8), roofM, 0, 22, 0, rh);
  addCol(157, 169, 432, 454);
  const popTex = canvasTex(512, 200, () => {}); const popCv = popTex.userData.cv;
  function drawPop() { const c = popCv.getContext('2d'); c.fillStyle = '#1e2a24'; c.fillRect(0, 0, 512, 200); c.strokeStyle = '#d4a73a'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 188); c.textAlign = 'center'; c.fillStyle = '#d4a73a'; c.font = `700 30px ${MINCHO}`; c.fillText('街 の 人 口', 256, 48); c.fillStyle = '#fff6dc'; c.font = '800 70px sans-serif'; c.fillText((town.total || 0).toLocaleString('ja-JP'), 256, 124); c.fillStyle = '#a8d8b8'; c.font = '600 28px sans-serif'; c.fillText('今月 +' + (town.month || 0) + (town.today ? '　きょう +' + town.today : ''), 256, 172); popTex.needsUpdate = true; }
  const pop = add(new THREE.PlaneGeometry(4.4, 1.72), new THREE.MeshBasicMaterial({ map: popTex, toneMapped: false }), 0, 5.4, 5.62, rh); pop.castShadow = false; pop.userData.pop = true; pickables.push(pop);
  // 仕掛け時計（鉱夫たちの人形が回る）
  const gs = new THREE.Group(); gs.position.set(162, 0, 463); gs.rotation.y = -Math.PI / 2; root.add(gs);
  add(new THREE.BoxGeometry(10, 3.2, 8), stoneM, 0, 1.6, 0, gs);
  add(new THREE.BoxGeometry(10.4, 5.6, 8.4), facadeMat(7, false, '#ffd890'), 0, 6, 0, gs);
  add(gableGeo(11, 8, 9), roofM, 0, 8.8, 0, gs).rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(3.4, 2.4, 0.3), std({ color: 0x3b2618 }), 0, 11.6, 4.3, gs);
  const face = add(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xfff6dc }), 0, 13.6, 4.36, gs); face.castShadow = false;
  const clockHand = add(new THREE.BoxGeometry(0.06, 0.7, 0.02), new THREE.MeshBasicMaterial({ color: 0x222222 }), 0, 13.6, 4.4, gs); clockHand.geometry.translate(0, 0.3, 0);
  const carousel = new THREE.Group(); carousel.position.set(0, 10.5, 3.6); gs.add(carousel);
  const fig = [0xc9a24a, 0x7a4f2e, 0x2f4a5a, 0x6b2a22];
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const p = add(new THREE.CylinderGeometry(0.16, 0.22, 0.8, 8), std({ color: fig[i] }), Math.sin(a) * 1.1, 0.4, Math.cos(a) * 1.1, carousel); add(new THREE.SphereGeometry(0.14, 8, 6), std({ color: 0xf0d2b4 }), 0, 0.55, 0, p); add(new THREE.ConeGeometry(0.17, 0.2, 8), std({ color: 0x222222 }), 0, 0.75, 0, p); }
  addCol(158, 166, 458, 468);

  // ---------------- マルクト教会（高さのちがう二つの塔）
  const sand = std({ color: 0xbfa98a, roughness: 0.95 });
  add(new THREE.BoxGeometry(24, 12, 12), sand, 152, 6, 411);
  add(gableGeo(12.6, 7, 24.6), roofM, 152, 12, 411).rotation.y = Math.PI / 2;
  [[136, 405, 30, 'spire'], [136, 417, 34, 'lantern']].forEach(([x, z, h, kind]) => {
    add(new THREE.BoxGeometry(6, h, 6), sand, x, h / 2, z);
    for (let y = 8; y < h - 2; y += 7) add(new THREE.BoxGeometry(0.2, 2.4, 1.2), std({ color: 0x2a3036 }), x - 3.05, y, z);
    if (kind === 'spire') { const s = add(new THREE.ConeGeometry(4.2, 12, 8), roofM, x, h + 6, z); s.rotation.y = Math.PI / 8; }
    else { add(new THREE.ConeGeometry(4.2, 4, 8), roofM, x, h + 2, z); add(new THREE.CylinderGeometry(1.2, 1.4, 3, 8), std({ color: 0x3e4a4e }), x, h + 5, z); add(new THREE.ConeGeometry(1.4, 5, 8), roofM, x, h + 9, z); }
    add(new THREE.SphereGeometry(0.3, 8, 6), gold, x, h + (kind === 'spire' ? 12.3 : 11.6), z);
  });
  addCol(133, 164, 399, 423);

  // ---------------- 皇帝居城（カイザープファルツ）
  const pfTex = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#c9a77c'; c.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = 16 + i * 55, y = 40 + r * 110; c.fillStyle = '#2a3036'; c.beginPath(); c.moveTo(x, y + 70); c.lineTo(x, y + 18); c.arc(x + 18, y + 18, 18, Math.PI, 0); c.lineTo(x + 36, y + 70); c.fill(); c.fillStyle = '#c9a77c'; c.fillRect(x + 16, y + 4, 4, 66); } c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 1); });
  add(new THREE.BoxGeometry(48, 14, 14), std({ map: pfTex }), 198, 7, 486);
  add(new THREE.BoxGeometry(10, 18, 3), std({ color: 0xc4a074 }), 198, 9, 478.6);
  add(gableGeo(10.4, 6, 3.4), roofM, 198, 18, 478.6);
  const pr = add(new THREE.ConeGeometry(27, 7, 4), roofM, 198, 17.5, 486); pr.rotation.y = Math.PI / 4; pr.scale.set(1, 1, 0.4);
  add(new THREE.CylinderGeometry(4, 4, 10, 8), std({ color: 0xc4a074 }), 226, 5, 486);
  add(new THREE.ConeGeometry(4.4, 5, 8), roofM, 226, 12.5, 486);
  [186, 210].forEach((x) => { add(new THREE.BoxGeometry(2.4, 2, 3.6), stoneM, x, 1, 470); const hs = add(new THREE.BoxGeometry(1, 1.6, 2.6), bronze, x, 2.9, 470); hs.rotation.y = 0.2; add(new THREE.SphereGeometry(0.35, 8, 6), bronze, x, 4.1, 470.6); addCol(x - 1.4, x + 1.4, 468, 472); });
  addCol(174, 231, 478, 493);

  // ---------------- ラメルスベルク（鉱山の山）と、森
  const hill = add(new THREE.ConeGeometry(140, 95, 12), std({ color: 0x4f6e3c, roughness: 1, flatShading: true }), 150, 44, 660); hill.castShadow = false;
  add(new THREE.ConeGeometry(90, 60, 10), std({ color: 0x5a7a44, roughness: 1, flatShading: true }), 40, 28, 600).castShadow = false;
  const pineG = new THREE.ConeGeometry(1.6, 5.5, 7); pineG.translate(0, 2.75, 0);
  const pines = new THREE.InstancedMesh(pineG, std({ color: 0x2f4d2c, roughness: 1 }), 220); const pd = new THREE.Object3D();
  for (let i = 0; i < 220; i++) { let x, z; do { x = 30 + Math.random() * 210; z = 505 + Math.random() * 40; } while (x > 170 && x < 232 && z < 500); const s = 0.8 + Math.random() * 0.8; pd.position.set(x, 0, z); pd.scale.set(s, s, s); pd.updateMatrix(); pines.setMatrixAt(i, pd.matrix); }
  root.add(pines);
  add(new THREE.BoxGeometry(6, 9, 6), std({ color: 0x5a3a2a }), 120, 34, 590); // 鉱山の立坑やぐら（山の中腹）

  // ---------------- 広告塔（新しい記録の題名）と街灯
  const lit = canvasTex(1024, 256, () => {}); lit.wrapS = THREE.RepeatWrapping; lit.repeat.x = 0.6;
  function drawLit(d) { const c = lit.userData.cv.getContext('2d'); c.fillStyle = '#efe6cf'; c.fillRect(0, 0, 1024, 256); const items = []; (d && d.dbs || []).forEach((x) => (x.latest || []).forEach((l) => items.push([l.d, (LOOK[x.k] || {}).name || x.name, l.t]))); items.sort((a, b) => (a[0] < b[0] ? 1 : -1)); const cols = ['#9a2420', '#24412f', '#2f4a5a', '#6b4a33']; items.slice(0, 8).forEach((it, i) => { const x = (i % 4) * 256 + 10, y = i < 4 ? 8 : 132; c.fillStyle = cols[i % 4]; c.fillRect(x, y, 236, 116); c.fillStyle = '#f6edd8'; c.font = `800 24px ${MINCHO}`; c.fillText(it[1], x + 12, y + 34); c.font = '600 19px sans-serif'; const t = it[2]; c.fillText(t.slice(0, 11), x + 12, y + 66); c.fillText(t.slice(11, 22), x + 12, y + 92); }); lit.needsUpdate = true; }
  const col = add(new THREE.CylinderGeometry(1.1, 1.1, 3.6, 28, 1, true), new THREE.MeshStandardMaterial({ map: lit, roughness: 0.8 }), 112, 1.8, 462); col.userData.pop = true; pickables.push(col);
  add(new THREE.ConeGeometry(1.35, 0.9, 28), std({ color: 0x24412f }), 112, 4.05, 462);
  addCol(110.8, 113.2, 460.8, 463.2);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x3a3226 }); const pole = std({ color: 0x1f2224, metalness: 0.5, roughness: 0.5 });
  const lampAt = (x, z) => { add(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), pole, x, 1.7, z); add(new THREE.BoxGeometry(0.42, 0.55, 0.42), lampMat, x, 3.6, z); };
  for (let x = 58; x <= 104; x += 11.5) { lampAt(x, 395.6); lampAt(x + 5.5, 404.4); }
  [[106, 432], [154, 432], [106, 470], [150, 470], [168, 446], [168, 458]].forEach(([x, z]) => lampAt(x, z));
  const sqLight = new THREE.PointLight(0xffc880, 0, 46, 1.6); sqLight.position.set(SQ.cx, 9, SQ.cz); root.add(sqLight);

  // ---------------- 住人（今月の記録の数だけ歩く）
  const MAXW = 36;
  const bodyG = new THREE.CylinderGeometry(0.17, 0.22, 0.95, 8); bodyG.translate(0, 0.62, 0);
  const headG = new THREE.SphereGeometry(0.16, 10, 8); headG.translate(0, 1.27, 0);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAXW);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshLambertMaterial({ color: 0xf0d2b4 }), MAXW);
  bodies.castShadow = true; root.add(bodies, heads);
  const ROUTE = [[56, 400], [114, 400], [114, 434], [152, 434], [152, 468], [108, 468], [108, 434], [114, 434], [114, 400]];
  const segs = []; let LEN = 0; for (let i = 0; i < ROUTE.length; i++) { const a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, l]); LEN += l; }
  const onRoute = (s) => { s = ((s % LEN) + LEN) % LEN; for (const [a, b, l] of segs) { if (s <= l) { const t = s / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; } s -= l; } return [ROUTE[0][0], ROUTE[0][1], 0]; };
  const walkers = []; for (let i = 0; i < MAXW; i++) walkers.push({ s: Math.random() * LEN, v: (0.5 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1), off: (Math.random() - 0.5) * 3, ph: Math.random() * 6 });
  let walkerN = 10; const dummy = new THREE.Object3D(); const colr = new THREE.Color();

  // ---------------- きょうの灯籠
  const lanternTex = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.4, 'rgba(255,170,80,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const lanterns = [];

  // ---------------- データが来たら、家を建てなおす
  town.onData((d) => {
    for (const x of d.dbs) { const lot = houses[x.k]; if (lot) shapeHouse(lot, x); }
    drawPop(); drawLit(d);
    const month = d.dbs.reduce((s, x) => s + (x.month || 0), 0);
    walkerN = Math.max(8, Math.min(MAXW, 6 + month));
    const kinds = d.dbs.filter((x) => x.month > 0); let j = 0;
    for (let i = 0; i < MAXW; i++) { const k = kinds.length ? kinds[j++ % kinds.length].k : null; colr.set(k ? (LOOK[k] || {}).glow || '#c8b8a0' : '#c8b8a0').multiplyScalar(0.8); bodies.setColorAt(i, colr); }
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    lanterns.forEach((l) => root.remove(l.s)); lanterns.length = 0;
    for (const x of d.dbs) { const lot = houses[x.k]; if (!lot || !x.today) continue; for (let i = 0; i < Math.min(6, x.today); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(0.9, 0.9, 1); root.add(s); lanterns.push({ s, x: lot.x, z: lot.z, h: lot.h || 8, t: Math.random() * 14, sp: 0.7 + Math.random() * 0.5, sw: Math.random() * 6 }); } }
  });
  drawPop(); drawLit(town.data);

  // ---------------- ふれる
  const ray = new THREE.Raycaster(); ray.far = 34; const center = new THREE.Vector2();
  const hit = (ndc, camera) => { if (camera.position.z < 370) return null; ray.setFromCamera(ndc || center, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? (h.object.userData.pop ? 'pop' : h.object.userData.lot) : null; };

  return {
    hint(camera) {
      const h = hit(null, camera); if (!h) return null;
      if (h === 'pop') return ['記録の街ゴスラー', '　さわると街の記録をひらく'];
      const d = town.data && town.data.dbs.find((x) => x.k === h.k);
      return h.k ? [(LOOK[h.k] || {}).name, d ? `　${fmtN(d.count, d.more)}${d.unit}・今月 +${d.month}` : ''] : ['木組みの家', '　ゴスラーの古い民家'];
    },
    pick(ndc, camera) { const h = hit(ndc, camera); if (!h) return false; if (h === 'pop') { town.openCard(null); return true; } if (h.k) { town.openCard(h.k); return true; } return false; },
    update(dt, time, hour, camera) {
      const night = Math.min(1, Math.max(0, (Math.abs(hour - 12.5) - 5.2) / 1.4));
      glowMats.forEach((m) => (m.emissiveIntensity = 0.1 + night * 1.15));
      lampMat.color.setRGB(0.23 + night * 0.77, 0.2 + night * 0.65, 0.15 + night * 0.35);
      sqLight.intensity = night * 1.6;
      clockHand.rotation.z = -((hour % 12) / 12) * Math.PI * 2;
      // 仕掛け時計：9・12・15・18時の前後に人形が回る
      const near = [9, 12, 15, 18].some((h) => Math.abs(hour - h) < 0.35);
      carousel.rotation.y += dt * (near ? 0.9 : 0);
      eagle.rotation.y = Math.sin(time * 0.2) * 0.05;
      // 噴水の水しぶき
      const pa = drops.geometry.attributes.position;
      for (let i = 0; i < 120; i++) { const t = (time * 0.6 + i / 120) % 1, a = i * 2.4; const r = 1.0 + t * 1.6; pa.setXYZ(i, SQ.cx + Math.cos(a) * r, 4.4 - t * t * 3.6, SQ.cz + Math.sin(a) * r); }
      pa.needsUpdate = true;
      for (let i = 0; i < MAXW; i++) {
        const w = walkers[i];
        if (i >= walkerN) { dummy.position.set(0, -50, 0); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix); heads.setMatrixAt(i, dummy.matrix); continue; }
        w.s += w.v * dt; const [x, z, ang] = onRoute(w.s); const nx = Math.cos(ang), nz = -Math.sin(ang);
        dummy.position.set(x + nx * w.off, Math.abs(Math.sin(time * 6 + w.ph)) * 0.05, z + nz * w.off);
        dummy.rotation.set(0, ang + (w.v < 0 ? Math.PI : 0), 0); dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix); heads.setMatrixAt(i, dummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
      for (const l of lanterns) { l.t += dt * l.sp; if (l.t > 16) l.t = 0; l.s.position.set(l.x + Math.sin(l.t * 0.6 + l.sw) * 1.2, l.h + 1 + l.t * 2.2, l.z + Math.cos(l.t * 0.5 + l.sw) * 1.2); l.s.material.opacity = Math.min(1, l.t * 2) * (1 - l.t / 16) * (0.35 + night * 0.65); }
    },
  };
}
