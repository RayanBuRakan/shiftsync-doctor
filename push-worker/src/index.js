/* ============================================================
   ShiftSync Web Push worker — Cloudflare Workers + Cron + KV
   ------------------------------------------------------------
   - Stores each device's push subscription + upcoming-shift
     schedule in KV (keyed by a secret capability token).
   - Runs every minute (cron) and sends Web Push reminders:
       * before the shift (15/30/60/120 minutes)
       * at shift start (within 5 minutes)
       * 15 minutes before shift end
   - Implements VAPID (ES256) + RFC 8291 aes128gcm payload
     encryption directly on Web Crypto — no Node dependencies.
   ============================================================ */

const INDEX_KEY = "index";
const SUB_PREFIX = "sub:";
const ALLOWED_LEADS = [15, 30, 60, 120];
const START_WINDOW_MS = 5 * 60000;
const END_WINDOW_MS = 15 * 60000;
const MAX_SHIFTS = 200;
const MAX_BODY_BYTES = 64 * 1024;
const KV_TTL = 90 * 86400;
const SENT_KEEP_MS = 14 * 86400;
const DEFAULT_APP_URL = "https://rayanburakan.github.io/shiftsync-doctor/";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS
    }
  });
}

/* ---------------- Base64url + crypto helpers ---------------- */
function b64uToBytes(value) {
  const s = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64u(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function concatBytes(...parts) {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}
async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

/* ---------------- Validation ---------------- */
function validKey(key) {
  return typeof key === "string" && /^[A-Za-z0-9_-]{24,96}$/.test(key);
}
const PUSH_HOST_PATTERNS = [
  /^fcm\.googleapis\.com$/i,
  /^android\.googleapis\.com$/i,
  /^updates\.push\.services\.mozilla\.com$/i,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/i,
  /^web\.push\.apple\.com$/i,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/i
];
function validateSubscription(sub) {
  if (!sub || typeof sub !== "object") return null;
  const endpoint = String(sub.endpoint || "").trim();
  if (!endpoint || endpoint.length > 2048) return null;
  let url;
  try {
    url = new URL(endpoint);
  } catch (e) {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (!PUSH_HOST_PATTERNS.some((re) => re.test(url.hostname))) return null;
  const keys = sub.keys || {};
  const p256dh = String(keys.p256dh || "");
  const auth = String(keys.auth || "");
  if (p256dh.length < 40 || p256dh.length > 200 || auth.length < 10 || auth.length > 100) return null;
  try {
    if (b64uToBytes(p256dh).length !== 65) return null;
    if (b64uToBytes(auth).length !== 16) return null;
  } catch (e) {
    return null;
  }
  return { endpoint, expirationTime: sub.expirationTime || null, keys: { p256dh, auth } };
}
function validTz(tz) {
  if (typeof tz !== "string" || !tz || tz.length > 64) return "UTC";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
    return tz;
  } catch (e) {
    return "UTC";
  }
}
function sanitizeSchedule(input, now) {
  const src = input && typeof input === "object" ? input : {};
  const lead = Number(src.leadMinutes);
  const shifts = [];
  const seen = new Set();
  const list = Array.isArray(src.shifts) ? src.shifts.slice(0, MAX_SHIFTS) : [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const start = Number(raw.start);
    const end = Number(raw.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    if (end < now - 2 * 86400000) continue;
    if (start > now + 120 * 86400000) continue;
    const id = String(raw.id || "").slice(0, 80);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    shifts.push({
      id,
      dateKey: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.dateKey || "")) ? String(raw.dateKey) : "",
      type: ["D", "E", "N"].includes(raw.type) ? raw.type : "",
      label: String(raw.label || "").slice(0, 24),
      start,
      end,
      startLabel: String(raw.startLabel || "").slice(0, 24),
      endLabel: String(raw.endLabel || "").slice(0, 24)
    });
  }
  return {
    enabled: src.enabled !== false,
    leadMinutes: ALLOWED_LEADS.includes(lead) ? lead : 60,
    shifts
  };
}

/* ---------------- Arabic text helpers ---------------- */
function dateKeyInTz(ms, tz) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date(ms));
  } catch (e) {
    return new Date(ms).toISOString().slice(0, 10);
  }
}
function keyToUtcDay(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1) / 86400000;
}
function relativeDayLabel(dateKey, todayKey) {
  const diff = Math.round(keyToUtcDay(dateKey) - keyToUtcDay(todayKey));
  if (diff === 0) return "اليوم";
  if (diff === 1) return "غداً";
  if (diff === -1) return "أمس";
  if (diff > 1 && diff <= 10) return `بعد ${diff} أيام`;
  if (diff > 10) return `بعد ${diff} يوماً`;
  if (diff < -1 && diff >= -10) return `قبل ${-diff} أيام`;
  return `قبل ${-diff} يوماً`;
}
function remainingLabel(ms) {
  const totalMin = Math.max(1, Math.round(ms / 60000));
  if (totalMin < 60) return `${totalMin} دقيقة`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const hText = h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  return m ? `${hText} و${m} دقيقة` : hText;
}

