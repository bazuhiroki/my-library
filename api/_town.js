// /api/meter-notion?mode=town
// 記録の街：Notion の各データベースの「件数・今月ふえた数・きょうふえた数・新しい題名」をまとめて返す。
// 題名は、見せてよいもの（本・映画・動画・漫画・写真・行った場所など）だけ。日誌や心の記録は数だけ。
import { notion, q, txt } from './_mind.js';

const E = process.env;
const DBS = [
  { k: 'books', name: '読書の塔', unit: '冊', ds: E.METER_DATA_SOURCE_ID || 'd0c6443d-33a0-4df9-ab72-884e9febfe78', db: E.METER_DATABASE_ID || '48cb326c4b45483e80164026bc2ed40a', pages: 10, show: true },
  { k: 'prize', name: '文学賞の館', unit: '冊', ds: E.NOTION_DATA_SOURCE_ID || '104f2cdb-bcbc-4003-8433-b9c939774209', db: E.NOTION_DATABASE_ID || 'f57634549b044e9b8210fecee287b8e8', pages: 6, show: true },
  { k: 'wish', name: '読みたい本の店', unit: '冊', ds: E.WISHLIST_DATA_SOURCE_ID || '28efba1c-4ef1-80f1-bff7-000bb2c82653', db: E.WISHLIST_DATABASE_ID || '28efba1c4ef1805bb2aae5b91ba8cdc6', show: true },
  { k: 'manga', name: '漫画堂', unit: '冊', ds: E.MANGA_DATA_SOURCE_ID || '36273dcc-67a6-4a13-a944-696b37381410', db: E.MANGA_DATABASE_ID || '20c384a94b004ce0bf621ae8809fec1f', show: true },
  { k: 'movies', name: '映画の劇場', unit: '本', ds: E.MOVIE_DATA_SOURCE_ID || '4c4ac022-d390-4219-91d0-43b5dd519503', db: E.MOVIE_DATABASE_ID || '87ba5f16fb294c978ff741fa0117128c', show: true },
  { k: 'videos', name: '動画の放送局', unit: '本', ds: E.VIDEO_DATA_SOURCE_ID || 'be701eb1-cc5c-49a4-af1a-6aa1b1362bbe', db: E.VIDEO_DATABASE_ID || '38023b607b3c4f37b3b2aaf85089902b', show: true },
  { k: 'run', name: '走者の塔', unit: '回', ds: E.TRAINING_DATA_SOURCE_ID || '081244cf-cb40-4641-8bc7-32af22f3b853', db: E.TRAINING_DATABASE_ID || '6f3e38b6d42346cfb87edae2d17df427' },
  { k: 'weight', name: '体重計の時計台', unit: '回', ds: E.WEIGHT_DATA_SOURCE_ID || '81490177-6737-424f-9323-45ecdbe8c609', db: E.WEIGHT_DATABASE_ID || '2e5f5b65c4bf4214833c0ce858be90ef' },
  { k: 'places', name: '旅人の宿', unit: 'か所', ds: E.PLACES_DATA_SOURCE_ID || '2be3427e-5d40-44d9-a3d4-8cfb4b214911', db: E.PLACES_DATABASE_ID || '2ce7773edc6942f1a9456ffae47304aa', show: true, hideHome: true },
  { k: 'photos', name: '写真館', unit: '枚', ds: E.PHOTOS_DATA_SOURCE_ID || '2b68d43c-23f3-4f21-82df-68f7976dd5bd', db: E.PHOTOS_DATABASE_ID || '75a350a3082c481c800743567a2bf8c1', show: true },
  { k: 'notes', name: '思索の書庫', unit: '編', ds: E.NOTES_DATA_SOURCE_ID || '2246b584-23bf-4747-abe2-f25e8feac452', db: E.NOTES_DATABASE_ID || 'adad902cfdad4dc6a8b027154837cf0e', show: true },
  { k: 'tasks', name: '工場の倉庫', unit: '件', ds: E.FACTORY_DATA_SOURCE_ID || '50bb7196-17f7-40d1-888e-5c534fde5fb3', db: E.FACTORY_DATABASE_ID || 'e3c5747f5a0b4eb3b89b399633a7cb59' },
  { k: 'logs', name: '作業ログの事務所', unit: '件', ds: E.WORKLOG_DATA_SOURCE_ID || '440be696-acb9-46b2-8628-67b0afc52f2e', db: E.WORKLOG_DATABASE_ID || 'b9a6ad556f6849de9ad4657ba53bd5dd' },
  { k: 'journal', name: '日誌の家', unit: '日', ds: E.JOURNAL_DATA_SOURCE_ID || 'e1827f3e-1fa0-4ded-91ea-8a3f02349ad1', db: E.JOURNAL_DATABASE_ID || '49fc72b207134c54a1052514d5a6ab43' },
  { k: 'mind', name: '心の灯台', unit: '件', ds: E.MIND_DATA_SOURCE_ID || 'a95bbaa3-812c-4d5a-b767-8bb73d5137c0', db: E.MIND_DATABASE_ID || 'b859e220b868486cab2931de5c5510ac' },
  { k: 'papers', name: '論文の研究所', unit: '本', ds: E.PAPERS_DATA_SOURCE_ID || '71de0d07-090e-4d46-b683-3989217e8054', db: E.PAPERS_DATABASE_ID || 'f2c1a187cde9428ea55a52e94b14fbe1', show: true },
  { k: 'mags', name: '雑誌スタンド', unit: '冊', ds: E.MAGAZINES_DATA_SOURCE_ID || 'e458c91b-397c-426d-81a1-30f77cb6aa87', db: E.MAGAZINES_DATABASE_ID || 'f536e3d1550f466c8c30fc1c5f9fa821', show: true },
];

