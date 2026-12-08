/* ============================================================
   Firebase cloud sync (Firestore + Auth)
   Local-first: the app works fully without the cloud; the cloud
   adds a live backup that follows the doctor between devices.
   ============================================================ */

const CLOUD_META_KEY = "shiftsync-cloud-meta-v1";
const CLOUD_DEVICE_KEY = "shiftsync-device-id";
const CLOUD_SETTLE_MS = 1500;

function cloudDeviceId() {
  try {
    let id = localStorage.getItem(CLOUD_DEVICE_KEY);
    if (!id) {
      id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem(CLOUD_DEVICE_KEY, id);
    }
    return id;
  } catch (e) {
    return "dev_session";
  }
}

function readCloudMeta() {
  try { return JSON.parse(localStorage.getItem(CLOUD_META_KEY) || "{}") || {}; } catch (e) { return {}; }
}
function writeCloudMeta(patch) {
  try { localStorage.setItem(CLOUD_META_KEY, JSON.stringify({ ...readCloudMeta(), ...patch })); } catch (e) {}
}

// Content signature used for last-write-wins. Metadata such as the welcome
// flag is device-specific, so it must not make an untouched device look
// "newer" than the cloud (and overwrite it on first sign-in).
function cloudContentSignature(state) {
  try {
    if (!state || typeof state !== "object") return "";
    const { meta, ...rest } = state;
    return JSON.stringify(rest);
  } catch (e) {
    return "";
  }
}

function cloudErrorText(error) {
  const code = (error && (error.code || error.message)) || "";
  if (code.indexOf("operation-not-allowed") !== -1) {
    return "طريقة تسجيل الدخول غير مفعّلة في Firebase. فعّل Google أو الدخول المجهول من Authentication ← Sign-in method.";
  }
  if (code.indexOf("unauthorized-domain") !== -1) {
    return "هذا النطاق غير مصرّح في Firebase Auth. أضف localhost من Authentication ← Settings ← Authorized domains، أو شغّل التطبيق عبر start.command.";
  }
  if (code.indexOf("popup-closed-by-user") !== -1 || code.indexOf("cancelled-popup-request") !== -1) {
    return "أُغلقت نافذة تسجيل الدخول قبل إكمالها.";
  }
  if (code.indexOf("popup-blocked") !== -1) {
    return "منع المتصفح النافذة المنبثقة. اسمح بالنوافذ ثم أعد المحاولة.";
  }
  if (code.indexOf("credential-already-in-use") !== -1) {
    return "حساب Google هذا مرتبط بجلسة أخرى. سجّل الخروج ثم ادخل بـ Google.";
  }
  if (code.indexOf("permission-denied") !== -1) {
    return "قواعد Firestore تمنع الوصول. طبّق القواعد الموجودة في firestore.rules.";
  }
  if (code.indexOf("failed-precondition") !== -1 || code.indexOf("does not exist") !== -1) {
    return "قاعدة Firestore غير مُنشأة بعد. أنشئ Firestore Database (وضع Native) من Firebase Console.";
  }
  if (code.indexOf("unavailable") !== -1 || code.indexOf("network-request-failed") !== -1) {
    return "تعذّر الاتصال بالشبكة. بياناتك محفوظة محليًا وستُزامن عند عودة الاتصال.";
  }
  if (code.indexOf("too large") !== -1 || code.indexOf("maximum") !== -1) {
    return "حجم البيانات يتجاوز حد Firestore (1MB). صدّر نسخة JSON وقلّل السجلات القديمة.";
  }
  return (error && error.message) ? String(error.message) : "حدث خطأ غير متوقع أثناء المزامنة.";
}