/* ---------------- Due reminders ---------------- */
function dueItems(record, now) {
  const schedule = record.schedule;
  if (!schedule || !schedule.enabled) return [];
  const sent = record.sent && typeof record.sent === "object" ? record.sent : {};
  const leadMs = (Number(schedule.leadMinutes) || 60) * 60000;
  const tz = validTz(record.tz);
  const todayKey = dateKeyInTz(now, tz);
  const out = [];
  for (const sh of schedule.shifts || []) {
    if (!sh || !sh.label) continue;
    const rel = sh.dateKey ? relativeDayLabel(sh.dateKey, todayKey) : "";
    const startLabel = sh.startLabel || "";
    if (now >= sh.start - leadMs && now < sh.start) {
      const k = `${sh.id}:before`;
      if (!sent[k]) {
        out.push({
          key: k,
          kind: "before",
          shiftId: sh.id,
          type: sh.type,
          dateKey: sh.dateKey,
          title: `اقترب موعد شفتك ${sh.label}`,
          body: `يبدأ ${rel ? rel + " " : ""}عند ${startLabel} · بعد ${remainingLabel(sh.start - now)}.`
        });
      }
    }
    if (now >= sh.start && now < sh.start + START_WINDOW_MS) {
      const k = `${sh.id}:start`;
      if (!sent[k]) {
        out.push({
          key: k,
          kind: "start",
          shiftId: sh.id,
          type: sh.type,
          dateKey: sh.dateKey,
          title: `حان موعد شفتك ${sh.label}`,
          body: `${rel ? rel + " · " : ""}${startLabel} — يومًا موفقًا!`
        });
      }
    }
    if (now >= sh.end - END_WINDOW_MS && now < sh.end) {
      const k = `${sh.id}:end`;
      if (!sent[k]) {
        out.push({
          key: k,
          kind: "end",
          shiftId: sh.id,
          type: sh.type,
          dateKey: sh.dateKey,
          title: `شارف شفتك ${sh.label} على الانتهاء`,
          body: `بقي ${remainingLabel(sh.end - now)} على نهاية الشفت · جهّز ملاحظات التسليم.`
        });
      }
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key)).slice(0, 4);
}

function pruneSent(sent, now) {
  const out = {};
  Object.keys(sent || {}).forEach((k) => {
    const ts = Number(sent[k]) || 0;
    if (ts > now - SENT_KEEP_MS) out[k] = ts;
  });
  return out;
}

