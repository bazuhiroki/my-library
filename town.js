// 記録の街：Notion のデータベースひとつにつき建物ひとつ。記録が多いほど高く、今月ふえたぶんだけ夜に窓がともる。
// きょう記録がふえた建物からは灯籠が昇る。住人は「今月の記録の数」だけ通りを歩き、飛行船が街の人口を知らせて回る。
import * as THREE from 'three';

export const TOWN = { x0: 6, x1: 48, z0: 68, z1: 114, cx: 27, cz: 91 };
export const TOWN_SPAWN = { x: 36.2, z: 72.5, yaw: Math.PI + 0.35, pitch: 0.12 };
const MINCHO = `'Shippori Mincho B1', 'Hiragino Mincho ProN', serif`;
const CACHE = 'town:v1';

// 建物の見た目（データベースごと）
const LOOK = {
  books: { c: 0x8a5a3c, roof: 'spire', glow: '#ffd890' }, prize: { c: 0x6b2a2e, roof: 'dome', glow: '#ffcf7a' },
  wish: { c: 0xc9b48a, roof: 'gable', glow: '#ffe6a8' }, manga: { c: 0xd2643a, roof: 'flat', glow: '#ffd0a0' },
  movies: { c: 0x3b1f2a, roof: 'flat', glow: '#ffb86b' }, videos: { c: 0x2b3550, roof: 'antenna', glow: '#9fd0ff' },
  run: { c: 0x2f6a4a, roof: 'spire', glow: '#b8ffd0' }, weight: { c: 0x8c8a80, roof: 'clock', glow: '#fff0c8' },
  places: { c: 0x5a6e3a, roof: 'gable', glow: '#ffe0a0' }, photos: { c: 0x2a2a30, roof: 'dome', glow: '#ffffff' },
  notes: { c: 0x4a3a5a, roof: 'spire', glow: '#e0c8ff' }, tasks: { c: 0x5a2e22, roof: 'saw', glow: '#ffc890' },
  logs: { c: 0x6a5a48, roof: 'flat', glow: '#ffe8c0' }, journal: { c: 0xa88a6a, roof: 'gable', glow: '#ffe2b0' },
  mind: { c: 0xd8d2c4, roof: 'light', glow: '#b8f0ff' }, papers: { c: 0x3a4a5a, roof: 'dome', glow: '#d0e8ff' },
  mags: { c: 0xb03a3a, roof: 'flat', glow: '#ffe0e0' },
};
const ORDER = ['books', 'prize', 'wish', 'manga', 'notes', 'papers', 'movies', 'videos', 'photos', 'mags', 'run', 'weight', 'places', 'tasks', 'logs', 'journal', 'mind'];

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { cv }; return t;
}
const fmtN = (n, more) => n.toLocaleString('ja-JP') + (more ? '+' : '');

