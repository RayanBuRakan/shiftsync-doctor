/* ============================================================
   Background Web Push — works even when the app is closed
   ------------------------------------------------------------
   - Registers sw.js (must be served from the app root).
   - Subscribes to PushManager with our VAPID public key.
   - Syncs the upcoming-shifts plan to the Cloudflare Worker,
     which sends reminders on a per-minute cron.
   ============================================================ */
const PUSH_API_BASE = "https://shiftsync-push.rayan-em-board.workers.dev";
const PUSH_VAPID_PUBLIC_KEY = "BBm0urykhxfJZM3T0OzC4f-OiCQpbEP6y_3-yrtQv1BFdwlrlMEOJv2OCbGYcO3j6XynOh_FYXCEQH4z1qqvrHA";
const PUSH_KEY_STORAGE = "shiftsync-push-key-v1";
const PUSH_SCAN_DAYS = 60;

function pushRuntimeSupported() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  if (typeof Notification === "undefined") return false;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  return proto === "https:" || host === "localhost" || host === "127.0.0.1";
}

function isLikelyIOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1;
}

function isStandalonePWA() {
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
  } catch (e) {}
  return !!(navigator && navigator.standalone === true);
}

function urlBase64ToUint8Array(value) {
  const s = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pushBytesToBase64Url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function getPushKey() {
  try {
    const key = localStorage.getItem(PUSH_KEY_STORAGE);
    return key && /^[A-Za-z0-9_-]{24,96}$/.test(key) ? key : null;
  } catch (e) {
    return null;
  }
}

function getOrCreatePushKey() {
  const existing = getPushKey();
  if (existing) return existing;
  try {
    const key = pushBytesToBase64Url(crypto.getRandomValues(new Uint8Array(24)));
    localStorage.setItem(PUSH_KEY_STORAGE, key);
    return key;
  } catch (e) {
    return null;
  }
}

function clearPushKey() {
  try { localStorage.removeItem(PUSH_KEY_STORAGE); } catch (e) {}
}

function pushUnsupportedMessage() {
  if (typeof window !== "undefined") {
    if (window.location.protocol === "file:") {
      return "إشعارات التطبيق المغلق تحتاج فتح التطبيق من رابط https (مثل نسخة GitHub Pages) وليس من ملف محلي.";
    }
    const host = window.location.hostname;
    if (window.location.protocol === "http:" && host !== "localhost" && host !== "127.0.0.1") {
      return "إشعارات التطبيق المغلق تحتاج رابطاً آمناً https.";
    }
  }
  return "هذا المتصفح لا يدعم إشعارات التطبيق المغلق — التنبيهات داخل التطبيق تعمل.";
}

function pushUnsupportedHint() {
  return `${pushUnsupportedMessage()} يمكنك استخدام إشعارات المتصفح أثناء فتح التطبيق من الأسفل.`;
}

function pushErrorText(error) {
  const msg = String((error && error.message) || error || "");
  if (/no_local_storage/.test(msg)) return "تعذّر حفظ مفتاح الإشعارات في المتصفح (المساحة المحلية معطّلة؟).";
  if (/denied|NotAllowed|permission/i.test(msg)) return "المتصفح رفض الإذن بالإشعارات. فعّلها من إعدادات الموقع ثم أعد المحاولة.";
  if (/missing_vapid|push service|registration|no-sw|AbortError|not supported/i.test(msg)) {
    return "تعذّر تسجيل خدمة الإشعارات في هذا المتصفح. تأكد من فتح التطبيق عبر https ومن تحديث المتصفح.";
  }
  if (/Failed to fetch|NetworkError|abort|timeout|Load failed/i.test(msg)) return "تعذّر الاتصال بخادم الإشعارات. تحقق من الإنترنت ثم أعد المحاولة.";
  if (/invalid_subscription|invalid_key/.test(msg)) return "رفض الخادم اشتراك الإشعارات. أعد المحاولة أو حدّث التطبيق.";
  return "تعذّر تفعيل إشعارات التطبيق المغلق. حاول مرة أخرى.";
}

function requestPushPermission() {
  if (typeof Notification === "undefined") return Promise.resolve("unsupported");
  if (Notification.permission === "granted") return Promise.resolve("granted");
  if (Notification.permission === "denied") return Promise.resolve("denied");
  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (!settled) {
        settled = true;
        resolve(value || "default");
      }
    };
    try {
      const maybe = Notification.requestPermission(done);
      if (maybe && typeof maybe.then === "function") maybe.then(done).catch(() => done("default"));
    } catch (e) {
      done("default");
    }
  });
}

async function ensurePushRegistration() {
  if (!("serviceWorker" in navigator)) throw new Error("no-sw");
  const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  try {
    await navigator.serviceWorker.ready;
  } catch (e) {}
  return reg;
}