/* ---------------- Web Push encryption (RFC 8291 / aes128gcm) ---------------- */
async function encryptPayload(payloadObj, subscription) {
  const uaPublic = b64uToBytes(subscription.keys.p256dh);
  const authSecret = b64uToBytes(subscription.keys.auth);
  if (uaPublic.length !== 65 || authSecret.length !== 16) throw new Error("bad_subscription_keys");

  const ecKey = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ecKey.publicKey));
  const uaKey = await crypto.subtle.importKey(
    "raw",
    uaPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, ecKey.privateKey, 256)
  );

  const te = new TextEncoder();
  // RFC 8291 §3.3: auth_info = "WebPush: info" || 0x00 || ua_public || as_public
  const authInfo = concatBytes(te.encode("WebPush: info\0"), uaPublic, asPublic);
  const ikm = await hkdf(authSecret, ecdhSecret, authInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);

  const plaintext = te.encode(JSON.stringify(payloadObj));
  const padded = new Uint8Array(plaintext.length + 1);
  padded.set(plaintext, 0);
  padded[plaintext.length] = 0x02; // last-record delimiter

  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, padded)
  );

  const recordSize = 4096;
  const header = new Uint8Array(16 + 4 + 1 + 65);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, recordSize, false);
  header[20] = 65;
  header.set(asPublic, 21);
  return concatBytes(header, ciphertext);
}

/* ---------------- VAPID (ES256 JWT) ---------------- */
async function vapidHeader(endpoint, env) {
  const publicKey = String(env.VAPID_PUBLIC_KEY || "");
  const d = String(env.VAPID_PRIVATE_KEY || "");
  let pubBytes;
  try {
    pubBytes = b64uToBytes(publicKey);
  } catch (e) {
    pubBytes = new Uint8Array(0);
  }
  if (pubBytes.length !== 65 || !d) throw new Error("missing_vapid_keys");
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: bytesToB64u(pubBytes.slice(1, 33)),
    y: bytesToB64u(pubBytes.slice(33, 65)),
    d,
    ext: false,
    key_ops: ["sign"]
  };
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const te = new TextEncoder();
  const enc = (obj) => bytesToB64u(te.encode(JSON.stringify(obj)));
  const header = enc({ typ: "JWT", alg: "ES256" });
  const claims = enc({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || "mailto:admin@example.com"
  });
  const signingInput = `${header}.${claims}`;
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(signingInput))
  );
  return `vapid t=${signingInput}.${bytesToB64u(signature)}, k=${publicKey}`;
}

async function sendWebPush(env, subscription, payload) {
  const body = await encryptPayload(payload, subscription);
  const auth = await vapidHeader(subscription.endpoint, env);
  const res = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: auth,
      TTL: "86400",
      Urgency: "high",
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream"
    },
    body
  });
  if (res.ok) return { ok: true, status: res.status, gone: false };
  let detail = "";
  try {
    detail = (await res.text()).slice(0, 240);
  } catch (e) {}
  return {
    ok: false,
    status: res.status,
    gone: res.status === 404 || res.status === 410,
    error: detail || `http_${res.status}`
  };
}

function buildPushPayload(item, appUrl, now) {
  const app = new URL(String(appUrl || DEFAULT_APP_URL));
  if (!app.pathname.endsWith("/")) app.pathname += "/";
  app.hash = "today";
  const icon = new URL("assets/icon-192.png", app).href;
  return {
    title: item.title,
    body: item.body,
    tag: item.key,
    url: app.href,
    icon,
    badge: icon,
    data: {
      kind: item.kind,
      shiftId: item.shiftId,
      type: item.type,
      dateKey: item.dateKey,
      url: app.href
    },
    timestamp: now
  };
}

/* ---------------- KV index helpers ---------------- */
async function readIndex(env) {
  try {
    const raw = await env.PUSH_KV.get(INDEX_KEY, "json");
    return Array.isArray(raw) ? raw.filter(validKey) : [];
  } catch (e) {
    return [];
  }
}
async function writeIndex(env, keys) {
  const unique = Array.from(new Set(keys.filter(validKey)));
  await env.PUSH_KV.put(INDEX_KEY, JSON.stringify(unique));
}
async function removeFromIndex(env, key) {
  const index = await readIndex(env);
  if (index.includes(key)) await writeIndex(env, index.filter((k) => k !== key));
}

