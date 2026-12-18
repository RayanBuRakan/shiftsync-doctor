/* ============================================================
   Next-shift countdown & reminders
   ============================================================ */
const REMINDER_LOG_KEY = "shiftsync-reminder-log-v1";
const END_ALERT_WINDOW_MS = 15 * 60000;
const START_ALERT_WINDOW_MS = 5 * 60000;
const REMINDER_LEADS = [
  { value: 15, label: "15 د" },
  { value: 30, label: "30 د" },
  { value: 60, label: "ساعة" },
  { value: 120, label: "ساعتان" }
];

function reminderSettings(state) {
  const s = (state && state.settings) || {};
  const lead = Number(s.reminderLeadMinutes);
  return {
    enabled: s.remindersEnabled !== false,
    leadMinutes: REMINDER_LEADS.some((l) => l.value === lead) ? lead : 60
  };
}
function reminderLeadLabel(minutes) {
  const m = Number(minutes) || 60;
  if (m === 60) return "ساعة";
  if (m === 120) return "ساعتين";
  return `${m} دقيقة`;
}
function reminderLeftLabel(ms) {
  const d = formatDuration(Math.max(0, ms));
  return d.days > 0 ? `${d.days} يوم ${d.text}` : d.text;
}

/* ---------------- Browser notification helpers ---------------- */
function reminderPermission() {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission || "default";
}
function loadReminderLog() {
  try {
    const raw = localStorage.getItem(REMINDER_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}
function saveReminderLog(log) {
  try {
    const cutoff = Date.now() - 14 * 86400000;
    const pruned = {};
    Object.keys(log).forEach((k) => {
      if (Number(log[k]) > cutoff) pruned[k] = log[k];
    });
    localStorage.setItem(REMINDER_LOG_KEY, JSON.stringify(pruned));
  } catch (e) {}
}
function pushBrowserNotification(title, options = {}) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  try {
    const n = new Notification(title, {
      dir: "rtl",
      lang: "ar",
      tag: options.tag || "shiftsync-reminder",
      body: options.body || ""
    });
    n.onclick = () => {
      try { window.focus(); } catch (e) {}
      n.close();
    };
    return true;
  } catch (e) {
    // Some mobile browsers only allow notifications from a service worker;
    // the in-app toast still fires, so we just skip the system notification.
    return false;
  }
}

/* ---------------- Which reminder is due right now? ---------------- */
function dueShiftReminders(state, now, live) {
  const cfg = reminderSettings(state);
  if (!cfg.enabled) return [];
  const due = [];
  const t = now.getTime();
  const upcoming = upcomingShiftFor(state, now);

  if (upcoming) {
    const label = SHIFT_TYPES[upcoming.type].label;
    const startMs = upcoming.start.getTime();
    const leadMs = cfg.leadMinutes * 60000;
    if (t >= startMs - leadMs && t < startMs) {
      const left = reminderLeftLabel(startMs - t);
      const when = `${relativeDay(upcoming.dateKey, now)} عند ${timeLabel(upcoming.start)}`;
      due.push({
        key: `${upcoming.dateKey}:${upcoming.type}:before`,
        kind: "before",
        icon: "BellRing",
        title: `اقترب موعد شفتك ${label}`,
        body: `يبدأ ${when} · بعد ${left}`,
        message: `اقترب موعد شفتك ${label} — يبدأ ${when} (بعد ${left}).`
      });
    }
  }

  // "حان الموعد" is checked on the day itself: by the time the shift starts it
  // is the active shift, so it is no longer returned by upcomingShiftFor().
  const todayKey = keyOf(now);
  [todayKey, addDaysKey(todayKey, -1)].forEach((key) => {
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") return;
    const win = shiftWindow(state, key, a.type);
    if (!win) return;
    const startMs = win.start.getTime();
    if (t >= startMs && t < startMs + START_ALERT_WINDOW_MS) {
      const label = SHIFT_TYPES[a.type].label;
      const when = `${arabicDate(key, { noYear: true })} · ${timeLabel(win.start)}`;
      due.push({
        key: `${key}:${a.type}:start`,
        kind: "start",
        icon: "AlarmClock",
        title: `حان موعد شفتك ${label}`,
        body: when,
        message: `حان موعد شفتك ${label} — ${when}. يومًا موفقًا!`
      });
    }
  });

  if (live && live.active) {
    const leftMs = live.end.getTime() - t;
    if (leftMs > 0 && leftMs <= END_ALERT_WINDOW_MS) {
      const left = formatDuration(leftMs).text;
      const label = SHIFT_TYPES[live.type].label;
      due.push({
        key: `${live.dateKey}:${live.type}:end`,
        kind: "end",
        icon: "Clock3",
        title: `شارف شفتك ${label} على الانتهاء`,
        body: `بقي ${left} على نهاية الشفت · جهّز ملاحظات التسليم.`,
        message: `بقي ${left} على نهاية شفتك ${label}. جهّز ملاحظات التسليم.`
      });
    }
  }

  return due;
}

/* ---------------- Hook: fires reminders once each ---------------- */
function useShiftReminders({ state, live, now, showToast }) {
  const [permission, setPermission] = useState(reminderPermission);
  const logRef = useRef(null);
  if (logRef.current === null) logRef.current = loadReminderLog();

  useEffect(() => {
    const sync = () => setPermission(reminderPermission());
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    const due = dueShiftReminders(state, now, live);
    if (!due.length) return;
    const log = logRef.current;
    let changed = false;
    due.forEach((item) => {
      if (log[item.key]) return;
      log[item.key] = Date.now();
      changed = true;
      showToast(item.message, item.icon || "BellRing");
      pushBrowserNotification(item.title, { body: item.body, tag: item.key });
    });
    if (changed) saveReminderLog(log);
  }, [state, now, live, showToast]);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") {
      setPermission("unsupported");
      showToast("هذا المتصفح لا يدعم إشعارات النظام — ستصلك التنبيهات داخل التطبيق.", "BellOff");
      return "unsupported";
    }
    if (Notification.permission === "granted") {
      setPermission("granted");
      return "granted";
    }
    if (Notification.permission === "denied") {
      setPermission("denied");
      showToast("إشعارات المتصفح محظورة من إعداداته — التنبيهات ستصلك داخل التطبيق. فعّلها من أيقونة القفل بجانب العنوان.", "BellOff");
      return "denied";
    }
    try {
      const result = await new Promise((resolve) => {
        let settled = false;
        const done = (value) => {
          if (!settled) {
            settled = true;
            resolve(value || "default");
          }
        };
        const maybe = Notification.requestPermission(done);
        if (maybe && typeof maybe.then === "function") maybe.then(done).catch(() => done("default"));
      });
      setPermission(result);
      if (result === "granted") showToast("تم تفعيل إشعارات المتصفح — سنذكّرك قبل الشفت القادم.", "BellRing");
      else showToast("لم يُسمح بالإشعارات — ستصلك التنبيهات داخل التطبيق فقط.", "BellOff");
      return result;
    } catch (e) {
      showToast("تعذّر طلب إذن الإشعارات من المتصفح.", "AlertCircle");
      return "default";
    }
  }, [showToast]);

  const sendTest = useCallback(async () => {
    let perm = reminderPermission();
    if (perm === "default") perm = await requestPermission();
    setPermission(perm);
    const freshNow = new Date();
    const up = upcomingShiftFor(state, freshNow);
    const cfg = reminderSettings(state);
    const body = up
      ? `شفتك القادم ${SHIFT_TYPES[up.type].label} · ${relativeDay(up.dateKey, freshNow)} ${timeLabel(up.start)} — سنذكّرك قبل ${reminderLeadLabel(cfg.leadMinutes)}.`
      : "هذه تجربة إشعار من منسّق الورديات الذكي.";
    if (perm === "granted") {
      const sent = pushBrowserNotification("تنبيه تجريبي · منسّق الورديات", { body, tag: "shiftsync-test" });
      if (!sent) showToast("المتصفح لم يُظهر الإشعار هنا — ستصلك التنبيهات داخل التطبيق.", "BellOff");
      else showToast("أرسلنا إشعاراً تجريبياً — تحقق من مركز الإشعارات.", "BellRing");
    } else {
      showToast(body, "BellRing");
    }
  }, [state, requestPermission, showToast]);

  return {
    supported: typeof Notification !== "undefined",
    permission,
    requestPermission,
    sendTest
  };
}