function useCloudSync(state, setState, showToast) {
  const [status, setStatus] = useState(() => {
    if (typeof window === "undefined" || !window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey) return "off";
    if (!window.firebase || !window.firebase.initializeApp) return "unavailable";
    return "connecting";
  });
  const [user, setUser] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => readCloudMeta().lastSyncedAt || null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [syncReady, setSyncReady] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(null);

  const stateRef = useRef(state);
  const userRef = useRef(null);
  const docRef = useRef(null);
  const authRef = useRef(null);
  const unsubDocRef = useRef(null);
  const deviceRef = useRef(cloudDeviceId());
  const localUpdatedRef = useRef(Number(readCloudMeta().localUpdated) || 0);
  const lastPushedRef = useRef(null);
  const appliedStateRef = useRef(null);
  const mountedRef = useRef(false);
  const readyRef = useRef(false);
  const conflictRef = useRef(null);
  const lastContentRef = useRef(cloudContentSignature(state));

  conflictRef.current = conflict;

  stateRef.current = state;

  const applyRemote = useCallback((data) => {
    if (!data || !data.state || !data.state.rotations || !data.state.shifts) return false;
    appliedStateRef.current = data.state;
    lastPushedRef.current = JSON.stringify(data.state);
    localUpdatedRef.current = Number(data.updatedAt) || Date.now();
    writeCloudMeta({ localUpdated: localUpdatedRef.current, lastSyncedAt: Date.now() });
    setState(data.state);
    setLastSyncedAt(Date.now());
    setStatus("synced");
    setError(null);
    return true;
  }, [setState]);

  const pushState = useCallback(async (serialized, silent) => {
    const doc = docRef.current;
    if (!doc || !userRef.current) return false;
    if (!serialized) serialized = JSON.stringify(stateRef.current);
    if (serialized.length > 900000) {
      setStatus("error");
      setError("حجم البيانات يقترب من حد Firestore (1MB).");
      return false;
    }
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    const updatedAt = Date.now();
    const previousPushed = lastPushedRef.current;
    lastPushedRef.current = serialized;
    localUpdatedRef.current = updatedAt;
    writeCloudMeta({ localUpdated: updatedAt });
    if (offline) setStatus("offline"); else setStatus("syncing");
    const write = doc.set({
      state: JSON.parse(serialized),
      updatedAt,
      device: deviceRef.current,
      clientAt: new Date().toISOString(),
      appVersion: typeof APP_VERSION !== "undefined" ? APP_VERSION : 1
    });
    const succeed = () => {
      writeCloudMeta({ lastSyncedAt: Date.now() });
      setLastSyncedAt(Date.now());
      setStatus("synced");
      setError(null);
      if (!silent) showToast("تمت مزامنة بياناتك سحابيًا.", "CloudUpload");
    };
    // Offline writes are queued by Firestore's local persistence and sent
    // automatically when the device reconnects. Don't block the UI on them.
    if (offline) {
      write.then(succeed).catch((e) => {
        lastPushedRef.current = previousPushed;
        setStatus("error");
        setError(cloudErrorText(e));
      });
      return true;
    }
    try {
      await write;
      succeed();
      return true;
    } catch (e) {
      lastPushedRef.current = previousPushed;
      setStatus("error");
      setError(cloudErrorText(e));
      if (!silent) showToast(cloudErrorText(e), "CloudOff");
      return false;
    }
  }, [showToast]);

  const reconcile = useCallback(async (doc) => {
    const snap = await doc.get();
    const currentUser = userRef.current;
    if (!currentUser) return;
    const remote = snap.exists ? snap.data() : null;
    const remoteState = remote && remote.state && remote.state.rotations && remote.state.shifts ? remote.state : null;
    const remoteUpdated = Number(remote && remote.updatedAt) || 0;
    const localUpdated = Number(localUpdatedRef.current) || 0;
    const meta = readCloudMeta();
    const firstLink = meta.accountUid !== currentUser.uid;

    if (remoteState) {
      const sameContent = cloudContentSignature(remoteState) === cloudContentSignature(stateRef.current);
      // First time this browser links this account: never silently overwrite
      // a real cloud copy. If this device has genuine local edits, let the
      // doctor choose which copy wins.
      if (firstLink && localUpdated > 0 && !sameContent) {
        const localState = stateRef.current;
        const pending = {
          remote: remote,
          remoteUpdatedAt: remoteUpdated,
          localUpdatedAt: localUpdated,
          remoteDoctor: (remoteState.doctor && remoteState.doctor.name) || "—",
          localDoctor: (localState.doctor && localState.doctor.name) || "—",
          remoteShifts: Object.keys(remoteState.shifts || {}).length,
          localShifts: Object.keys(localState.shifts || {}).length
        };
        conflictRef.current = pending;
        setConflict(pending);
        setStatus("conflict");
        return;
      }
      if (sameContent) {
        // Same schedule on both sides — just link the account, keep local meta.
        lastPushedRef.current = JSON.stringify(stateRef.current);
      } else if (firstLink || remoteUpdated > localUpdated) {
        if (applyRemote(remote)) {
          if (firstLink) {
            showToast("تم تحميل نسخة السحابة لهذا الحساب.", "CloudDownload");
          } else {
            showToast("تم استلام أحدث نسخة من السحابة على هذا الجهاز.", "CloudDownload");
          }
        }
      } else if (remoteUpdated < localUpdated) {
        await pushState(JSON.stringify(stateRef.current), true);
      } else {
        applyRemote(remote);
      }
    } else {
      await pushState(JSON.stringify(stateRef.current), true);
    }
    if (!userRef.current) return;
    writeCloudMeta({ accountUid: currentUser.uid });
    readyRef.current = true;
    setSyncReady(true);
  }, [applyRemote, pushState, showToast]);

  // Initialize Firebase once and follow the auth session.
  useEffect(() => {
    if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey || !window.firebase) return;
    let app;
    try {
      app = window.firebase.apps && window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(window.FIREBASE_CONFIG);
    } catch (e) {
      setStatus("error");
      setError(cloudErrorText(e));
      return;
    }
    const auth = window.firebase.auth ? window.firebase.auth(app) : null;
    const db = window.firebase.firestore ? window.firebase.firestore(app) : null;
    if (!auth || !db) {
      setStatus("unavailable");
      setError("لم يتم تحميل وحدات Firebase المطلوبة (Auth وFirestore).");
      return;
    }
    authRef.current = auth;
    try { db.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}

    const unsubscribeAuth = auth.onAuthStateChanged(async (nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      readyRef.current = false;
      setSyncReady(false);
      conflictRef.current = null;
      setConflict(null);
      if (unsubDocRef.current) { unsubDocRef.current(); unsubDocRef.current = null; }
      if (!nextUser) {
        docRef.current = null;
        setStatus("signed-out");
        return;
      }
      const doc = db.collection("users").doc(nextUser.uid);
      docRef.current = doc;
      setStatus("syncing");
      try {
        await reconcile(doc);
      } catch (e) {
        setStatus("error");
        setError(cloudErrorText(e));
      }
      unsubDocRef.current = doc.onSnapshot((snap) => {
        if (conflictRef.current) return;
        if (!snap.exists) return;
        const data = snap.data();
        if (!data || !data.state) return;
        if (data.device === deviceRef.current) return;
        if (Number(data.updatedAt || 0) <= (localUpdatedRef.current || 0)) return;
        if (applyRemote(data)) {
          showToast("تم تحديث البيانات من جهاز آخر.", "CloudDownload");
        }
      }, (err) => {
        setStatus("error");
        setError(cloudErrorText(err));
      });
    });

    const goOffline = () => setStatus((prev) => (prev === "synced" || prev === "syncing" ? "offline" : prev));
    const goOnline = () => {
      setStatus((prev) => (prev === "offline" ? "synced" : prev));
      if (userRef.current) {
        const current = JSON.stringify(stateRef.current);
        if (current !== lastPushedRef.current) pushState(current, true);
      }
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    return () => {
      unsubscribeAuth();
      if (unsubDocRef.current) unsubDocRef.current();
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [applyRemote, reconcile, showToast, pushState]);

  // Remember when the local copy was last edited (used for last-write-wins).
  // Only real schedule/content changes count: meta-only updates (welcome flag,
  // handover hints, …) must not make a fresh device look newer than the cloud.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      lastContentRef.current = cloudContentSignature(state);
      return;
    }
    if (state === appliedStateRef.current) {
      lastContentRef.current = cloudContentSignature(state);
      return;
    }
    const signature = cloudContentSignature(state);
    if (signature === lastContentRef.current) return;
    lastContentRef.current = signature;
    localUpdatedRef.current = Date.now();
    writeCloudMeta({ localUpdated: localUpdatedRef.current });
  }, [state]);

  // Debounced upload after local edits.
  useEffect(() => {
    if (state === appliedStateRef.current) {
      appliedStateRef.current = null;
      return;
    }
    if (!userRef.current || !syncReady) return;
    const serialized = JSON.stringify(state);
    if (serialized === lastPushedRef.current) return;
    const id = setTimeout(() => {
      const current = JSON.stringify(stateRef.current);
      if (current !== serialized) return;
      if (current === lastPushedRef.current) return;
      pushState(current);
    }, CLOUD_SETTLE_MS);
    return () => clearTimeout(id);
  }, [state, user, syncReady, pushState]);

  // Flush pending edits when the app goes to the background. Mobile Safari
  // can freeze timers before the debounce fires, losing the last edit.
  useEffect(() => {
    const flush = () => {
      if (!readyRef.current || !userRef.current || !docRef.current) return;
      const current = JSON.stringify(stateRef.current);
      if (current === lastPushedRef.current) return;
      pushState(current, true);
    };
    const onHidden = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", flush);
    };
  }, [pushState]);

  // Safety check: if an unauthenticated read of the users collection succeeds,
  // the deployed Firestore rules are open to the public. Warn the doctor.
  useEffect(() => {
    const projectId = window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.projectId;
    if (!projectId || typeof fetch !== "function") return;
    let cancelled = false;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/users?pageSize=1`;
    fetch(url, { method: "GET" }).then((res) => {
      if (!cancelled) setRulesOpen(!!res.ok);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const signInGoogle = useCallback(async () => {
    const auth = authRef.current;
    if (!auth) return;
    setBusy(true);
    setError(null);
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await auth.signInWithPopup(provider);
      showToast("تم تسجيل الدخول — المزامنة السحابية مفعّلة.", "Cloud");
    } catch (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) {
        try {
          await auth.signInWithRedirect(provider);
          return;
        } catch (inner) {
          setError(cloudErrorText(inner));
          showToast(cloudErrorText(inner), "TriangleAlert");
        }
      } else {
        setError(cloudErrorText(e));
        showToast(cloudErrorText(e), "TriangleAlert");
      }
    } finally {
      setBusy(false);
    }
  }, [showToast]);

  const signInAnon = useCallback(async () => {
    const auth = authRef.current;
    if (!auth) return;
    setBusy(true);
    setError(null);
    try {
      await auth.signInAnonymously();
      showToast("تم تفعيل المزامنة المجهولة على هذا الجهاز.", "Cloud");
    } catch (e) {
      setError(cloudErrorText(e));
      showToast(cloudErrorText(e), "TriangleAlert");
    } finally {
      setBusy(false);
    }
  }, [showToast]);

  const linkGoogle = useCallback(async () => {
    const auth = authRef.current;
    const current = auth && auth.currentUser;
    if (!current) return signInGoogle();
    setBusy(true);
    setError(null);
    try {
      await current.linkWithPopup(new window.firebase.auth.GoogleAuthProvider());
      setUser(auth.currentUser);
      showToast("تم ربط الحساب بـ Google — بياناتك ستتزامن بين أجهزتك.", "Link2");
    } catch (e) {
      setError(cloudErrorText(e));
      showToast(cloudErrorText(e), "TriangleAlert");
    } finally {
      setBusy(false);
    }
  }, [showToast, signInGoogle]);

  const signOut = useCallback(async () => {
    const auth = authRef.current;
    if (!auth) return;
    try {
      await auth.signOut();
      showToast("تم تسجيل الخروج. بياناتك ما زالت محفوظة على هذا الجهاز.", "LogOut");
    } catch (e) {
      showToast(cloudErrorText(e), "TriangleAlert");
    }
  }, [showToast]);

  const syncNow = useCallback(async () => {
    if (conflictRef.current) {
      showToast("اختر النسخة التي تريد الاحتفاظ بها أولًا.", "GitCompare");
      return;
    }
    setBusy(true);
    await pushState(JSON.stringify(stateRef.current));
    setBusy(false);
  }, [pushState, showToast]);

  const restoreFromCloud = useCallback(async () => {
    const doc = docRef.current;
    if (!doc) return;
    if (conflictRef.current) {
      showToast("اختر النسخة التي تريد الاحتفاظ بها أولًا.", "GitCompare");
      return;
    }
    setBusy(true);
    try {
      const snap = await doc.get();
      const remote = snap.exists ? snap.data() : null;
      if (!remote || !remote.state) {
        showToast("لا توجد نسخة سحابية بعد.", "CloudOff");
        return;
      }
      if (Number(remote.updatedAt || 0) <= (localUpdatedRef.current || 0)) {
        showToast("نسخة السحابة ليست أحدث من بياناتك الحالية.", "ShieldCheck");
        return;
      }
      if (applyRemote(remote)) {
        showToast("تمت استعادة أحدث نسخة من السحابة.", "CloudDownload");
      }
    } catch (e) {
      showToast(cloudErrorText(e), "TriangleAlert");
    } finally {
      setBusy(false);
    }
  }, [applyRemote, showToast]);

  // Resolve a first-link conflict: either adopt the cloud copy or upload the
  // copy that lives on this device. Nothing is uploaded before the choice.
  const resolveConflict = useCallback(async (choice) => {
    const pending = conflictRef.current;
    const currentUser = userRef.current;
    if (!pending || !docRef.current || !currentUser) return;
    setBusy(true);
    try {
      let ok = true;
      if (choice === "local") {
        ok = await pushState(JSON.stringify(stateRef.current), true);
        if (ok) showToast("تم رفع نسخة هذا الجهاز إلى السحابة.", "CloudUpload");
      } else {
        ok = applyRemote(pending.remote);
        if (ok) showToast("تم اعتماد نسخة السحابة على هذا الجهاز.", "CloudDownload");
      }
      if (!ok) {
        setStatus("error");
        return;
      }
      writeCloudMeta({ accountUid: currentUser.uid });
      conflictRef.current = null;
      setConflict(null);
      readyRef.current = true;
      setSyncReady(true);
      setStatus("synced");
    } catch (e) {
      setStatus("error");
      setError(cloudErrorText(e));
      showToast(cloudErrorText(e), "TriangleAlert");
    } finally {
      setBusy(false);
    }
  }, [applyRemote, pushState, showToast]);

  return {
    configured: status !== "off" && status !== "unavailable",
    status,
    user,
    lastSyncedAt,
    error,
    busy,
    conflict,
    rulesOpen,
    isAnonymous: !!(user && user.isAnonymous),
    fileProtocol: typeof location !== "undefined" && location.protocol === "file:",
    projectId: (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.projectId) || "",
    signInGoogle,
    signInAnon,
    linkGoogle,
    signOut,
    syncNow,
    restoreFromCloud,
    resolveConflict
  };
}

const CLOUD_STATUS_VIEW = {
  off: { icon: "CloudOff", label: "محلي فقط", color: "var(--text-faint)" },
  unavailable: { icon: "CloudOff", label: "السحابة غير متاحة", color: "var(--text-faint)" },
  connecting: { icon: "Cloud", label: "جارٍ الاتصال", color: "var(--text-faint)" },
  "signed-out": { icon: "Cloud", label: "مزامنة سحابية", color: "var(--text-soft)" },
  syncing: { icon: "CloudUpload", label: "جارٍ المزامنة", color: "var(--accent)" },
  synced: { icon: "Cloud", label: "متزامن", color: "var(--accent)" },
  offline: { icon: "WifiOff", label: "دون اتصال", color: "var(--warn)" },
  conflict: { icon: "GitCompare", label: "بانتظار اختيار النسخة", color: "var(--warn)" },
  error: { icon: "CloudOff", label: "مشكلة مزامنة", color: "var(--danger)" }
};

function CloudStatusChip({ cloud, onClick }) {
  const view = CLOUD_STATUS_VIEW[cloud.status] || CLOUD_STATUS_VIEW.off;
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 sm:px-2.5 text-[9.5px] transition hover:brightness-110"
      style={{ background: "var(--surface-muted)", border: "1px solid var(--border)", color: view.color }}
      title={cloud.user ? (cloud.user.email || "حساب مجهول") : "اضغط لتفعيل المزامنة السحابية"}
    >
      <Icon name={view.icon} size={12} className={cloud.status === "syncing" ? "animate-spin" : ""} />
      <span className="hidden md:inline">{view.label}</span>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: cloud.status === "synced" ? "#10b981" : cloud.status === "error" ? "var(--danger)" : cloud.status === "conflict" ? "var(--warn)" : "var(--text-faint)" }} />
    </button>
  );
}

const CLOUD_RULES_TEXT = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null
        && request.auth.uid == uid;
    }
  }
}`;

const CLOUD_CONSOLE = {
  rules: "https://console.firebase.google.com/project/shiftsapp-7c881/firestore/rules",
  providers: "https://console.firebase.google.com/project/shiftsapp-7c881/authentication/providers",
  firestore: "https://console.firebase.google.com/project/shiftsapp-7c881/firestore"
};

function CloudSyncPanel({ cloud }) {
  const [copiedRules, setCopiedRules] = useState(false);
  const signedIn = !!cloud.user;
  const account = cloud.user ? (cloud.user.email || "حساب مجهول على هذا الجهاز") : "";
  const view = CLOUD_STATUS_VIEW[cloud.status] || CLOUD_STATUS_VIEW.off;

  const copyRules = async () => {
    const ok = await copyText(CLOUD_RULES_TEXT);
    if (ok) {
      setCopiedRules(true);
      setTimeout(() => setCopiedRules(false), 2500);
    }
  };

  return (
    <section>
      {cloud.rulesOpen ? (
        <div className="mb-3 rounded-xl px-3 py-2.5" style={{ background: "var(--danger-soft)", border: "1px solid var(--danger)" }}>
          <p className="text-[10.5px] font-semibold inline-flex items-center gap-1.5" style={{ color: "var(--danger)" }}>
            <Icon name="TriangleAlert" size={14} /> قواعد Firestore مفتوحة الآن
          </p>
          <p className="text-[10px] mt-1 leading-relaxed" style={{ color: "var(--danger)" }}>
            أي شخص يعرف رابط المشروع يستطيع قراءة بياناتك السحابية (الروتيشن والأسرّة). افتح قواعد Firestore والصق القواعد الآمنة فورًا.
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <button className="btn btn-secondary btn-sm" onClick={copyRules}>
              <Icon name={copiedRules ? "CheckCircle2" : "Copy"} size={12} /> {copiedRules ? "تم النسخ" : "نسخ القواعد"}
            </button>
            <a className="btn btn-ghost btn-sm" href={CLOUD_CONSOLE.rules} target="_blank" rel="noopener noreferrer" style={{ color: "var(--danger)" }}>
              <Icon name="ExternalLink" size={12} /> فتح القواعد
            </a>
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2 mb-3">
        <span className="icon-box icon-box-sm"><Icon name="Cloud" size={15} /></span>
        <div className="min-w-0">
          <h3 className="text-[12.5px] font-semibold flex items-center gap-2 flex-wrap">
            المزامنة السحابية
            <span className="text-[8px] font-medium rounded-md px-1.5 py-0.5" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              {cloud.projectId || "Firebase"}
            </span>
          </h3>
          <p className="text-[9.5px] muted">نسخة حيّة بين أجهزتك — وتبقى بياناتك محفوظة محليًا دائمًا</p>
        </div>
      </div>

      <div className="rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium" style={{ color: view.color }}>
          <Icon name={view.icon} size={13} />
          {view.label}
        </span>
        <span className="text-[9.5px] muted">
          {cloud.lastSyncedAt ? `آخر مزامنة ${dateTimeLabel(new Date(cloud.lastSyncedAt).toISOString())}` : "لم تتم مزامنة بعد"}
        </span>
      </div>

      {cloud.conflict ? (
        <div className="mt-2 rounded-xl px-3 py-2.5" style={{ background: "var(--warn-soft)", border: "1px solid var(--border)" }}>
          <p className="text-[10.5px] font-semibold inline-flex items-center gap-1.5" style={{ color: "var(--warn)" }}>
            <Icon name="GitCompare" size={14} /> وجدنا نسختين — اختر ما تريد الاحتفاظ به
          </p>
          <div className="mt-1.5 grid gap-1.5 text-[9.5px] muted leading-relaxed">
            <div className="rounded-lg px-2 py-1.5" style={{ background: "var(--surface)" }}>
              <div className="font-medium" style={{ color: "var(--text-soft)" }}>نسخة السحابة · {cloud.conflict.remoteShifts} وردية</div>
              <div className="truncate">{cloud.conflict.remoteDoctor} · {cloud.conflict.remoteUpdatedAt ? dateTimeLabel(new Date(cloud.conflict.remoteUpdatedAt).toISOString()) : "—"}</div>
            </div>
            <div className="rounded-lg px-2 py-1.5" style={{ background: "var(--surface)" }}>
              <div className="font-medium" style={{ color: "var(--text-soft)" }}>نسخة هذا الجهاز · {cloud.conflict.localShifts} وردية</div>
              <div className="truncate">{cloud.conflict.localDoctor} · {cloud.conflict.localUpdatedAt ? dateTimeLabel(new Date(cloud.conflict.localUpdatedAt).toISOString()) : "—"}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <button className="btn btn-primary btn-sm" disabled={cloud.busy} onClick={() => cloud.resolveConflict("cloud")}>
              <Icon name="CloudDownload" size={13} /> استخدام نسخة السحابة
            </button>
            <button className="btn btn-secondary btn-sm" disabled={cloud.busy} onClick={() => cloud.resolveConflict("local")}>
              <Icon name="CloudUpload" size={13} /> رفع نسخة هذا الجهاز
            </button>
          </div>
        </div>
      ) : null}

      {cloud.error ? (
        <p className="text-[10px] mt-2 leading-relaxed rounded-lg px-2.5 py-2" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}>
          {cloud.error}
        </p>
      ) : null}

      {!signedIn ? (
        <>
          <p className="text-[10px] muted mt-3 leading-relaxed">
            سجّل الدخول لتفعيل النسخة السحابية ومزامنة الروتيشن والأسرّة بين هاتفك وحاسبك. يمكنك أيضًا تجربة الدخول المجهول بدون بريد، لكنه مرتبط بهذا الجهاز.
          </p>
          {cloud.fileProtocol ? (
            <p className="text-[10px] mt-2 leading-relaxed rounded-lg px-2.5 py-2 inline-flex items-start gap-1.5" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
              <Icon name="TriangleAlert" size={13} className="mt-0.5 shrink-0" />
              <span>أنت تفتح الملف مباشرة. تسجيل الدخول بـ Google يحتاج التشغيل عبر <b className="mx-1">start.command</b> (localhost) أو رابط https.</span>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 mt-3">
            <button className="btn btn-primary" disabled={cloud.busy} onClick={cloud.signInGoogle}>
              <Icon name="LogIn" size={15} /> تسجيل الدخول بـ Google
            </button>
            <button className="btn btn-secondary" disabled={cloud.busy} onClick={cloud.signInAnon}>
              <Icon name="UserRound" size={15} /> تفعيل بدون حساب
            </button>
          </div>
          <p className="text-[9.5px] muted mt-2 leading-relaxed">
            Google يزامن بين هاتفك وحاسبك. الدخول بدون حساب يفعّل نسخة سحابية لهذا الجهاز فقط.
            {" "}
            <a href={CLOUD_CONSOLE.providers} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "var(--accent)" }}>تفعيل Google</a>
          </p>
        </>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2" style={{ background: "var(--accent-soft)" }}>
            <span className="text-[10.5px] font-medium inline-flex items-center gap-1.5 min-w-0" style={{ color: "var(--accent)" }}>
              <Icon name={cloud.user.isAnonymous ? "UserRound" : "ShieldCheck"} size={13} className="shrink-0" />
              <span className="truncate">{account}</span>
            </span>
            {cloud.user.isAnonymous ? (
              <button className="btn btn-ghost btn-sm shrink-0" disabled={cloud.busy} onClick={cloud.linkGoogle}>
                <Icon name="Link2" size={12} /> اربط بـ Google
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 mt-2.5">
            <button className="btn btn-secondary btn-sm" disabled={cloud.busy || !!cloud.conflict} onClick={cloud.syncNow}>
              <Icon name="CloudUpload" size={14} /> مزامنة الآن
            </button>
            <button className="btn btn-secondary btn-sm" disabled={cloud.busy || !!cloud.conflict} onClick={cloud.restoreFromCloud}>
              <Icon name="CloudDownload" size={14} /> استعادة من السحابة
            </button>
            <button className="btn btn-ghost btn-sm" disabled={cloud.busy} onClick={cloud.signOut}>
              <Icon name="LogOut" size={14} /> خروج
            </button>
          </div>
          {cloud.user.isAnonymous ? (
            <p className="text-[9.5px] muted mt-2 leading-relaxed">
              الحساب المجهول لا ينتقل تلقائيًا لجهاز آخر. اربطه بـ Google للاحتفاظ بنفس البيانات على كل أجهزتك.
            </p>
          ) : null}
        </>
      )}

      <details className="mt-3">
        <summary className="text-[9.5px] muted cursor-pointer select-none inline-flex items-center gap-1.5">
          <Icon name="ShieldCheck" size={11} /> إعداد Firebase والقواعد الأمنية
        </summary>
        <div className="mt-2 rounded-xl px-3 py-2.5 text-[9.5px] muted leading-relaxed" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
          <p>١. Authentication ← Sign-in method: فعّل Google (للمزامنة بين الأجهزة) و/أو Anonymous.</p>
          <p className="mt-1">٢. Firestore Database ← Create database (وضع Native).</p>
          <p className="mt-1">٣. Firestore ← Rules: الصق القواعد أدناه. هذه الخطوة <b style={{ color: "var(--danger)" }}>مهمة</b> — القواعد الافتراضية في وضع الاختبار مفتوحة للجميع.</p>
          <pre dir="ltr" className="text-[8.5px] mt-2 p-2 rounded-lg overflow-auto" style={{ background: "var(--surface)", color: "var(--text-soft)" }}>{CLOUD_RULES_TEXT}</pre>
          <div className="flex flex-wrap gap-2 mt-2">
            <button className="btn btn-secondary btn-sm" onClick={copyRules}>
              <Icon name={copiedRules ? "CheckCircle2" : "Copy"} size={12} /> {copiedRules ? "تم النسخ" : "نسخ القواعد"}
            </button>
            <a className="btn btn-ghost btn-sm" href={CLOUD_CONSOLE.rules} target="_blank" rel="noopener noreferrer">
              <Icon name="ExternalLink" size={12} /> قواعد Firestore
            </a>
            <a className="btn btn-ghost btn-sm" href={CLOUD_CONSOLE.providers} target="_blank" rel="noopener noreferrer">
              <Icon name="ExternalLink" size={12} /> طرق الدخول
            </a>
          </div>
        </div>
      </details>
    </section>
  );
}