/* ---------------- Cron: send due reminders ---------------- */
async function runDueReminders(env, now = Date.now()) {
  const index = await readIndex(env);
  if (!index.length) return { checked: 0, sent: 0 };
  let sentCount = 0;
  let indexDirty = false;
  const remaining = [];

  for (const key of index) {
    let record;
    try {
      record = await env.PUSH_KV.get(SUB_PREFIX + key, "json");
    } catch (e) {
      record = null;
    }
    if (!record || !record.subscription || !record.schedule) {
      indexDirty = true;
      continue;
    }
    remaining.push(key);
    try {
      const due = dueItems(record, now);
      if (!due.length) continue;
      const sent = pruneSent(record.sent, now);
      let touched = false;
      let gone = false;
      for (const item of due) {
        const payload = buildPushPayload(item, env.APP_URL, now);
        const result = await sendWebPush(env, record.subscription, payload);
        if (result.ok) {
          sent[item.key] = now;
          record.lastPushAt = now;
          touched = true;
          sentCount += 1;
          console.log("push sent", key.slice(0, 6), item.key, result.status);
        } else if (result.gone) {
          console.log("push subscription gone", key.slice(0, 6), result.status);
          await env.PUSH_KV.delete(SUB_PREFIX + key);
          remaining.pop();
          indexDirty = true;
          gone = true;
          touched = false;
          break;
        } else {
          console.warn("push failed", key.slice(0, 6), item.key, result.status, result.error);
        }
      }
      if (!gone && touched) {
        record.sent = pruneSent(sent, now);
        await env.PUSH_KV.put(SUB_PREFIX + key, JSON.stringify(record), { expirationTtl: KV_TTL });
      }
    } catch (e) {
      console.error("push error", key.slice(0, 6), String((e && e.message) || e));
    }
  }

  if (indexDirty) await writeIndex(env, remaining);
  return { checked: remaining.length, sent: sentCount };
}

/* ---------------- HTTP API ---------------- */
async function readJsonBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("body_too_large");
  const data = JSON.parse(text || "{}");
  if (!data || typeof data !== "object") throw new Error("bad_json");
  return data;
}