const jst = (d) => new Date(new Date(d).getTime() + 9 * 3600 * 1000).toISOString();

async function one(D, now) {
  const month = now.slice(0, 7), day = now.slice(0, 10);
  const weekAgo = jst(Date.now() - 7 * 86400 * 1000);
  const out = { k: D.k, name: D.name, unit: D.unit, count: 0, more: false, month: 0, week: 0, today: 0, latest: [], months: {} };
  let cursor; let page = 0;
  do {
    const j = await notion((v) => q(D)(v) + '?filter_properties=title', 'POST', { page_size: 100, sorts: [{ timestamp: 'created_time', direction: 'descending' }], ...(cursor ? { start_cursor: cursor } : {}) });
    for (const pg of j.results || []) {
      out.count++;
      const t = jst(pg.created_time);
      const m = t.slice(0, 7); out.months[m] = (out.months[m] || 0) + 1;
      if (m === month) out.month++;
      if (t.slice(0, 10) === day) out.today++;
      if (t >= weekAgo) out.week++;
      if (D.show && out.latest.length < 3) {
        const tp = Object.values(pg.properties || {}).find((p) => p && p.type === 'title');
        const name = txt(tp).trim();
        if (name && !(D.hideHome && /自宅|家/.test(name))) out.latest.push({ t: name.slice(0, 40), d: t.slice(0, 10) });
      }
    }
    cursor = j.has_more ? j.next_cursor : undefined; page++;
  } while (cursor && page < (D.pages || 4));
  if (cursor) out.more = true;
  return out;
}

export async function town(req, res) {
  try {
    if (!process.env.NOTION_TOKEN) return res.status(503).json({ error: 'NOTION_TOKEN が未設定です' });
    const now = jst(Date.now());
    const results = new Array(DBS.length); let i = 0;
    // 4本ずつ並べて問い合わせる（Notion の混み具合に合わせて）
    await Promise.all([0, 1, 2, 3].map(async () => {
      while (i < DBS.length) {
        const n = i++; const D = DBS[n];
        try { results[n] = await one(D, now); } catch (e) { results[n] = { k: D.k, name: D.name, unit: D.unit, count: 0, error: true, month: 0, week: 0, today: 0, latest: [], months: {} }; }
      }
    }));
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    return res.status(200).json({ at: now, dbs: results });
  } catch (e) { return res.status(502).json({ error: String(e.message || e).slice(0, 300) }); }
}