export function createTown({ scene, colliders, world }) {
  const root = new THREE.Group(); scene.add(root);
  const addCol = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- 道と広場（歩いて来られるように、前庭の東から小道をつなぐ）
  world.addWalk({ x0: 31.4, x1: 41.4, z0: 46, z1: 70 });
  world.addWalk({ x0: TOWN.x0, x1: TOWN.x1, z0: TOWN.z0, z1: TOWN.z1 });
  const cobble = std({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9c917e'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = `hsl(36,${10 + Math.random() * 8}%,${44 + Math.random() * 12}%)`; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 32 + 1, 30, 30); } }), roughness: 0.95 });
  cobble.map.wrapS = cobble.map.wrapT = THREE.RepeatWrapping; cobble.map.repeat.set(10, 12);
  const plaza = add(new THREE.PlaneGeometry(TOWN.x1 - TOWN.x0, TOWN.z1 - TOWN.z0), cobble, TOWN.cx, 0.015, TOWN.cz); plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const pathM = std({ color: 0xbdb29c, roughness: 0.95 });
  const lane = add(new THREE.PlaneGeometry(10, 24), pathM, 36.4, 0.012, 58); lane.rotation.x = -Math.PI / 2; lane.castShadow = false;
  const grass = std({ color: 0x5f8f48 });
  [[TOWN.cx - 4.8, TOWN.cz - 7], [TOWN.cx + 4.8, TOWN.cz - 7], [TOWN.cx - 4.8, TOWN.cz + 7], [TOWN.cx + 4.8, TOWN.cz + 7]].forEach(([x, z]) => { const g = add(new THREE.BoxGeometry(4, 0.25, 4), grass, x, 0.12, z); g.castShadow = false; });

  // ---------------- 入口の門
  const gateStone = std({ color: 0xb8ad98 }), gold = std({ color: 0xc9a24a, metalness: 0.6, roughness: 0.35 });
  [32.2, 40.6].forEach((x) => { add(new THREE.BoxGeometry(0.9, 6, 0.9), gateStone, x, 3, 68.4); add(new THREE.SphereGeometry(0.45, 12, 10), gold, x, 6.4, 68.4); addCol(x - 0.5, x + 0.5, 67.9, 68.9); });
  const gateTex = canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#1e2430'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d6b25a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#f2dfa0'; c.font = `800 92px ${MINCHO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('記 録 の 街', w / 2, h / 2 + 4); });
  const gate = add(new THREE.PlaneGeometry(8.4, 1.6), new THREE.MeshBasicMaterial({ map: gateTex, side: THREE.DoubleSide }), 36.4, 5.4, 68.4); gate.castShadow = false;

  // ---------------- 建物の区画（西・東の通り沿いと、南の端）
  const lots = [];
  for (let i = 0; i < 6; i++) lots.push({ x: 11.5, z: 73.5 + i * 6, face: Math.PI / 2 });
  for (let i = 0; i < 6; i++) lots.push({ x: 43, z: 74.5 + i * 6, face: -Math.PI / 2 });
  for (let i = 0; i < 5; i++) lots.push({ x: 15.8 + i * 5.6, z: 110, face: Math.PI });
  const buildings = {}; const pickables = [];
  ORDER.forEach((k, i) => {
    const lot = lots[i]; if (!lot) return;
    const look = LOOK[k];
    const g = new THREE.Group(); g.position.set(lot.x, 0, lot.z); g.rotation.y = lot.face; root.add(g);
    const facade = document.createElement('canvas'); facade.width = 256; facade.height = 512;
    const glow = document.createElement('canvas'); glow.width = 256; glow.height = 512;
    const map = new THREE.CanvasTexture(facade); map.encoding = THREE.sRGBEncoding;
    const emap = new THREE.CanvasTexture(glow); emap.encoding = THREE.sRGBEncoding;
    const mat = std({ color: 0xffffff, map, emissive: 0xffffff, emissiveMap: emap, emissiveIntensity: 0 });
    const roofM = std({ color: new THREE.Color(look.c).multiplyScalar(0.55) });
    const body = add(new THREE.BoxGeometry(4.4, 1, 4.4), mat, 0, 0.5, 0, g);
    const roof = new THREE.Group(); g.add(roof);
    const signTex = canvasTex(512, 160, () => {});
    const sign = add(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }), 0, 3, 2.24, g); sign.castShadow = false;
    const door = add(new THREE.BoxGeometry(1.2, 2, 0.1), std({ color: 0x3a2618 }), 0, 1, 2.22, g);
    // 当たり判定（回転しても 4.4 角なのでそのまま）
    addCol(lot.x - 2.3, lot.x + 2.3, lot.z - 2.3, lot.z + 2.3);
    const b = { k, look, g, body, roof, roofM, sign, signTex, door, facade, glow, map, emap, mat, h: 6, data: null, lanterns: [] };
    body.userData.town = b; sign.userData.town = b; door.userData.town = b; pickables.push(body, sign, door);
    buildings[k] = b;
    shape(b, 6, null);
  });

  function drawFacade(b, floors, lit) {
    const fc = b.facade.getContext('2d'), gc = b.glow.getContext('2d');
    const base = '#' + new THREE.Color(b.look.c).getHexString();
    fc.fillStyle = base; fc.fillRect(0, 0, 256, 512); gc.fillStyle = '#000'; gc.fillRect(0, 0, 256, 512);
    const rows = Math.max(1, floors), cols = 4, rh = 512 / rows;
    // 窓の灯りは、下の階から順に（今月ふえた記録の数だけ）
    let n = lit;
    for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
      const x = 22 + c * 56, y = r * rh + rh * 0.22, w = 36, h = rh * 0.52;
      if (r === rows - 1 && (c === 1 || c === 2)) continue; // 1階の真ん中は扉
      const on = n > 0; if (on) n--;
      fc.fillStyle = on ? '#f6dca0' : 'rgba(30,40,60,.85)'; fc.fillRect(x, y, w, h);
      fc.fillStyle = 'rgba(255,255,255,.12)'; fc.fillRect(x, y, w, 3);
      if (on) { gc.fillStyle = b.look.glow; gc.fillRect(x, y, w, h); }
    }
    for (let r = 1; r < rows; r++) { fc.fillStyle = 'rgba(0,0,0,.18)'; fc.fillRect(0, r * rh - 3, 256, 5); }
    b.map.needsUpdate = true; b.emap.needsUpdate = true;
  }
  function drawSign(b, d) {
    const c = b.signTex.userData.cv.getContext('2d'); c.clearRect(0, 0, 512, 160);
    c.fillStyle = 'rgba(20,22,30,.92)'; c.fillRect(4, 4, 504, 152); c.strokeStyle = b.look.glow; c.lineWidth = 4; c.strokeRect(8, 8, 496, 144);
    c.textAlign = 'center'; c.fillStyle = '#f4ead2'; c.font = `800 44px ${MINCHO}`; c.fillText(d ? d.name : '…', 256, 62);
    c.fillStyle = b.look.glow; c.font = '600 32px sans-serif';
    c.fillText(d ? (d.error ? '記録を読めませんでした' : fmtN(d.count, d.more) + d.unit + (d.month ? '　今月 +' + d.month : '')) : '記録を数えています', 256, 120);
    b.signTex.needsUpdate = true;
  }
  function shape(b, h, d) {
    b.h = h; b.body.scale.y = h; b.body.position.y = h / 2;
    const floors = Math.max(2, Math.round(h / 2.6));
    b.map.repeat.set(1, 1); drawFacade(b, floors, d ? Math.min(floors * 4, d.month * 2 + d.today * 3 + 2) : 2);
    b.sign.position.y = Math.min(h - 0.6, 3.1);
    while (b.roof.children.length) b.roof.remove(b.roof.children[0]);
    const r = b.look.roof, M = b.roofM;
    const put = (geo, y, mat = M) => { const m = new THREE.Mesh(geo, mat); m.position.y = h + y; m.castShadow = true; b.roof.add(m); return m; };
    if (r === 'spire') put(new THREE.ConeGeometry(3.1, 4.5, 4), 2.25).rotation.y = Math.PI / 4;
    else if (r === 'dome') { put(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 20), 0.2); put(new THREE.SphereGeometry(2.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0.4, gold); }
    else if (r === 'gable') { const m = put(new THREE.CylinderGeometry(0.01, 3.2, 2.4, 4, 1), 1.2); m.rotation.y = Math.PI / 4; m.scale.set(1, 1, 0.72); }
    else if (r === 'antenna') { put(new THREE.BoxGeometry(4.6, 0.3, 4.6), 0.15); put(new THREE.CylinderGeometry(0.08, 0.14, 6, 6), 3, gold); b.blink = put(new THREE.SphereGeometry(0.22, 10, 8), 6.1, new THREE.MeshBasicMaterial({ color: 0xff4040 })); }
    else if (r === 'clock') { put(new THREE.BoxGeometry(2.6, 2.6, 2.6), 1.3); const face = put(new THREE.CircleGeometry(0.95, 24), 1.4, new THREE.MeshBasicMaterial({ color: 0xfff6dc })); face.position.z = 1.31; b.hand = put(new THREE.BoxGeometry(0.08, 0.8, 0.02), 1.4, new THREE.MeshBasicMaterial({ color: 0x222222 })); b.hand.position.z = 1.33; b.hand.geometry.translate(0, 0.35, 0); put(new THREE.ConeGeometry(2.1, 2, 4), 3.6).rotation.y = Math.PI / 4; }
    else if (r === 'saw') { for (let i = -1; i <= 1; i++) { const m = put(new THREE.CylinderGeometry(0.01, 1.1, 1.4, 3), 0.7); m.position.x = i * 1.45; m.rotation.x = Math.PI / 2; m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 3.6); } put(new THREE.CylinderGeometry(0.3, 0.38, 3, 10), 1.5, std({ color: 0x5a4a40 })).position.x = 1.4; }
    else if (r === 'light') { put(new THREE.CylinderGeometry(1.2, 1.6, 1.4, 14), 0.7); b.lamp = put(new THREE.SphereGeometry(0.9, 16, 12), 1.9, new THREE.MeshBasicMaterial({ color: 0xc8f4ff })); put(new THREE.ConeGeometry(1.4, 1.2, 14), 3); }
    else { put(new THREE.BoxGeometry(4.7, 0.4, 4.7), 0.2); }
    drawSign(b, d);
  }

  // ---------------- 広場の時計塔と、電光の帯（新しい記録が流れる）
  const towerM = std({ color: 0xd8cdb4 });
  add(new THREE.BoxGeometry(3, 1, 3), towerM, TOWN.cx, 0.5, TOWN.cz);
  add(new THREE.BoxGeometry(2.2, 13, 2.2), towerM, TOWN.cx, 7.5, TOWN.cz);
  add(new THREE.ConeGeometry(1.9, 3.4, 4), std({ color: 0x2c3d6b }), TOWN.cx, 15.7, TOWN.cz).rotation.y = Math.PI / 4;
  addCol(TOWN.cx - 1.7, TOWN.cx + 1.7, TOWN.cz - 1.7, TOWN.cz + 1.7);
  const tickCv = document.createElement('canvas'); tickCv.width = 2048; tickCv.height = 64;
  const tickTex = new THREE.CanvasTexture(tickCv); tickTex.encoding = THREE.sRGBEncoding; tickTex.wrapS = THREE.RepeatWrapping; tickTex.repeat.x = 0.5;
  const ticker = add(new THREE.CylinderGeometry(1.62, 1.62, 0.7, 32, 1, true), new THREE.MeshBasicMaterial({ map: tickTex, toneMapped: false }), TOWN.cx, 10.2, TOWN.cz); ticker.castShadow = false;
  const popCv = document.createElement('canvas'); popCv.width = 512; popCv.height = 256; const popTex = new THREE.CanvasTexture(popCv); popTex.encoding = THREE.sRGBEncoding;
  const pops = [0, 1, 2, 3].map((i) => { const m = add(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: popTex, toneMapped: false }), TOWN.cx + Math.sin(i * Math.PI / 2) * 1.11, 4.6, TOWN.cz + Math.cos(i * Math.PI / 2) * 1.11); m.rotation.y = i * Math.PI / 2; m.castShadow = false; return m; });
  pickables.push(...pops);
  function drawTicker(items) {
    const c = tickCv.getContext('2d'); c.fillStyle = '#0b0d12'; c.fillRect(0, 0, 2048, 64);
    c.font = '600 34px sans-serif'; c.textBaseline = 'middle'; let x = 20;
    const list = items.length ? items : ['記録の街へようこそ'];
    for (let r = 0; r < 3 && x < 2048; r++) for (const s of list) { c.fillStyle = '#ffcf6a'; c.fillText('◆', x, 34); x += 40; c.fillStyle = '#f4f0e6'; c.fillText(s, x, 34); x += c.measureText(s).width + 50; if (x > 2048) break; }
    tickTex.needsUpdate = true;
  }
  function drawPop(total, month, today) {
    const c = popCv.getContext('2d'); c.fillStyle = '#141820'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#d6b25a'; c.lineWidth = 6; c.strokeRect(8, 8, 496, 240);
    c.textAlign = 'center'; c.fillStyle = '#d6b25a'; c.font = `700 34px ${MINCHO}`; c.fillText('街 の 人 口', 256, 56);
    c.fillStyle = '#fff6dc'; c.font = '800 84px sans-serif'; c.fillText(total.toLocaleString('ja-JP'), 256, 146);
    c.fillStyle = '#9fd0b0'; c.font = '600 30px sans-serif'; c.fillText('今月 +' + month + (today ? '　きょう +' + today : ''), 256, 210);
    popTex.needsUpdate = true;
  }
  drawTicker([]); drawPop(0, 0, 0);

  // ---------------- 街灯
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x3a3226 }); const lamps = [];
  const pole = std({ color: 0x2a2a2e, metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 6; i++) for (const x of [21, 33]) {
    const z = 74 + i * 6.6; add(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), pole, x, 1.7, z);
    lamps.push(add(new THREE.SphereGeometry(0.22, 10, 8), lampMat, x, 3.5, z));
  }
  for (let i = 0; i < 4; i++) { const z = 50 + i * 6; add(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), pole, 31.9, 1.7, z); lamps.push(add(new THREE.SphereGeometry(0.22, 10, 8), lampMat, 31.9, 3.5, z)); }
  const townLight = new THREE.PointLight(0xffc880, 0, 40, 1.6); townLight.position.set(TOWN.cx, 8, TOWN.cz); root.add(townLight);

  // ---------------- 住人（今月の記録の数だけ歩く）
  const MAXW = 40;
  const bodyG = new THREE.CylinderGeometry(0.17, 0.22, 0.95, 8); bodyG.translate(0, 0.62, 0);
  const headG = new THREE.SphereGeometry(0.16, 10, 8); headG.translate(0, 1.27, 0);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAXW);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshLambertMaterial({ color: 0xf0d2b4 }), MAXW);
  bodies.castShadow = true; root.add(bodies, heads);
  const ROUTE = [[19, 72], [35, 72], [35, 106], [19, 106]];
  const LEN = ROUTE.reduce((s, p, i) => s + Math.hypot(ROUTE[(i + 1) % 4][0] - p[0], ROUTE[(i + 1) % 4][1] - p[1]), 0);
  const walkers = [];
  for (let i = 0; i < MAXW; i++) walkers.push({ s: Math.random() * LEN, v: (0.5 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1), off: (Math.random() - 0.5) * 3, ph: Math.random() * 6 });
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  function onRoute(s) {
    s = ((s % LEN) + LEN) % LEN;
    for (let i = 0; i < 4; i++) { const a = ROUTE[i], b = ROUTE[(i + 1) % 4]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l) { const t = s / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; } s -= l; }
    return [ROUTE[0][0], ROUTE[0][1], 0];
  }
  let walkerN = 10;
  function paintWalkers(list) {
    const kinds = list.filter((d) => d.month > 0); let j = 0;
    for (let i = 0; i < MAXW; i++) {
      const d = kinds.length ? kinds[j++ % kinds.length] : null;
      col.set(d ? LOOK[d.k].glow : '#c8b8a0').multiplyScalar(0.8); bodies.setColorAt(i, col);
    }
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  }
  paintWalkers([]);

  // ---------------- きょうの灯籠（きょう記録がふえた建物から昇る）
  const lanternTex = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.4, 'rgba(255,170,80,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const lanterns = [];
  function setLanterns(list) {
    lanterns.forEach((l) => root.remove(l.s)); lanterns.length = 0;
    for (const d of list) {
      const b = buildings[d.k]; if (!b || !d.today) continue;
      for (let i = 0; i < Math.min(6, d.today); i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        s.scale.set(0.9, 0.9, 1); root.add(s);
        lanterns.push({ s, x: b.g.position.x, z: b.g.position.z, h: b.h, t: Math.random() * 14, sp: 0.7 + Math.random() * 0.5, sw: Math.random() * 6 });
      }
    }
  }

  // ---------------- 飛行船（世界の上をゆっくり回る）
  const ship = new THREE.Group(); scene.add(ship);
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), std({ color: 0xe8e0cc, roughness: 0.6 })); hull.scale.set(9, 2.6, 2.6); ship.add(hull);
  const gond = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 1.1), std({ color: 0x6b4a33 })); gond.position.y = -2.9; ship.add(gond);
  [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([y, z]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 1.6), std({ color: 0xb03a3a })); f.position.set(-8, y * 1.2, z * 1.2); f.rotation.x = z ? Math.PI / 2 : 0; ship.add(f); });
  const bannerCv = document.createElement('canvas'); bannerCv.width = 1024; bannerCv.height = 128; const bannerTex = new THREE.CanvasTexture(bannerCv); bannerTex.encoding = THREE.sRGBEncoding;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide, toneMapped: false })); banner.position.set(-1, -4.6, 0); ship.add(banner);
  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3030 })); navL.position.set(0, -3.4, 0.6); ship.add(navL);
  function drawBanner(s) { const c = bannerCv.getContext('2d'); c.fillStyle = '#b03a3a'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#fff6e0'; c.font = `800 60px ${MINCHO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 512, 68); bannerTex.needsUpdate = true; }
  drawBanner('記録の街　ようこそ');

  // ---------------- データ
  let data = null; const stats = { total: 0, month: 0, today: 0 };
  function apply(d) {
    if (!d || !Array.isArray(d.dbs)) return; data = d;
    let total = 0, month = 0, today = 0; const items = [];
    for (const x of d.dbs) {
      total += x.count || 0; month += x.month || 0; today += x.today || 0;
      const b = buildings[x.k]; if (b) { b.data = x; shape(b, Math.min(26, 4.5 + 2.3 * Math.log2(1 + (x.count || 0))), x); }
      (x.latest || []).forEach((l) => items.push({ d: l.d, s: x.name + '｜' + l.t }));
    }
    items.sort((a, b) => (a.d < b.d ? 1 : -1));
    const counts = d.dbs.filter((x) => x.today && !(x.latest || []).length).map((x) => `${x.name}にきょう ${x.today}件の記録`);
    drawTicker([...counts, ...items.slice(0, 14).map((i) => i.s)]);
    drawPop(total, month, today);
    walkerN = Math.max(8, Math.min(MAXW, 6 + month));
    paintWalkers(d.dbs); setLanterns(d.dbs);
    const run = d.dbs.find((x) => x.k === 'run'), bk = d.dbs.find((x) => x.k === 'books');
    drawBanner(`記録の街　人口 ${total.toLocaleString('ja-JP')}　今月 +${month}` + (run && run.week ? `　今週の運動 ${run.week}回` : bk && bk.month ? `　今月の本 +${bk.month}` : ''));
    stats.total = total; stats.month = month; stats.today = today;
  }
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c) apply(c); } catch (_) {}
  function load() {
    fetch('/api/meter-notion?mode=town').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.dbs) { apply(d); try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (_) {} } }).catch(() => {});
  }
  load(); setInterval(load, 30 * 60 * 1000);

  // ---------------- 建物をタップすると、その記録の札が開く
  const css = document.createElement('style');
  css.textContent = `#townCard{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);transform:translateX(-50%);z-index:30;width:min(420px,92vw);padding:16px 18px;border-radius:16px;background:rgba(20,22,30,.94);color:#f4ead2;font-family:var(--ui,sans-serif);box-shadow:0 10px 40px rgba(0,0,0,.4);display:none}
#townCard.on{display:block}#townCard h3{margin:0 0 4px;font:800 20px ${MINCHO}}#townCard .tc-n{color:#d6b25a;font-size:14px;margin-bottom:10px}#townCard li{font-size:14px;line-height:1.6;list-style:none;border-top:1px solid rgba(255,255,255,.08);padding:4px 0}#townCard ul{margin:0;padding:0}#townCard li small{color:#a89f8e;margin-left:6px}#townCard button{position:absolute;top:8px;right:10px;background:none;border:0;color:#cbbfa8;font-size:20px}`;
  document.head.append(css);
  const card = document.createElement('div'); card.id = 'townCard'; document.body.append(card);
  card.addEventListener('click', (e) => { if (e.target.closest('button')) card.classList.remove('on'); });
  function openCard(b) {
    const d = b && b.data;
    if (!b) {
      const list = (data && data.dbs) || [];
      card.innerHTML = `<button type='button' aria-label='閉じる'>×</button><h3>記録の街</h3><div class='tc-n'>人口 ${stats.total.toLocaleString('ja-JP')}・今月 +${stats.month}</div><ul>${list.map((x) => `<li>${x.name}<small>${fmtN(x.count || 0, x.more)}${x.unit}・今月 +${x.month || 0}</small></li>`).join('')}</ul>`;
    } else {
      card.innerHTML = `<button type='button' aria-label='閉じる'>×</button><h3></h3><div class='tc-n'></div><ul></ul>`;
      card.querySelector('h3').textContent = d ? d.name : '…';
      card.querySelector('.tc-n').textContent = d ? `${fmtN(d.count, d.more)}${d.unit}・今月 +${d.month}・今週 +${d.week}・きょう +${d.today}` : '記録を数えています';
      const ul = card.querySelector('ul');
      (d && d.latest && d.latest.length ? d.latest : []).forEach((l) => { const li = document.createElement('li'); li.textContent = l.t; const s = document.createElement('small'); s.textContent = l.d.slice(5); li.append(s); ul.append(li); });
      if (!ul.children.length) { const li = document.createElement('li'); li.textContent = d && d.month ? '今月も記録が積み重なっています' : '中身はひみつ。数だけ数えています'; ul.append(li); }
    }
    card.classList.add('on');
  }
  const ray = new THREE.Raycaster(); ray.far = 28; const center = new THREE.Vector2();
  const hit = (ndc, camera) => { if (camera.position.z < 60) return null; ray.setFromCamera(ndc || center, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? (h.object.userData.town || 'pop') : null; };

  // ---------------- 毎フレーム
  let tickT = 0;
  const api = {
    get total() { return stats.total; }, get month() { return stats.month; }, get today() { return stats.today; },
    get data() { return data; },
    building: (k) => buildings[k],
    hint(camera) { const h = hit(null, camera); if (!h) return null; if (h === 'pop') return ['記録の街', '　タップで街の記録をひらく']; const d = h.data; return [d ? d.name : '記録の街', d ? `　${fmtN(d.count, d.more)}${d.unit}・今月 +${d.month}` : '']; },
    pick(ndc, camera) { const h = hit(ndc, camera); if (!h) { card.classList.remove('on'); return false; } openCard(h === 'pop' ? null : h); return true; },
    close() { card.classList.remove('on'); },
    update(dt, time, hour, camera) {
      const night = Math.min(1, Math.max(0, (Math.abs(hour - 12.5) - 5.2) / 1.4));
      // 飛行船はどこからでも見えるように、いつも動かす
      const a = time * 0.018; ship.position.set(14 + Math.cos(a) * 95, 46 + Math.sin(time * 0.3) * 1.5, 18 + Math.sin(a) * 80);
      ship.rotation.y = -a - Math.PI / 2; navL.material.color.setRGB(Math.sin(time * 4) > 0 ? 1 : 0.25, 0.1, 0.1);
      // 街の中は近いときだけ動かす
      const near = !camera || Math.hypot(camera.position.x - TOWN.cx, camera.position.z - TOWN.cz) < 140;
      root.visible = near || camera.position.y > 10;
      if (!near) return;
      tickT += dt; tickTex.offset.x = (time * 0.035) % 1;
      for (const k in buildings) { const b = buildings[k]; b.mat.emissiveIntensity = 0.15 + night * 1.1; if (b.blink) b.blink.visible = Math.sin(time * 3 + b.h) > 0; if (b.lamp) b.lamp.material.color.setHSL(0.53, 0.9, 0.7 + Math.sin(time * 2) * 0.15); if (b.hand) b.hand.rotation.z = -((hour % 12) / 12) * Math.PI * 2; }
      lampMat.color.setRGB(0.23 + night * 0.77, 0.2 + night * 0.65, 0.15 + night * 0.35);
      townLight.intensity = night * 1.4;
      for (let i = 0; i < MAXW; i++) {
        const w = walkers[i];
        if (i >= walkerN) { dummy.position.set(0, -50, 0); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix); heads.setMatrixAt(i, dummy.matrix); continue; }
        w.s += w.v * dt; const [x, z, ang] = onRoute(w.s);
        const nx = Math.cos(ang), nz = -Math.sin(ang);
        dummy.position.set(x + nx * w.off, Math.abs(Math.sin(time * 6 + w.ph)) * 0.05, z + nz * w.off);
        dummy.rotation.set(0, ang + (w.v < 0 ? Math.PI : 0), Math.sin(time * 6 + w.ph) * 0.05); dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix); heads.setMatrixAt(i, dummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
      for (const l of lanterns) {
        l.t += dt * l.sp; if (l.t > 16) l.t = 0;
        l.s.position.set(l.x + Math.sin(l.t * 0.6 + l.sw) * 1.2, l.h + 1 + l.t * 2.2, l.z + Math.cos(l.t * 0.5 + l.sw) * 1.2);
        l.s.material.opacity = Math.min(1, l.t * 2) * (1 - l.t / 16) * (0.35 + night * 0.65);
      }
    },
  };
  return api;
}