function mergeSent(previous, newShifts, now) {
  const sent = pruneSent((previous && previous.sent) || {}, now);
  const prevShifts = (previous && previous.schedule && previous.schedule.shifts) || [];
  const prevById = new Map(prevShifts.map((s) => [s.id, s]));
  for (const sh of newShifts || []) {
    const prev = prevById.get(sh.id);
    if (prev && (prev.start !== sh.start || prev.end !== sh.end)) {
      delete sent[`${sh.id}:before`];
      delete sent[`${sh.id}:start`];
      delete sent[`${sh.id}:end`];
    }
  }
  return sent;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (request.method === "GET" && (path === "/" || path === "/health")) {
      return json({
        ok: true,
        service: "shiftsync-push",
        now: Date.now(),
        cron: "* * * * *"
      });
    }

    if (request.method === "POST" && path === "/api/subscribe") {
      let body;
      try {
        body = await readJsonBody(request);
      } catch (e) {
        return json({ ok: false, error: "bad_request" }, 400);
      }
      if (!validKey(body.key)) return json({ ok: false, error: "invalid_key" }, 400);
      const subscription = validateSubscription(body.subscription);
      if (!subscription) return json({ ok: false, error: "invalid_subscription" }, 400);
      const now = Date.now();
      const schedule = sanitizeSchedule(body.schedule, now);
      const key = body.key;

      let previous = null;
      try {
        previous = await env.PUSH_KV.get(SUB_PREFIX + key, "json");
      } catch (e) {
        previous = null;
      }
      const record = previous && typeof previous === "object" ? previous : { createdAt: now, sent: {} };
      record.sent = mergeSent(record, schedule.shifts, now);
      record.subscription = subscription;
      record.tz = validTz(body.tz || (body.schedule && body.schedule.tz));
      record.schedule = schedule;
      record.updatedAt = now;

      await env.PUSH_KV.put(SUB_PREFIX + key, JSON.stringify(record), { expirationTtl: KV_TTL });
      const index = await readIndex(env);
      if (!index.includes(key)) {
        index.push(key);
        await writeIndex(env, index);
      }
      return json({
        ok: true,
        key,
        enabled: schedule.enabled,
        leadMinutes: schedule.leadMinutes,
        shiftsCount: schedule.shifts.length,
        serverNow: now
      });
    }

    if (request.method === "POST" && path === "/api/unsubscribe") {
      let body;
      try {
        body = await readJsonBody(request);
      } catch (e) {
        return json({ ok: false, error: "bad_request" }, 400);
      }
      if (!validKey(body.key)) return json({ ok: false, error: "invalid_key" }, 400);
      await env.PUSH_KV.delete(SUB_PREFIX + body.key);
      await removeFromIndex(env, body.key);
      return json({ ok: true });
    }

    if (request.method === "POST" && path === "/api/test") {
      let body;
      try {
        body = await readJsonBody(request);
      } catch (e) {
        return json({ ok: false, error: "bad_request" }, 400);
      }
      if (!validKey(body.key)) return json({ ok: false, error: "invalid_key" }, 400);
      let record = null;
      try {
        record = await env.PUSH_KV.get(SUB_PREFIX + body.key, "json");
      } catch (e) {
        record = null;
      }
      if (!record || !record.subscription) {
        return json({ ok: false, error: "no_subscription", gone: true }, 404);
      }
      const now = Date.now();
      const app = new URL(String(env.APP_URL || DEFAULT_APP_URL));
      if (!app.pathname.endsWith("/")) app.pathname += "/";
      app.hash = "today";
      const icon = new URL("assets/icon-192.png", app).href;
      const payload = {
        title: "تنبيه تجريبي · منسّق الورديات",
        body: "إشعارات التطبيق المغلق تعمل بنجاح — سنذكّرك قبل شفتك القادم.",
        tag: `shiftsync-test-${now}`,
        url: app.href,
        icon,
        badge: icon,
        data: { kind: "test", url: app.href },
        timestamp: now
      };
      let result;
      try {
        result = await sendWebPush(env, record.subscription, payload);
      } catch (e) {
        return json({ ok: false, error: String((e && e.message) || e) }, 500);
      }
      if (result.ok) {
        record.lastPushAt = now;
        await env.PUSH_KV.put(SUB_PREFIX + body.key, JSON.stringify(record), { expirationTtl: KV_TTL });
        return json({ ok: true, providerStatus: result.status });
      }
      if (result.gone) {
        await env.PUSH_KV.delete(SUB_PREFIX + body.key);
        await removeFromIndex(env, body.key);
        return json({ ok: false, gone: true, providerStatus: result.status, error: "subscription_gone" });
      }
      return json({ ok: false, providerStatus: result.status, error: result.error || "push_failed" });
    }

    if (request.method === "GET" && path === "/api/status") {
      const key = url.searchParams.get("key") || "";
      if (!validKey(key)) return json({ ok: false, error: "invalid_key" }, 400);
      let record = null;
      try {
        record = await env.PUSH_KV.get(SUB_PREFIX + key, "json");
      } catch (e) {
        record = null;
      }
      if (!record) return json({ ok: true, saved: false });
      return json({
        ok: true,
        saved: true,
        enabled: !!(record.schedule && record.schedule.enabled),
        leadMinutes: record.schedule ? record.schedule.leadMinutes : null,
        shiftsCount: record.schedule && record.schedule.shifts ? record.schedule.shifts.length : 0,
        updatedAt: record.updatedAt || null,
        lastPushAt: record.lastPushAt || null
      });
    }

    return json({ ok: false, error: "not_found" }, 404);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runDueReminders(env, Date.now()));
  }
};
