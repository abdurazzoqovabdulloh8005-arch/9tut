// Cloudflare Worker entry: serves static assets + /api/sync backed by Upstash Redis REST API

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function getUpstashConfig(env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function redisGet(cfg, key) {
  const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
  });
  const data = await res.json();
  let val = data.result;
  while (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (parsed === val) break;
      val = parsed;
    } catch {
      break;
    }
  }
  return val;
}

async function redisSet(cfg, key, value) {
  const payload = typeof value === 'string' ? value : JSON.stringify(value);
  const res = await fetch(`${cfg.url}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Upstash SET failed: ${res.status}`);
}

async function handleSync(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: CORS_HEADERS });
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key');
  const action = url.searchParams.get('action');

  if (action === 'myip' || key === 'myip') {
    const ip = request.headers.get('cf-connecting-ip') ||
               (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
               '127.0.0.1';
    return jsonResponse({ ip });
  }

  const cfg = getUpstashConfig(env);
  if (!cfg) {
    return jsonResponse({ error: 'KV_REST_API_URL / KV_REST_API_TOKEN not configured in Cloudflare Worker' }, 500);
  }

  if (action === 'status') {
    const users = (await redisGet(cfg, 'users')) || [];
    const results = (await redisGet(cfg, 'results')) || [];
    return jsonResponse({
      ok: true,
      backend: 'upstash-redis-cloudflare',
      usersCount: Array.isArray(users) ? users.length : 0,
      resultsCount: Array.isArray(results) ? results.length : 0,
    });
  }

  if (!key) {
    return jsonResponse({ error: 'Missing key parameter' }, 400);
  }

  if (request.method === 'GET') {
    let data = await redisGet(cfg, key);
    if (key === 'users' && Array.isArray(data)) {
      const deletedList = (await redisGet(cfg, 'deleted_users')) || [];
      if (Array.isArray(deletedList) && deletedList.length > 0) {
        const delSet = new Set(deletedList.map(s => String(s).toLowerCase()));
        data = data.filter(u => !delSet.has(String(u.login || '').toLowerCase()));
      }
    }
    return jsonResponse(data !== null && data !== undefined ? data : []);
  }

  if (request.method === 'POST') {
    const body = await request.json();
    const act = action || (body && body.action);

    if (act === 'save_all') {
      const dataToSave = body && body.data !== undefined ? body.data : body;
      const existing = await redisGet(cfg, key);
      // Protect against accidental empty overwrite from stale clients
      if ((key === 'users' || key === 'results') && Array.isArray(existing) && existing.length > 0) {
        if (Array.isArray(dataToSave) && dataToSave.length === 0 && !body.force) {
          return jsonResponse({ ok: false, error: 'Refused to overwrite non-empty data with empty array' }, 400);
        }
        await redisSet(cfg, `${key}_backup`, existing);
      }
      await redisSet(cfg, key, dataToSave);
      return jsonResponse({ ok: true });
    }

    if (act === 'clear_all_users') {
      const existing = await redisGet(cfg, 'users');
      if (Array.isArray(existing) && existing.length > 0) {
        await redisSet(cfg, 'users_backup', existing);
      }
      await redisSet(cfg, 'users', []);
      await redisSet(cfg, 'deleted_users', []);
      return jsonResponse({ ok: true, count: 0 });
    }

    if (act === 'delete_user' && body) {
      let existing = await redisGet(cfg, 'users');
      if (!Array.isArray(existing)) existing = [];
      const targetId = body.id ? String(body.id) : null;
      const targetLogin = body.login ? String(body.login).toLowerCase() : null;
      const filtered = existing.filter(u => {
        if (targetId && String(u.id) === targetId) return false;
        if (targetLogin && u.login && u.login.toLowerCase() === targetLogin) return false;
        return true;
      });
      await redisSet(cfg, 'users', filtered);
      return jsonResponse({ ok: true, count: filtered.length });
    }

    if (act === 'upsert_user' && body && body.user && body.user.login) {
      let existing = await redisGet(cfg, 'users');
      if (!Array.isArray(existing)) existing = [];
      const u = body.user;
      const idx = existing.findIndex(x => (x.id && u.id && String(x.id) === String(u.id)) || (x.login && x.login === u.login));
      if (idx >= 0) existing[idx] = { ...existing[idx], ...u };
      else existing.push(u);
      await redisSet(cfg, 'users', existing);
      return jsonResponse({ ok: true, count: existing.length });
    }

    if (act === 'append') {
      const item = (body && (body.item || body.data)) || body;
      let existing = await redisGet(cfg, key);
      if (!Array.isArray(existing)) existing = [];
      if (key === 'users' && item && item.login) {
        const idx = existing.findIndex(u => u.login && u.login === item.login);
        if (idx >= 0) existing[idx] = { ...existing[idx], ...item };
        else existing.push(item);
      } else if (key === 'results' && item && item.id) {
        const idx = existing.findIndex(r => r.id === item.id);
        if (idx >= 0) existing[idx] = item;
        else existing.unshift(item);
      } else {
        existing.push(item);
      }
      await redisSet(cfg, key, existing);
      return jsonResponse({ ok: true, count: existing.length });
    }

    if (act === 'delete_item' && body && body.id) {
      let existing = await redisGet(cfg, key);
      if (!Array.isArray(existing)) existing = [];
      const filtered = existing.filter(item => item.id !== body.id);
      await redisSet(cfg, key, filtered);
      return jsonResponse({ ok: true, count: filtered.length });
    }

    if (act === 'patch_user' && body && body.login) {
      let existing = await redisGet(cfg, 'users');
      if (!Array.isArray(existing)) existing = [];
      const idx = existing.findIndex(u => u.login && u.login === body.login);
      if (idx >= 0) {
        existing[idx] = { ...existing[idx], ...body };
        await redisSet(cfg, 'users', existing);
        return jsonResponse({ ok: true, user: existing[idx] });
      }
      return jsonResponse({ ok: false, error: 'User not found' }, 404);
    }

    if (act === 'merge_lab_progress' && body) {
      let existing = await redisGet(cfg, key);
      if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
        existing = { simProgress: {}, studied: {}, smartMastery: {}, bookmarks: [], updatedAt: 0 };
      }
      const prevSim = (existing.simProgress && typeof existing.simProgress === 'object' && !Array.isArray(existing.simProgress))
        ? existing.simProgress : {};
      const prevStudied = (existing.studied && typeof existing.studied === 'object' && !Array.isArray(existing.studied))
        ? existing.studied : {};
      const prevMastery = (existing.smartMastery && typeof existing.smartMastery === 'object' && !Array.isArray(existing.smartMastery))
        ? existing.smartMastery : {};
      const prevBookmarks = Array.isArray(existing.bookmarks) ? existing.bookmarks : [];

      const mergedSim = { ...prevSim };
      const incomingSim = (body.simProgress && typeof body.simProgress === 'object' && !Array.isArray(body.simProgress))
        ? body.simProgress : {};
      for (const [labId, val] of Object.entries(incomingSim)) {
        if (!val || typeof val !== 'object') continue;
        const prev = mergedSim[labId] || { bestPct: 0, passed: false };
        const nextPct = Math.max(Number(prev.bestPct) || 0, Number(val.bestPct) || 0);
        const nextPass = Boolean(prev.passed || val.passed || nextPct >= 100);
        mergedSim[labId] = { bestPct: nextPct, passed: nextPass };
      }

      const mergedStudied = { ...prevStudied };
      const incomingStudied = (body.studied && typeof body.studied === 'object' && !Array.isArray(body.studied))
        ? body.studied : {};
      for (const [labId, flag] of Object.entries(incomingStudied)) {
        if (flag) mergedStudied[labId] = true;
      }
      const removeList = Array.isArray(body.studiedRemove) ? body.studiedRemove : [];
      for (const labId of removeList) {
        delete mergedStudied[labId];
      }

      const mergedMastery = body.masteryResetAll === true ? {} : { ...prevMastery };
      const masteryRemoveIds = Array.isArray(body.masteryRemoveIds) ? body.masteryRemoveIds.map(String) : [];
      for (const qId of masteryRemoveIds) {
        delete mergedMastery[qId];
      }
      if (body.masteryResetAll !== true) {
        const incomingMastery = (body.smartMastery && typeof body.smartMastery === 'object' && !Array.isArray(body.smartMastery))
          ? body.smartMastery : {};
        for (const [qId, rec] of Object.entries(incomingMastery)) {
          if (!rec || typeof rec !== 'object' || masteryRemoveIds.includes(String(qId))) continue;
          const prev = mergedMastery[qId];
          if (!prev || typeof prev !== 'object') {
            mergedMastery[qId] = {
              c: Number(rec.c) || 0,
              w: Number(rec.w) || 0,
              s: Number(rec.s) || 0,
              st: rec.st || 'unseen',
              t: Number(rec.t) || 0
            };
          } else {
            const rt = Number(rec.t) || 0;
            const pt = Number(prev.t) || 0;
            const rTotal = (Number(rec.c) || 0) + (Number(rec.w) || 0);
            const pTotal = (Number(prev.c) || 0) + (Number(prev.w) || 0);
            const useIncoming = rt > pt || (rt === pt && (rTotal > pTotal || (Number(rec.s) || 0) > (Number(prev.s) || 0)));
            const chosen = useIncoming ? rec : prev;
            mergedMastery[qId] = {
              c: Math.max(Number(prev.c) || 0, Number(rec.c) || 0),
              w: Math.max(Number(prev.w) || 0, Number(rec.w) || 0),
              s: Number(chosen.s) || 0,
              st: chosen.st || 'unseen',
              t: Math.max(pt, rt)
            };
          }
        }
      }

      const bmRemoveSet = new Set(Array.isArray(body.bookmarksRemove) ? body.bookmarksRemove : []);
      const bmList = body.bookmarksClearAll === true ? [] : [...prevBookmarks];
      if (body.bookmarksClearAll !== true && Array.isArray(body.bookmarks)) {
        for (const id of body.bookmarks) {
          if (id !== undefined && id !== null && !bmList.includes(id)) {
            bmList.push(id);
          }
        }
      }
      const mergedBookmarks = bmList.filter(id => !bmRemoveSet.has(id));

      const prevSnap = JSON.stringify({
        simProgress: prevSim,
        studied: prevStudied,
        smartMastery: prevMastery,
        bookmarks: prevBookmarks
      });
      const nextSnap = JSON.stringify({
        simProgress: mergedSim,
        studied: mergedStudied,
        smartMastery: mergedMastery,
        bookmarks: mergedBookmarks
      });
      const updatedAt = prevSnap !== nextSnap ? Date.now() : (Number(existing.updatedAt) || Date.now());
      const out = {
        simProgress: mergedSim,
        studied: mergedStudied,
        smartMastery: mergedMastery,
        bookmarks: mergedBookmarks,
        updatedAt
      };
      if (prevSnap !== nextSnap) {
        await redisSet(cfg, key, out);
      }
      return jsonResponse({ ok: true, data: out });
    }

    if (act === 'reset_lab_progress') {
      let existing = await redisGet(cfg, key);
      const isObj = existing && typeof existing === 'object' && !Array.isArray(existing);
      const prevStudied = (isObj && existing.studied && typeof existing.studied === 'object') ? existing.studied : {};
      const prevMastery = (isObj && existing.smartMastery && typeof existing.smartMastery === 'object') ? existing.smartMastery : {};
      const prevBookmarks = (isObj && Array.isArray(existing.bookmarks)) ? existing.bookmarks : [];
      const out = { simProgress: {}, studied: prevStudied, smartMastery: prevMastery, bookmarks: prevBookmarks, updatedAt: Date.now() };
      await redisSet(cfg, key, out);
      return jsonResponse({ ok: true, data: out });
    }

    // Default POST: full overwrite
    await redisSet(cfg, key, body);
    return jsonResponse({ ok: true });
  }

  if (request.method === 'DELETE') {
    if (url.searchParams.get('confirm') !== 'yes') {
      return jsonResponse({ error: 'DELETE requires confirm=yes' }, 403);
    }
    const existing = await redisGet(cfg, key);
    if (Array.isArray(existing) && existing.length > 0) {
      await redisSet(cfg, `${key}_backup`, existing);
    }
    await redisSet(cfg, key, []);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/sync') {
      try {
        return await handleSync(request, env);
      } catch (err) {
        return jsonResponse({ error: err.message || 'Internal server error' }, 500);
      }
    }
    const assetResp = await env.ASSETS.fetch(request);
    // Long-term browser/CDN caching for images and versioned static assets (?v=...)
    if (assetResp.ok && (url.pathname.startsWith('/images/') || url.searchParams.has('v'))) {
      const headers = new Headers(assetResp.headers);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(assetResp.body, {
        status: assetResp.status,
        statusText: assetResp.statusText,
        headers,
      });
    }
    return assetResp;
  },
};