async function pushApiCall(path, payload, timeoutMs = 18000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`${PUSH_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { ok: res.ok, status: res.status, data: data || {} };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function pushSubscribeOnServer(subscription, key, schedule) {
  const res = await pushApiCall("/api/subscribe", {
    key,
    subscription: typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription,
    schedule,
    tz: schedule.tz
  });
  if (!res.ok) throw new Error((res.data && res.data.error) || `http_${res.status}`);
  return res.data || {};
}

function buildPushSchedule(state, now, override = {}) {
  const cfg = reminderSettings(state);
  const todayKey = keyOf(now);
  const nowMs = now.getTime();
  const shifts = [];
  for (let i = -2; i <= PUSH_SCAN_DAYS; i++) {
    const key = addDaysKey(todayKey, i);
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") continue;
    const win = shiftWindow(state, key, a.type);
    if (!win) continue;
    const start = win.start.getTime();
    const end = win.end.getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    if (end <= nowMs - 6 * 3600000) continue;
    shifts.push({
      id: `${key}:${a.type}`,
      dateKey: key,
      type: a.type,
      label: (SHIFT_TYPES[a.type] && SHIFT_TYPES[a.type].label) || a.type,
      start,
      end,
      startLabel: timeLabel(win.start),
      endLabel: timeLabel(win.end)
    });
  }
  let tz = "UTC";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) {}
  return {
    tz,
    enabled: override.enabled !== undefined ? !!override.enabled : cfg.enabled,
    leadMinutes: override.leadMinutes !== undefined ? override.leadMinutes : cfg.leadMinutes,
    doctorName: (state.doctor && state.doctor.name) || "",
    shifts
  };
}

function initialPushStatus() {
  if (!pushRuntimeSupported()) return "unsupported";
  if (isLikelyIOS() && !isStandalonePWA()) return "ios-install";
  if (typeof Notification !== "undefined" && Notification.permission === "denied") return "denied";
  return "checking";
}

function useBackgroundPush({ state, setState, showToast }) {
  const [status, setStatus] = useState(initialPushStatus);
  const [permission, setPermission] = useState(() => reminderPermission());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [lastTestAt, setLastTestAt] = useState(null);
  const [shiftsScheduled, setShiftsScheduled] = useState(0);
  const [syncNonce, setSyncNonce] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;
  const statusRef = useRef(status);
  statusRef.current = status;
  const busyRef = useRef(false);
  const lastSigRef = useRef("");

  const setStatusSafe = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const refresh = useCallback(async () => {
    const perm = reminderPermission();
    setPermission(perm);
    if (!pushRuntimeSupported()) {
      setStatusSafe("unsupported");
      return;
    }
    if (isLikelyIOS() && !isStandalonePWA()) {
      setStatusSafe("ios-install");
      return;
    }
    if (perm === "denied") {
      setStatusSafe("denied");
      return;
    }
    if (perm !== "granted") {
      setStatusSafe("off");
      return;
    }
    let hasSub = false;
    try {
      const reg = await navigator.serviceWorker.getRegistration("./");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      hasSub = !!sub && !!getPushKey();
    } catch (e) {
      hasSub = false;
    }
    setStatusSafe(hasSub ? "active" : "off");
  }, [setStatusSafe]);

  useEffect(() => {
    refresh();
    const onFocus = () => refresh();
    const onVisibility = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  const enable = useCallback(async () => {
    if (busyRef.current) return false;
    if (!pushRuntimeSupported()) {
      showToast(pushUnsupportedMessage(), "BellOff");
      return false;
    }
    if (isLikelyIOS() && !isStandalonePWA()) {
      setStatusSafe("ios-install");
      showToast("على iPhone: أضف التطبيق إلى الشاشة الرئيسية أولاً (مشاركة ← إضافة إلى الشاشة الرئيسية)، ثم افتحه من الأيقونة وفعّل الإشعارات.", "BellOff");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      let perm = reminderPermission();
      if (perm === "default") perm = await requestPushPermission();
      setPermission(perm);
      if (perm === "denied") {
        setStatusSafe("denied");
        showToast("إشعارات المتصفح محظورة لهذا الموقع. فعّلها من إعدادات الموقع (أيقونة القفل بجانب العنوان) ثم أعد المحاولة.", "BellOff");
        return false;
      }
      if (perm !== "granted") {
        showToast("لم يُسمح بالإشعارات — ستصلك التنبيهات داخل التطبيق فقط.", "BellOff");
        return false;
      }
      const reg = await ensurePushRegistration();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
        });
      }
      const key = getOrCreatePushKey();
      if (!key) throw new Error("no_local_storage");
      const freshState = stateRef.current;
      const schedule = buildPushSchedule(freshState, new Date(), { enabled: true });
      const data = await pushSubscribeOnServer(sub, key, schedule);
      lastSigRef.current = JSON.stringify(schedule);
      setShiftsScheduled(Number(data.shiftsCount) || 0);
      setLastSyncAt(Date.now());
      setSyncError(false);
      setError(null);
      setStatusSafe("active");
      if (freshState.settings && freshState.settings.remindersEnabled === false) {
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, remindersEnabled: true }
        }));
      }
      showToast(
        schedule.shifts.length
          ? "تم تفعيل إشعارات الشفتات — ستصلك من المتصفح حتى لو كان التطبيق مغلقاً."
          : "تم تفعيل إشعارات الشفتات. أضف وردياتك في الجدول لتبدأ التذكيرات.",
        "BellRing"
      );
      return true;
    } catch (e) {
      console.warn("Push enable failed", e);
      const msg = pushErrorText(e);
      setError(msg);
      const permNow = reminderPermission();
      setPermission(permNow);
      if (permNow === "denied") setStatusSafe("denied");
      else if (statusRef.current !== "active") setStatusSafe("off");
      showToast(msg, "AlertTriangle");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setState, setStatusSafe, showToast]);

  const disable = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const key = getPushKey();
      if (key) {
        try { await pushApiCall("/api/unsubscribe", { key }); } catch (e) {}
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration("./");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) await sub.unsubscribe();
      } catch (e) {}
      clearPushKey();
      lastSigRef.current = "";
      setShiftsScheduled(0);
      setLastSyncAt(null);
      setLastTestAt(null);
      setSyncError(false);
      setStatusSafe(reminderPermission() === "denied" ? "denied" : "off");
      showToast("تم إيقاف إشعارات التطبيق المغلق. التنبيهات داخل التطبيق ما زالت تعمل.", "BellOff");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setStatusSafe, showToast]);

  const sendTest = useCallback(async () => {
    if (busyRef.current) return false;
    const key = getPushKey();
    if (!key) {
      showToast("فعّل إشعارات التطبيق المغلق أولاً.", "BellOff");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      let res = await pushApiCall("/api/test", { key });
      if (res.status === 404 || (res.data && res.data.gone)) {
        // Server lost the subscription: re-register and retry once.
        const reg = await ensurePushRegistration();
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
          });
        }
        const schedule = buildPushSchedule(stateRef.current, new Date(), { enabled: true });
        await pushSubscribeOnServer(sub, key, schedule);
        lastSigRef.current = JSON.stringify(schedule);
        res = await pushApiCall("/api/test", { key });
      }
      if (res.ok && res.data && res.data.ok) {
        setLastTestAt(Date.now());
        showToast("أُرسل إشعار تجريبي إلى جهازك — يجب أن يظهر من المتصفح الآن.", "BellRing");
        return true;
      }
      console.warn("Push test failed", res.status, res.data);
      if (res.data && res.data.gone) {
        setStatusSafe("off");
        showToast("انتهت صلاحية اشتراك الإشعارات — أعد تفعيل إشعارات التطبيق المغلق.", "AlertTriangle");
      } else {
        showToast("تعذّر إرسال الإشعار التجريبي من الخادم. حاول مرة أخرى.", "AlertTriangle");
      }
      return false;
    } catch (e) {
      console.warn("Push test error", e);
      showToast(pushErrorText(e), "AlertTriangle");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setStatusSafe, showToast]);

  const resync = useCallback(() => {
    lastSigRef.current = "";
    setSyncError(false);
    setSyncNonce((n) => n + 1);
  }, []);

  // Keep the worker's copy of the shifts plan up to date whenever the schedule,
  // lead time, or reminder toggle changes while background push is active.
  useEffect(() => {
    if (status !== "active") return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const schedule = buildPushSchedule(stateRef.current, new Date());
        const sig = JSON.stringify(schedule);
        if (sig === lastSigRef.current) return;
        if (statusRef.current !== "active") return;
        const reg = await navigator.serviceWorker.getRegistration("./");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        const key = getPushKey();
        if (!sub || !key) return;
        const data = await pushSubscribeOnServer(sub, key, schedule);
        if (cancelled) return;
        lastSigRef.current = sig;
        setShiftsScheduled(Number(data.shiftsCount) || 0);
        setLastSyncAt(Date.now());
        setSyncError(false);
        setError(null);
      } catch (e) {
        if (!cancelled) {
          console.warn("Push schedule sync failed", e);
          setSyncError(true);
        }
      }
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state, status, syncNonce]);

  // Handle subscription rotation requested by the service worker.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;
    const onMessage = (event) => {
      const data = event.data || {};
      if (data.type !== "shiftsync:resubscribe") return;
      if (reminderPermission() !== "granted") return;
      (async () => {
        try {
          const reg = await ensurePushRegistration();
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
            });
          }
          const key = getOrCreatePushKey();
          if (!key) return;
          const schedule = buildPushSchedule(stateRef.current, new Date(), { enabled: true });
          await pushSubscribeOnServer(sub, key, schedule);
          lastSigRef.current = JSON.stringify(schedule);
          setStatusSafe("active");
          setLastSyncAt(Date.now());
        } catch (e) {
          console.warn("Push resubscribe failed", e);
        }
      })();
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [setStatusSafe]);

  return {
    status,
    permission,
    busy,
    error,
    syncError,
    lastSyncAt,
    lastTestAt,
    shiftsScheduled,
    active: status === "active",
    supported: pushRuntimeSupported(),
    canEnable: pushRuntimeSupported() && !(isLikelyIOS() && !isStandalonePWA()),
    enable,
    disable,
    sendTest,
    resync,
    refresh
  };
}