/* ---------------- Today-page countdown strip ---------------- */
function NextShiftCountdown({ state, setState, now, live, reminders, push, showToast }) {
  const cfg = reminderSettings(state);
  const upcoming = upcomingShiftFor(state, now);
  const active = live && live.active ? live : null;
  if (!upcoming && !active) return null;

  const countingToStart = !!upcoming;
  const target = upcoming || active;
  const type = target.type;
  const meta = SHIFT_TYPES[type] || SHIFT_TYPES.OFF;
  const diffMs = countingToStart ? upcoming.start.getTime() - now.getTime() : active.end.getTime() - now.getTime();
  const left = formatDuration(Math.max(0, diffMs));
  const urgent = countingToStart && diffMs <= 60 * 60 * 1000;

  const prevEnd = countingToStart ? previousShiftEnd(state, upcoming.dateKey) : null;
  const span = prevEnd && countingToStart ? upcoming.start.getTime() - prevEnd.getTime() : 0;
  const progress = span > 0 ? clamp(((now.getTime() - prevEnd.getTime()) / span) * 100, 0, 100) : 0;

  const setEnabled = (value) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, remindersEnabled: value } }));
  };
  const toggleReminders = async () => {
    if (cfg.enabled) {
      setEnabled(false);
      showToast("تم إيقاف تنبيهات الشفت القادم.", "BellOff");
      return;
    }
    setEnabled(true);
    if (reminders.permission === "default") {
      reminders.requestPermission();
    } else if (reminders.permission === "unsupported") {
      showToast("تم تفعيل التنبيهات — ستصلك داخل التطبيق لأن المتصفح لا يدعم إشعارات النظام.", "BellRing");
    } else if (reminders.permission === "denied") {
      showToast("تم تفعيل التنبيه داخل التطبيق — إشعارات المتصفح محظورة من إعداداته.", "BellRing");
    } else {
      showToast(`تم تفعيل تنبيهات الشفت القادم — سنذكّرك قبل ${reminderLeadLabel(cfg.leadMinutes)}.`, "BellRing");
    }
  };
  const setLead = (value) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, reminderLeadMinutes: value } }));
    showToast(`سيصلك التذكير قبل ${reminderLeadLabel(value)} من بدء الشفت.`, "BellRing");
  };

  const detail = countingToStart
    ? `${relativeDay(upcoming.dateKey, now)} · ${arabicDate(upcoming.dateKey, { noYear: true })} · ${timeLabel(upcoming.start)} — ${timeLabel(upcoming.end)} (${formatHours(upcoming.hours)} ساعات)`
    : `${arabicDate(active.dateKey, { noYear: true })} · ${timeLabel(active.start)} — ${timeLabel(active.end)}`;

  let pushAction = null;
  if (cfg.enabled) {
    if (push && push.status === "checking") {
      pushAction = null;
    } else if (push && push.status === "active") {
      pushAction = (
        <span className="next-push-badge" title="تصلك التذكيرات من المتصفح حتى لو كان التطبيق مغلقاً">
          <Icon name="CheckCircle2" size={12} /> إشعارات مغلقة التطبيق مفعّلة
        </span>
      );
    } else if (push && push.status === "denied") {
      pushAction = <span className="text-[9.5px] muted">إشعارات المتصفح محظورة — التنبيهات تعمل داخل التطبيق.</span>;
    } else if (push && push.status === "ios-install") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={push.enable}>
          <Icon name="Bell" size={12} /> إشعارات مغلقة التطبيق (أضف للشاشة الرئيسية)
        </button>
      );
    } else if (push && push.status === "off") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={push.enable} disabled={push.busy}>
          <Icon name={push.busy ? "Loader2" : "Bell"} size={12} className={push.busy ? "animate-spin" : ""} /> تفعيل الإشعارات والتطبيق مغلق
        </button>
      );
    } else if (reminders.permission === "default") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={reminders.requestPermission}>
          <Icon name="Bell" size={12} /> تفعيل إشعارات المتصفح أيضاً
        </button>
      );
    } else if (reminders.permission === "denied") {
      pushAction = <span className="text-[9.5px] muted">إشعارات المتصفح محظورة — التنبيهات تعمل داخل التطبيق.</span>;
    }
  }

  return (
    <div className="panel next-strip anim" style={{ "--shift": meta.color }}>
      <div className="next-strip-main">
        <span className="next-strip-icon" style={{ background: meta.soft, color: meta.text }}>
          <TypeIcon type={type} size={19} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">{countingToStart ? "الشفت القادم" : "الشفت الحالي"}</span>
            <ShiftBadge type={type} code={target.code} size="sm" />
            {urgent ? <span className="next-soon"><span className="dot-live" /> قريب</span> : null}
          </div>
          <p className="text-[11.5px] muted mt-1 leading-relaxed">
            {detail}
            {target.code ? ` · ${ZONE_CODES[target.code]?.label || target.code}` : ""}
          </p>
        </div>
      </div>

      <div className="next-strip-count">
        <span className="text-[10px] muted leading-none">{countingToStart ? "يبدأ بعد" : "ينتهي بعد"}</span>
        <span className="countdown display-title next-strip-time">
          {left.days > 0 ? <span className="next-strip-days">{left.days} يوم </span> : null}
          {left.text}
        </span>
      </div>

      <div className="next-strip-remind">
        <button
          type="button"
          className={`btn btn-sm ${cfg.enabled ? "btn-primary" : "btn-secondary"}`}
          onClick={toggleReminders}
          aria-pressed={cfg.enabled}
        >
          <Icon name={cfg.enabled ? "BellRing" : "BellOff"} size={14} />
          {cfg.enabled ? "التنبيهات مفعّلة" : "تفعيل التنبيه"}
        </button>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] muted">ذكّرني قبل</span>
          <Segmented size="sm" value={cfg.leadMinutes} onChange={setLead} options={REMINDER_LEADS} />
        </div>
        {pushAction}
      </div>

      {countingToStart && span > 0 ? (
        <div className="next-strip-track" aria-hidden="true">
          <div className="next-strip-fill" style={{ width: `${progress}%`, background: meta.color }} />
        </div>
      ) : null}
    </div>
  );
}
