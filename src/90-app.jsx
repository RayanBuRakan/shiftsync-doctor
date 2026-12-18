/* ============================================================
   App shell
   ============================================================ */
const TABS = [
  { id: "today", label: "اليوم", icon: "LayoutDashboard" },
  { id: "calendar", label: "الجدول", icon: "CalendarDays" },
  { id: "import", label: "الاستيراد", icon: "FileSpreadsheet" },
  { id: "beds", label: "الأسرّة", icon: "BedDouble" },
  { id: "swap", label: "التبديل", icon: "ArrowLeftRight" },
  { id: "leaves", label: "الإجازات", icon: "Palmtree" },
  { id: "reports", label: "الحصاد", icon: "BarChart3" }
];

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

const THEMES = [
  { id: "auto", label: "تلقائي", icon: "Monitor" },
  { id: "light", label: "فاتح", icon: "Sun" },
  { id: "dark", label: "داكن", icon: "Moon" },
  { id: "hospital-night", label: "ليل المستشفى", icon: "MoonStar" },
  { id: "calm-morning", label: "صباح هادئ", icon: "Coffee" },
  { id: "clinical-blue", label: "أزرق سريري", icon: "Droplets" }
];

function useTheme(theme) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const mood = (theme && theme.startsWith && ["hospital-night","calm-morning","clinical-blue"].includes(theme)) ? theme : "";
      const isMood = !!mood;
      const dark = theme === "dark" || theme === "hospital-night" || (theme === "auto" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      if (mood) document.documentElement.setAttribute("data-mood", mood);
      else document.documentElement.removeAttribute("data-mood");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? (mood === "hospital-night" ? "#0b1020" : "#081214") : (mood === "calm-morning" ? "#f7f8f3" : mood === "clinical-blue" ? "#f3f7fb" : "#f2f6f6"));
    };
    apply();
    if (theme === "auto") {
      media.addEventListener ? media.addEventListener("change", apply) : media.addListener(apply);
      return () => {
        media.removeEventListener ? media.removeEventListener("change", apply) : media.removeListener(apply);
      };
    }
  }, [theme]);
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
        <Icon name={toast.icon || "CheckCircle2"} size={15} />
      </span>
      <span className="text-[11.5px] leading-relaxed flex-1">{toast.message}</span>
      {toast.undo ? (
        <button className="btn btn-ghost btn-sm shrink-0" onClick={() => { toast.undo(); onClose(); }}>
          <Icon name="Undo2" size={13} /> تراجع
        </button>
      ) : (
        <button className="btn btn-ghost btn-icon btn-sm shrink-0" onClick={onClose} aria-label="إغلاق التنبيه"><Icon name="X" size={14} /></button>
      )}
    </div>
  );
}

function WelcomeScreen({ onClose, name }) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" style={{ background: "rgba(8,18,20,.55)", backdropFilter: "blur(8px)" }}>
      <div className="w-full max-w-md rounded-[28px] p-6 sm:p-8 text-center animate-page" style={{ background: "var(--surface)", border: "1px solid var(--border)", boxShadow: "0 24px 80px rgba(0,0,0,.22)" }}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl mb-4" style={{ background: "linear-gradient(145deg, #0f766e, #14b8a6)", color: "#ecfeff", boxShadow: "0 10px 28px rgba(15,118,110,.28)" }}>
          <Icon name="Stethoscope" size={30} />
        </div>
        <p className="text-[11px] font-medium tracking-wide" style={{ color: "var(--accent)" }}>أهلاً بك في منسّق الورديات الذكي</p>
        <h2 className="display-title text-[28px] sm:text-[34px] leading-tight mt-2" style={{ color: "var(--text)" }}>
          مرحبًا، {name || "يا دكتور"}
        </h2>
        <p className="text-[12.5px] leading-relaxed mt-3 muted max-w-[30ch] mx-auto">
          يوم عمل أوضح، وتسليم أسهل، وتوازن أفضل — كل شيء جاهز لك.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-2 text-[10px]">
          {[
            { icon: "CalendarDays", label: "جدولك" },
            { icon: "BedDouble", label: "أسرّتك" },
            { icon: "ClipboardList", label: "تسليمك" }
          ].map((item) => (
            <div key={item.label} className="rounded-2xl px-2 py-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
                <Icon name={item.icon} size={15} />
              </div>
              <span className="font-medium" style={{ color: "var(--text-soft)" }}>{item.label}</span>
            </div>
          ))}
        </div>
        <button className="btn btn-primary w-full justify-center mt-6 !py-3 !text-[13px]" onClick={onClose}>
          <Icon name="ArrowLeft" size={16} /> ابدأ يومك
        </button>
        <p className="text-[9px] muted mt-3">بياناتك محفوظة على جهازك ويمكنك تفعيل المزامنة السحابية من الإعدادات.</p>
      </div>
    </div>
  );
}

