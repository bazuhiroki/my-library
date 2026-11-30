// 自動探索：ほっておくと、カメラが世界を巡りはじめる。屋外は空を飛んで移り、建物の中へは暗転して入る。
// 着いた場所では、ゆっくり歩きながら見まわし、その場所の記録をひとこと見せる。画面にさわれば、そこで止まる。
import { WARPS } from './world.js';
import { UP_SPAWN } from './spiral.js';
import { TOWER_SPAWN } from './tower.js';
import { TOWN_SPAWN, GOSLAR_SPAWN } from './town.js';

const IDLE_SEC = 150; // さわらないまま、これだけたつと始まる
const W = Object.fromEntries(WARPS.map((w) => [w.id, w]));
const at = (id, extra = {}) => Object.assign({ kind: W[id].area === 'out' ? 'out' : 'in' }, W[id], extra);

export function createExplore({ player, blocked, isStarted, town, S, data = {} }) {
  const D = (k) => { const t = town && town.data; const d = t && t.dbs ? t.dbs.find((x) => x.k === k) : null; return d; };
  const cnt = (k, pre = '') => { const d = D(k); return d ? `${pre}${d.count.toLocaleString('ja-JP')}${d.more ? '+' : ''}${d.unit}` + (d.month ? `・今月 +${d.month}` : '') : ''; };
  const safe = (f) => () => { try { return f() || ''; } catch (_) { return ''; } };

  // 巡る順番（屋外は図書館の上を横切らない順に並べてある）
  const STOPS = [
    at('door', { line: safe(() => cnt('prize', '文学賞の本 ')) }),
    at('pile', { line: safe(() => cnt('wish', '読みたい本 ')) }),
    at('prize', { line: safe(() => cnt('books', '読んだ本 ')) }),
    at('rose', { line: () => '薔薇窓から光が落ちてくる' }),
    at('papers', { line: safe(() => cnt('papers', '論文 ')) }),
    at('mags', { line: safe(() => cnt('mags', '雑誌 ')) }),
    Object.assign({ id: 'upper', name: '図書館 2階　写真展', kind: 'in', line: safe(() => cnt('photos', '写真 ')) }, UP_SPAWN),
    at('court0', { line: () => '大扉の外へ' }),
    at('fountain', { line: safe(() => `街の人口 ${(town.total || 0).toLocaleString('ja-JP')}・きょう +${town.today || 0}`) }),
    at('cafe', { line: safe(() => cnt('journal', '日誌 ')) }),
    at('lake', { line: () => '桟橋で釣り人が糸を垂れている' }),
    at('camp', { line: () => '焚き火がぱちぱち鳴っている' }),
    at('mind', { line: safe(() => cnt('mind', '心の記録 ')) }),
    at('beer', { line: () => 'ビアガーデンはきょうもにぎやか' }),
    at('factory', { line: safe(() => (data.factory && data.factory.urgentCount ? `今やること ${data.factory.urgentCount}件・` : '') + cnt('tasks', 'タスク ')) }),
    Object.assign({ id: 'town', name: '汽車の駅　記録の街ゆき', kind: 'out', line: safe(() => `ゴスラーの人口 ${(town.total || 0).toLocaleString('ja-JP')}・今月 +${town.month || 0}`) }, TOWN_SPAWN),
    Object.assign({ id: 'town2', name: '記録の街ゴスラー　マルクト広場', kind: 'in', line: safe(() => (town.today ? `きょうの灯籠 ${town.today}個` : '鷲の噴水のまわりを住人が歩いている')) }, GOSLAR_SPAWN),
    at('stones', { line: () => 'SixTONES館に6色の光' }),
    at('field', { line: safe(() => { const s = data.sports && data.sports.weekStats && data.sports.weekStats(); return s ? `今週 ${s.km.toFixed(1)}km・${s.n}回` : cnt('run', '運動 '); }) }),
    at('cinema', { line: safe(() => { const l = (data.cinema && data.cinema.list) || []; return l.length ? `動画 ${l.length}本・観たい ${l.filter((v) => v && v.status === '観たい').length}本` : cnt('videos', '動画 '); }) }),
    at('museum', { line: safe(() => cnt('movies', '映画 ')) }),
    at('tower', { line: safe(() => cnt('places', '行った場所 ')) }),
    at('court', { line: () => '中庭を風が抜けていく' }),
    Object.assign({ id: 'top', name: '地図の塔　最上階', kind: 'in', line: safe(() => cnt('places', '行った場所 ')) }, TOWER_SPAWN),
  ];

  // ---------------- 画面
  const css = document.createElement('style');
  css.textContent = `#exBtn{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:14;padding:9px 14px;border-radius:20px;border:1px solid rgba(240,220,170,.55);background:rgba(20,18,16,.72);color:#f2e6c8;font:600 13px var(--ui,sans-serif);letter-spacing:.05em;backdrop-filter:blur(6px);cursor:pointer}
#exBtn.on{background:#d2a978;color:#1a1410;border-color:#d2a978}
#exCap{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 34px);transform:translate(-50%,10px);z-index:13;min-width:min(300px,86vw);max-width:92vw;padding:12px 20px 13px;border-radius:14px;background:linear-gradient(180deg,rgba(18,16,14,.78),rgba(18,16,14,.6));color:#f4ead2;text-align:center;pointer-events:none;opacity:0;transition:opacity .8s,transform .8s;font-family:var(--ui,sans-serif)}
#exCap.on{opacity:1;transform:translate(-50%,0)}
#exCap .ex-k{font-size:11px;letter-spacing:.3em;color:#cdb98c}#exCap .ex-n{font:800 22px 'Shippori Mincho B1','Hiragino Mincho ProN',serif;letter-spacing:.08em;margin:3px 0 2px}#exCap .ex-l{font-size:13px;color:#e2d6bc;min-height:1.2em}
#exFade{position:fixed;inset:0;z-index:12;background:#000;opacity:0;pointer-events:none;transition:opacity .55s}
body.exploring #joy,body.exploring #hint{opacity:0!important;pointer-events:none}`;
  document.head.append(css);
  const btn = document.createElement('button'); btn.id = 'exBtn'; btn.type = 'button'; btn.textContent = '▶ 自動探索';
  const cap = document.createElement('div'); cap.id = 'exCap'; cap.innerHTML = `<div class='ex-k'>自動探索中・画面にさわると止まります</div><div class='ex-n'></div><div class='ex-l'></div>`;
  const fade = document.createElement('div'); fade.id = 'exFade';
  document.body.append(btn, cap, fade);

  // ---------------- 状態
  let on = false, idx = -1, phase = '', t = 0, dur = 0, from = null, to = null, peak = 0, dwellYaw = 0, lastInput = performance.now();
  const lerp = (a, b, k) => a + (b - a) * k;
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };

  function caption(s) {
    cap.querySelector('.ex-n').textContent = s.name;
    cap.querySelector('.ex-l').textContent = s.line ? s.line() : '';
    cap.classList.add('on');
  }
  function place(s) { player.x = s.x; player.z = s.z; player.yaw = s.yaw || 0; player.pitch = s.pitch || 0; player.eye = 0; player.seated = false; }
  function nearestIndex() {
    let best = 0, bd = 1e9;
    STOPS.forEach((s, i) => { const d = Math.hypot(s.x - player.x, s.z - player.z); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function next() {
    const prev = STOPS[idx]; idx = (idx + 1) % STOPS.length; to = STOPS[idx];
    cap.classList.remove('on');
    from = { x: player.x, z: player.z, yaw: player.yaw, pitch: player.pitch, eye: player.eye || 1.62 };
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (prev && prev.kind === 'out' && to.kind === 'out' && dist < 140) {
      phase = 'fly'; t = 0; dur = 4 + dist / 7; peak = Math.max(14, Math.min(34, 10 + dist * 0.28));
    } else { phase = 'fadeOut'; t = 0; fade.style.opacity = '1'; }
  }
  function arrive() { place(to); phase = 'dwell'; t = 0; dur = to.id === 'town' || to.id === 'top' || to.id === 'upper' ? 12 : 9; dwellYaw = to.yaw || 0; caption(to); }
  function start() {
    if (on) return;
    if (!isStarted()) { const e = document.getElementById('enter'); if (e) e.click(); }
    on = true; document.body.classList.add('exploring'); btn.classList.add('on'); btn.textContent = '■ 探索をやめる';
    idx = nearestIndex() - 1; next();
  }
  function stop() {
    if (!on) return;
    on = false; document.body.classList.remove('exploring'); btn.classList.remove('on'); btn.textContent = '▶ 自動探索';
    cap.classList.remove('on');
    // 空を飛んでいる途中なら、行き先に降ろす（歩けない場所に取り残さない）
    if (phase !== 'dwell' && to) { fade.style.opacity = '1'; setTimeout(() => { place(to); fade.style.opacity = '0'; }, 450); }
    else { player.eye = 0; if (player.pitch > 0.6) player.pitch = 0.2; }
    phase = ''; lastInput = performance.now();
  }
  btn.addEventListener('click', (e) => { e.stopPropagation(); on ? stop() : start(); });
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  const touch = (e) => { if (e.target === btn) return; lastInput = performance.now(); if (on) stop(); };
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, touch, { capture: true, passive: true }));

  function idleCheck() {
    if (on || document.hidden) return;
    if ((performance.now() - lastInput) / 1000 < IDLE_SEC) return;
    const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
    // 何かのパネルを読んでいる途中なら始めない（画面のまん中が 3D でなければ）
    const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (el && !(el.tagName === 'CANVAS' || el.closest('#intro'))) { lastInput = performance.now() - (IDLE_SEC - 30) * 1000; return; }
    start();
  }
  let idleT = 0;

  return {
    get on() { return on; },
    get flying() { return on && phase === 'fly'; },
    start, stop,
    update(dt) {
      idleT -= dt; if (idleT < 0) { idleT = 2; idleCheck(); }
      if (!on) return;
      t += dt;
      if (phase === 'fly') {
        const k = Math.min(1, t / dur);
        const h = sm(0.16, 0.84, k);
        const up = sm(0, 0.18, k) * (1 - sm(0.82, 1, k));
        player.x = lerp(from.x, to.x, h); player.z = lerp(from.z, to.z, h);
        player.eye = lerp(lerp(from.eye, 1.62, k), peak, up);
        const head = Math.atan2(-(to.x - from.x), -(to.z - from.z));
        const look = sm(0.82, 1, k);
        player.yaw = angLerp(angLerp(from.yaw, head, sm(0, 0.25, k)), to.yaw || 0, look);
        player.pitch = lerp(lerp(from.pitch, -0.42, sm(0, 0.25, k)), to.pitch || 0, look);
        if (k >= 1) arrive();
      } else if (phase === 'fadeOut') {
        if (t > 0.6) { place(to); phase = 'fadeIn'; t = 0; }
      } else if (phase === 'fadeIn') {
        if (t > 0.35) { fade.style.opacity = '0'; arrive(); }
      } else if (phase === 'dwell') {
        // ゆっくり歩きながら、左右を見まわす
        const sp = 0.45 * Math.min(1, t / 2) * (1 - sm(dur - 2, dur, t));
        const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
        const nx = player.x - sy * sp * dt, nz = player.z - cy * sp * dt;
        if (!blocked(nx, nz)) { player.x = nx; player.z = nz; }
        player.yaw = dwellYaw + Math.sin(t * 0.42) * 0.42;
        if (t > dur) next();
      }
      // 探索中は、時間もすこし速く流れる
      if (S && S.auto) S.hour = (S.hour + dt / 40) % 24;
    },
  };
}