function App() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const now = useNow(1000);
  const [tab, setTab] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return TABS.some((t) => t.id === hash) ? hash : "today";
  });
  const [toast, setToast] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [shiftDate, setShiftDate] = useState(null);
  const [rotationEditing, setRotationEditing] = useState(null);
  const [handover, setHandover] = useState(null);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return true;
      const p = JSON.parse(raw);
      return !(p && p.meta && p.meta.welcomed);
    } catch (e) {
      return true;
    }
  });
  const toastTimer = useRef(null);

  const live = activeShiftFor(state, now);
  const themeMode = state.settings.theme || "auto";
  useTheme(themeMode);

  const showToast = useCallback((message, icon = "CheckCircle2", undo = null) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, icon, undo, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), undo ? 8000 : 4500);
  }, []);

  const cloud = useCloudSync(state, setState, showToast);
  const reminders = useShiftReminders({ state, live, now, showToast });
  const push = useBackgroundPush({ state, setState, showToast });

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
      catch (e) { console.warn("Local save failed", e); }
    }, 250);
    return () => clearTimeout(id);
  }, [state]);

  // Write the latest state immediately when the app is hidden or closed, so
  // a quick edit right before leaving the app is never lost.
  useEffect(() => {
    const flush = () => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(stateRef.current)); } catch (e) {}
    };
    const onHidden = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  // Keep the active tab visible in the horizontally scrollable nav (iPhone width).
  useEffect(() => {
    const el = document.querySelector(".tab-btn.active");
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [tab]);

  const saveNow = useCallback(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }, [state]);

  const navigate = useCallback((next) => {
    if (!TABS.some((t) => t.id === next)) return;
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openShiftModal = useCallback((key) => setShiftDate(key), []);
  const openRotationModal = useCallback((rot) => setRotationEditing(rot), []);

  const openHandover = useCallback(() => {
    const target = shiftForHandover(state, now, live);
    if (!target) {
      showToast("لا توجد وردية منتهية لتسليمها بعد.", "ClipboardList");
      return;
    }
    setHandover({ ...target, auto: false, snapshot: buildHandoverSnapshot(state, now, target) });
  }, [state, now, live, showToast]);

  const closeHandover = useCallback(() => {
    const current = handover;
    if (current && current.end && new Date(current.end).getTime() <= Date.now()) {
      setState((prev) => {
        const seen = prev.meta?.handoverSeen || [];
        if (seen.includes(current.dateKey)) return prev;
        return { ...prev, meta: { ...prev.meta, handoverSeen: [...seen, current.dateKey] } };
      });
    }
    setHandover(null);
  }, [handover]);

  const closeWelcome = useCallback(() => {
    setWelcomeOpen(false);
    setState((prev) => ({
      ...prev,
      meta: { ...prev.meta, welcomed: true }
    }));
  }, []);

  // Auto-discharge beds 30 minutes after the latest ended shift.
  useEffect(() => {
    if (!state.settings.autoDischarge) return;
    let cancelled = false;
    const check = () => {
      if (cancelled) return;
      const current = new Date();
      const today = keyOf(current);
      const activeNow = activeShiftFor(state, current);
      let ended = null;
      for (let i = 0; i <= 2; i++) {
        const key = addDaysKey(today, -i);
        const a = getAssignment(state, key);
        if (!a || a.type === "OFF") continue;
        const win = shiftWindow(state, key, a.type);
        if (!win) continue;
        const autoAt = new Date(win.end.getTime() + 30 * 60000);
        if (current >= autoAt && current < new Date(win.end.getTime() + 6 * 3600000)) {
          // Do not wipe the board in the middle of a newer, still-active shift.
          if (activeNow && activeNow.active && activeNow.start > win.end) continue;
          if (!ended || win.end > ended.end) ended = { key, end: win.end };
        }
      }
      if (!ended) return;
      if ((state.meta?.autoCleared || []).includes(ended.key)) return;
      const occupied = state.beds.some((b) => b.occupied);
      setState((prev) => {
        if ((prev.meta?.autoCleared || []).includes(ended.key)) return prev;
        return {
          ...prev,
          beds: prev.beds.map((b) => ({ ...b, occupied: false, code: null, note: "", since: null })),
          meta: { ...prev.meta, autoCleared: [...(prev.meta?.autoCleared || []), ended.key] }
        };
      });
      if (occupied) {
        showToast("تم تفريغ جميع الأسرّة تلقائياً بعد نهاية الشفت بنصف ساعة.", "TimerReset");
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, [state.settings.autoDischarge, state.shifts, state.beds, state.meta?.autoCleared, showToast]);

  // Handover popup is opened manually from the beds tab ("تسليم الشفت" button).

  const cycleTheme = () => {
    const order = THEMES.map((t) => t.id);
    const next = order[(order.indexOf(themeMode) + 1) % order.length] || "auto";
    setState((prev) => ({ ...prev, settings: { ...prev.settings, theme: next } }));
  };
  const themeInfo = THEMES.find((t) => t.id === themeMode) || THEMES[0];
  const notifications = notificationItems(state, now, live);
  const urgentCount = notifications.filter((n) => n.tone === "danger" || n.tone === "warn").length;
  const activeTab = TABS.find((t) => t.id === tab) || TABS[0];
  const headerUpcoming = upcomingShiftFor(state, now);
  const headerLeft = headerUpcoming ? formatDuration(headerUpcoming.start - now) : null;
  const headerCountdownText = headerLeft ? (headerLeft.days > 0 ? `${headerLeft.days} يوم ${headerLeft.text}` : headerLeft.text) : "";

  return (
    <div className="min-h-screen">
      <div className="nav-shell">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
          <header className="app-header flex items-center justify-between gap-3 py-3">
            <button className="flex items-center gap-3 text-right min-w-0" onClick={() => navigate("today")} aria-label="الرئيسية">
              <HeaderLogo />
              <div className="min-w-0">
                <h1 className="display-title text-[14.5px] sm:text-[16px] font-semibold leading-tight truncate">منسّق الورديات الذكي</h1>
                <p className="text-[9.5px] sm:text-[10.5px] muted mt-0.5 truncate">للطبيب · شفتات، أداء، وتوازن حياة</p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {headerUpcoming ? (
                <button
                  className="btn btn-secondary btn-sm !px-2.5 next-header-chip"
                  onClick={() => navigate("today")}
                  title={`الشفت القادم ${SHIFT_TYPES[headerUpcoming.type].label} — ${relativeDay(headerUpcoming.dateKey, now)} ${timeLabel(headerUpcoming.start)}`}
                  aria-label={`الشفت القادم بعد ${headerCountdownText}`}
                >
                  <TypeIcon type={headerUpcoming.type} size={14} />
                  <span className="countdown text-[11px] font-semibold">{headerCountdownText}</span>
                </button>
              ) : null}
              <CloudStatusChip cloud={cloud} onClick={() => setSettingsOpen(true)} />
              <button className="btn btn-secondary btn-sm !px-2.5" onClick={cycleTheme} title={`المظهر: ${themeInfo.label}`}>
                <Icon name={themeInfo.icon} size={15} />
                <span className="hidden sm:inline text-[10.5px]">{themeInfo.label}</span>
              </button>
              <button className="btn btn-secondary btn-icon btn-sm relative" onClick={() => setNotificationsOpen(true)} aria-label="التنبيهات">
                <Icon name="Bell" size={16} />
                {urgentCount > 0 ? <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-bold text-white" style={{ background: "var(--danger)" }}>{urgentCount}</span> : null}
              </button>
              <button className="flex items-center gap-2 rounded-xl pr-1 pl-2 py-1 transition hover:bg-[var(--surface-muted)]" onClick={() => setSettingsOpen(true)}>
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] text-[11px] font-semibold" style={{ background: "linear-gradient(140deg, var(--accent-soft), var(--surface-muted))", color: "var(--accent)", border: "1px solid var(--border)" }}>{initials(state.doctor.name)}</span>
                <span className="hidden lg:block text-right">
                  <span className="block text-[10.5px] font-medium leading-tight">{state.doctor.name}</span>
                  <span className="block text-[8.5px] muted mt-0.5">{state.doctor.specialty}</span>
                </span>
                <Icon name="ChevronDown" size={12} className="hidden lg:block muted" />
              </button>
            </div>
          </header>

          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-2 -mx-0.5 px-0.5" aria-label="التنقل الرئيسي">
            {TABS.map((t) => (
              <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => navigate(t.id)} aria-current={tab === t.id ? "page" : undefined}>
                <Icon name={t.icon} size={15} />
                <span>{t.label}</span>
              </button>
            ))}
            <div className="hidden sm:flex items-center gap-1.5 mr-auto text-[9px] muted pr-3">
              <Icon name={activeTab.icon} size={11} />
              {activeTab.label}
            </div>
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-3 sm:px-5 pb-16">
        {tab === "today" ? <TodayPage state={state} setState={setState} now={now} live={live} navigate={navigate} showToast={showToast} openShiftModal={openShiftModal} openRotationModal={openRotationModal} openHandover={openHandover} reminders={reminders} push={push} /> : null}
        {tab === "calendar" ? <CalendarPage state={state} setState={setState} now={now} showToast={showToast} openShiftModal={openShiftModal} openRotationModal={openRotationModal} navigate={navigate} /> : null}
        {tab === "import" ? <ImportPage state={state} setState={setState} now={now} showToast={showToast} navigate={navigate} /> : null}
        {tab === "beds" ? <BedsPage state={state} setState={setState} now={now} live={live} showToast={showToast} openHandover={openHandover} /> : null}
        {tab === "swap" ? <SwapPage state={state} setState={setState} now={now} live={live} showToast={showToast} navigate={navigate} /> : null}
        {tab === "leaves" ? <LeavesPage state={state} now={now} /> : null}
        {tab === "reports" ? <ReportsPage state={state} setState={setState} now={now} showToast={showToast} saveNow={saveNow} /> : null}
      </main>

      <footer className="app-footer mx-auto max-w-[1440px] px-4 sm:px-5 pb-8">
        <div className="border-t pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[9.5px] muted" style={{ borderColor: "var(--border)" }}>
          <span className="inline-flex items-center gap-1.5"><Icon name="HeartPulse" size={12} /> صُمّم بعناية لطبيب واحد · بياناتك محفوظة محليًا ومزامنة اختياريًا</span>
          <span className="inline-flex items-center gap-2"><span>أداة تنظيمية وليست سجلاً طبياً</span><span className="opacity-30">·</span><span className="num">v{APP_VERSION}</span></span>
        </div>
      </footer>

      <ShiftEditorModal state={state} setState={setState} dateKey={shiftDate} open={!!shiftDate} onClose={() => setShiftDate(null)} showToast={showToast} />
      <RotationEditorModal rotation={rotationEditing} open={!!rotationEditing} onClose={() => setRotationEditing(null)} setState={setState} state={state} now={now} showToast={showToast} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} state={state} setState={setState} showToast={showToast} now={now} cloud={cloud} reminders={reminders} push={push} />
      <NotificationsModal open={notificationsOpen} onClose={() => setNotificationsOpen(false)} state={state} now={now} live={live} navigate={navigate} reminders={reminders} push={push} />
      {welcomeOpen ? <WelcomeScreen onClose={closeWelcome} name={state.doctor?.name} /> : null}
      <HandoverModal handover={handover} onClose={closeHandover} showToast={showToast} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("App error", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="panel panel-pad max-w-md w-full text-center">
            <span className="icon-box icon-box-lg mx-auto" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}><Icon name="AlertTriangle" size={22} /></span>
            <h1 className="font-display text-lg font-semibold mt-4">حدث خطأ غير متوقع</h1>
            <p className="text-[12px] muted mt-2 leading-relaxed">أعد تحميل الصفحة للمتابعة. بياناتك المحفوظة لن تُحذف.</p>
            <button className="btn btn-primary mt-5" onClick={() => window.location.reload()}><Icon name="RefreshCw" size={15} /> إعادة التحميل</button>
            <details className="mt-4 text-right">
              <summary className="text-[10px] muted cursor-pointer">تفاصيل الخطأ</summary>
              <pre className="text-[9px] mt-2 p-2 rounded-lg overflow-auto" style={{ background: "var(--surface-muted)", direction: "ltr" }}>{String(this.state.error?.stack || this.state.error)}</pre>
            </details>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
