/* ============================================================
   Settings and smart notifications
   ============================================================ */
function notificationItems(state, now, live) {
  const items = [];
  const key = live?.active ? live.dateKey : keyOf(now);
  const water = state.wellness[key] || { water: 0, caffeine: 0 };
  const target = state.settings.targetWater || 8;
  const night = nextNightShift(state, now);
  const cutoff = night ? new Date(night.end.getTime() - 4 * 3600000) : null;
  const rotation = currentRotation(state, now);
  const rotStats = rotation ? rotationStats(state, rotation, now) : null;
  const family = [...state.family].filter((f) => !f.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const nearest = family[0];
  const upcoming = upcomingShiftFor(state, now);
  const cfg = reminderSettings(state);

  if (live?.active) {
    items.push({ icon: "Clock3", tone: "info", title: "شفتك النشط", text: `بقي ${formatDuration(live.end - now).text} على نهاية ${SHIFT_TYPES[live.type].label}.` });
    if (upcoming) {
      items.push({ icon: "CalendarClock", tone: "info", title: "الشفت القادم", text: `${SHIFT_TYPES[upcoming.type].label} · ${relativeDay(upcoming.dateKey, now)} ${timeLabel(upcoming.start)} — يبدأ بعد ${reminderLeftLabel(upcoming.start - now)}.` });
    }
  } else if (upcoming) {
    items.push({ icon: "CalendarClock", tone: "info", title: "الشفت القادم", text: `${arabicDate(upcoming.dateKey, { short: true })} · ${SHIFT_TYPES[upcoming.type].label} عند ${timeLabel(upcoming.start)} — يبدأ بعد ${reminderLeftLabel(upcoming.start - now)}.` });
  }
  if (upcoming) {
    items.push({
      icon: cfg.enabled ? "BellRing" : "BellOff",
      tone: cfg.enabled ? "success" : "warn",
      title: "تذكير الشفت القادم",
      text: cfg.enabled
        ? `مفعّل — سيصلك تذكير قبل ${reminderLeadLabel(cfg.leadMinutes)} من بدء الشفت، وتنبيه عند بدايته وعند آخر 15 دقيقة منه.`
        : "موقوف — يمكنك تفعيله من بطاقة الشفت القادم أو من الإعدادات."
    });
  }
  if ((water.water || 0) < target) {
    items.push({ icon: "Droplets", tone: (water.water || 0) < Math.floor(target / 2) ? "warn" : "info", title: "الترطيب", text: `شربت ${water.water || 0} من ${target} أكواب. ${target - (water.water || 0)} متبقية.` });
  }
  if (night && cutoff && now >= cutoff && (water.caffeine || 0) > 0) {
    items.push({ icon: "Coffee", tone: "danger", title: "أوقف الكافيين", text: `تجاوزت وقت الكافيين الآمن ${timeLabel(cutoff)} قبل نهاية الشفت الليلي.` });
  }
  if (nearest) {
    const delta = diffDays(nearest.date, keyOf(now));
    items.push({ icon: "HeartHandshake", tone: delta <= 1 ? "warn" : "info", title: "التزام عائلي", text: `${nearest.title} · ${relativeDay(nearest.date, now)} ${timeLabelFromString(nearest.time)}.` });
  }
  if (rotStats && rotation) {
    items.push({ icon: "MoonStar", tone: "info", title: "رادار الروتيشن", text: `${rotStats.remainingNights} ليالٍ متبقية · ${rotStats.completed}% من ${rotation.name}.` });
  }
  if (rotStats?.nextRestKey) {
    items.push({ icon: "Coffee", tone: "success", title: "راحة قادمة", text: `${relativeDay(rotStats.nextRestKey, now)}${rotStats.nextRestLength > 1 ? ` · ${rotStats.nextRestLength} أيام متتالية` : ""}.` });
  }
  return items;
}

function NotificationsModal({ open, onClose, state, now, live, navigate, reminders, push }) {
  const items = notificationItems(state, now, live);
  const hasUpcoming = !!upcomingShiftFor(state, now);
  const tones = {
    danger: { color: "var(--danger)", bg: "var(--danger-soft)" },
    warn: { color: "var(--e-text)", bg: "var(--e-soft)" },
    info: { color: "var(--n-text)", bg: "var(--n-soft)" },
    success: { color: "var(--d-text)", bg: "var(--d-soft)" }
  };
  let pushCta = null;
  if (hasUpcoming) {
    if (push && push.status === "active") {
      pushCta = (
        <div className="mt-3 rounded-2xl p-3 flex items-start gap-2.5" style={{ background: "var(--d-soft)", color: "var(--d-text)" }}>
          <Icon name="CheckCircle2" size={15} className="mt-0.5 shrink-0" />
          <p className="text-[10.5px] leading-relaxed">إشعارات التطبيق المغلق مفعّلة — ستصلك التذكيرات من المتصفح حتى لو أغلقت التطبيق.</p>
        </div>
      );
    } else if (push && (push.status === "off" || push.status === "ios-install")) {
      pushCta = (
        <button className="btn btn-primary w-full mt-3" disabled={push.busy} onClick={push.enable}>
          <Icon name={push.busy ? "Loader2" : "BellRing"} size={14} className={push.busy ? "animate-spin" : ""} /> تفعيل إشعارات الشفت والتطبيق مغلق
        </button>
      );
    } else if (push && push.status === "denied") {
      pushCta = (
        <p className="text-[10px] muted mt-3 leading-relaxed">
          إشعارات المتصفح محظورة — التنبيهات تعمل داخل التطبيق. لتصلك والتطبيق مغلق فعّلها من إعدادات الموقع.
        </p>
      );
    } else if (reminders && reminders.permission === "default") {
      pushCta = (
        <button className="btn btn-secondary w-full mt-3" onClick={reminders.requestPermission}>
          <Icon name="BellRing" size={14} /> تفعيل إشعارات المتصفح للشفت القادم
        </button>
      );
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="التنبيهات الذكية" subtitle="مبنية على وقتك الحقيقي وجدولك" icon="Bell" size="sm"
      footer={<button className="btn btn-primary" onClick={onClose}>تم</button>}
    >
      <div className="space-y-2">
        {items.length ? items.map((n, i) => {
          const tone = tones[n.tone] || tones.info;
          return (
            <div key={i} className="flex items-start gap-3 rounded-2xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: tone.bg, color: tone.color }}><Icon name={n.icon} size={15} /></span>
              <div>
                <p className="text-[11.5px] font-semibold">{n.title}</p>
                <p className="text-[10.5px] muted mt-0.5 leading-relaxed">{n.text}</p>
              </div>
            </div>
          );
        }) : <EmptyState icon="BellOff" title="لا تنبيهات الآن" text="كل شيء تحت السيطرة." />}
      </div>
      {pushCta}
      <button className="btn btn-secondary w-full mt-3" onClick={() => { onClose(); navigate("today"); }}><Icon name="LayoutDashboard" size={14} /> العودة للوحة اليوم</button>
    </Modal>
  );
}

function SettingsModal({ open, onClose, state, setState, showToast, now, cloud, reminders, push }) {
  const [resetOpen, setResetOpen] = useState(false);
  const fileRef = useRef(null);
  const cfg = reminderSettings(state);
  const pushActive = !!(push && push.status === "active");
  const localRowHidden = pushActive && reminders && reminders.permission === "granted";
  const bytes = new Blob([JSON.stringify(state)]).size;
  const storageLabel = bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  const patchDoctor = (key, value) => setState((prev) => ({ ...prev, doctor: { ...prev.doctor, [key]: value } }));
  const patchSettings = (key, value) => setState((prev) => ({ ...prev, settings: { ...prev.settings, [key]: value } }));

  const backup = () => {
    downloadBlob(`shiftsync-backup-${keyOf(now)}.json`, JSON.stringify(state, null, 2));
    showToast("تم تنزيل نسخة احتياطية من بياناتك.", "DatabaseBackup");
  };

  const restore = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !parsed.rotations || !parsed.shifts) throw new Error("ملف غير صالح");
      setState(parsed);
      showToast("تمت استعادة النسخة الاحتياطية بنجاح.", "RotateCcw");
    } catch (e) {
      showToast("تعذّرت استعادة الملف. تأكد أنه نسخة JSON صحيحة.", "AlertCircle");
    }
  };

  return (
    <>
      <Modal
        open={open} onClose={onClose} title="الإعدادات والبيانات" subtitle="كل شيء محفوظ على جهازك" icon="Settings2" size="lg"
        footer={<><span className="text-[10px] muted mr-auto inline-flex items-center gap-1"><Icon name="CheckCircle2" size={11} /> الحفظ تلقائي</span><button className="btn btn-primary" onClick={onClose}>إغلاق</button></>}
      >
        <div className="grid lg:grid-cols-2 gap-5">
          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="icon-box icon-box-sm"><Icon name="UserRound" size={15} /></span>
              <div><h3 className="text-[12.5px] font-semibold">ملف الطبيب</h3><p className="text-[9.5px] muted">يظهر في الرأس والتقارير</p></div>
            </div>
            <div className="space-y-3">
              <div><label className="field-label">الاسم</label><input className="field" value={state.doctor.name} onChange={(e) => patchDoctor("name", e.target.value)} /></div>
              <div><label className="field-label">التخصص</label><input className="field" value={state.doctor.specialty} onChange={(e) => patchDoctor("specialty", e.target.value)} /></div>
              <div><label className="field-label">المستشفى الرئيسي</label><input className="field" value={state.doctor.hospital} onChange={(e) => patchDoctor("hospital", e.target.value)} /></div>
            </div>
            <div className="mt-4 rounded-xl px-3 py-2.5 text-[10px] muted" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="flex items-center justify-between"><span>بداية السنة العملية</span><strong className="num text-[10.5px]" style={{ color: "var(--text-soft)" }}>{arabicDate(state.rotations[0]?.start)}</strong></div>
              <div className="flex items-center justify-between mt-1.5"><span>نهايتها</span><strong className="num text-[10.5px]" style={{ color: "var(--text-soft)" }}>{arabicDate(state.rotations[12]?.end)}</strong></div>
              <div className="flex items-center justify-between mt-1.5"><span>عدد الروتيشنات</span><strong className="num text-[10.5px]" style={{ color: "var(--text-soft)" }}>١٣</strong></div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="icon-box icon-box-sm"><Icon name="SlidersHorizontal" size={15} /></span>
              <div><h3 className="text-[12.5px] font-semibold">التفضيلات</h3><p className="text-[9.5px] muted">المظهر والتنبيهات</p></div>
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[11.5px] font-medium">مظهر التطبيق</p><p className="text-[9.5px] muted mt-0.5">اختر المظهر أو المزاج اللوني</p></div>
                <Segmented
                  value={["auto","light","dark"].includes(state.settings.theme) ? state.settings.theme : "auto"} onChange={(v) => patchSettings("theme", v)} size="sm"
                  options={[{ value: "auto", label: "تلقائي", icon: "Monitor" }, { value: "light", label: "فاتح", icon: "Sun" }, { value: "dark", label: "داكن", icon: "Moon" }]}
                />
              </div>
              <div className="mt-3">
                <p className="text-[10px] muted mb-2">ثيمات مزاج هادئة</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "hospital-night", label: "ليل المستشفى", icon: "MoonStar", bg: "linear-gradient(135deg,#141a2e,#2a3358)", fg: "#dfe4ff" },
                    { id: "calm-morning", label: "صباح هادئ", icon: "Coffee", bg: "linear-gradient(135deg,#f3f6ee,#e6efe0)", fg: "#3d5a3d" },
                    { id: "clinical-blue", label: "أزرق سريري", icon: "Droplets", bg: "linear-gradient(135deg,#eef4fa,#dbeaf7)", fg: "#2a5f96" }
                  ].map((m) => {
                    const active = state.settings.theme === m.id;
                    return (
                      <button key={m.id} onClick={() => patchSettings("theme", m.id)} className="rounded-xl p-3 text-right transition" style={{ background: m.bg, color: m.fg, border: active ? "2px solid var(--accent)" : "1px solid var(--border)", boxShadow: active ? "0 0 0 2px var(--accent-soft)" : "none" }}>
                        <Icon name={m.icon} size={16} />
                        <p className="text-[10.5px] font-semibold mt-2 leading-tight">{m.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="hairline my-3" />
            <Toggle checked={state.settings.autoDischarge} onChange={(v) => patchSettings("autoDischarge", v)} label="تفريغ الأسرّة تلقائياً" description="بعد ٣٠ دقيقة من نهاية الشفت" />
            <div className="hairline my-3" />
            <Toggle checked={state.privacyBlur} onChange={(v) => setState((prev) => ({ ...prev, privacyBlur: v }))} label="تمويه الخصوصية افتراضياً" description="إخفاء ملاحظات الأسرّة في اللقطات" />
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div><label className="field-label">هدف الماء</label><input type="number" min="4" max="16" className="field" value={state.settings.targetWater} onChange={(e) => patchSettings("targetWater", clamp(Number(e.target.value), 4, 16))} /></div>
              <div><label className="field-label">حد الكافيين</label><input type="number" min="1" max="6" className="field" value={state.settings.caffeineLimit} onChange={(e) => patchSettings("caffeineLimit", clamp(Number(e.target.value), 1, 6))} /></div>
            </div>

            <div className="hairline my-3" />
            <div className="rounded-2xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="icon-box icon-box-sm" style={{ background: "var(--e-soft)", color: "var(--e-text)" }}><Icon name="BellRing" size={15} /></span>
                <div>
                  <p className="text-[11.5px] font-semibold">تنبيهات الشفت القادم</p>
                  <p className="text-[9.5px] muted mt-0.5">عدّاد وتذكير قبل بدء الشفت</p>
                </div>
              </div>
              <Toggle
                checked={cfg.enabled}
                onChange={(v) => {
                  patchSettings("remindersEnabled", v);
                  if (v && reminders && reminders.permission === "default") reminders.requestPermission();
                  else if (v && reminders && reminders.permission === "denied") showToast("تم تفعيل التنبيه داخل التطبيق — إشعارات المتصفح محظورة من إعداداته.", "BellRing");
                  else showToast(v ? "تم تفعيل تنبيهات الشفت القادم." : "تم إيقاف تنبيهات الشفت القادم.", v ? "BellRing" : "BellOff");
                }}
                label="تفعيل التنبيهات"
                description="داخل التطبيق + إشعارات المتصفح إن سُمح بها"
              />
              <div className="mt-3">
                <p className="text-[10px] muted mb-1.5">وقت التذكير قبل بدء الشفت</p>
                <Segmented size="sm" value={cfg.leadMinutes} onChange={(v) => patchSettings("reminderLeadMinutes", v)} options={REMINDER_LEADS} />
              </div>
              {push ? (
                <div className="mt-3 rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold inline-flex items-center gap-1.5">
                        <Icon name="BellRing" size={13} style={{ color: "var(--accent)" }} />
                        إشعارات والتطبيق مغلق
                      </p>
                      <p className="text-[9.5px] muted mt-1 leading-relaxed">
                        {push.status === "active"
                          ? "مفعّلة — يرسل المتصفح التذكير حتى لو أغلقت التطبيق (خلال دقيقة من الموعد)."
                          : push.status === "checking"
                          ? "جارٍ التحقق من إشعارات التطبيق المغلق…"
                          : push.status === "ios-install"
                          ? "على iPhone: أضف التطبيق إلى الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية) ثم افتحه من الأيقونة وفعّل الإشعارات."
                          : push.status === "denied"
                          ? "إشعارات المتصفح محظورة لهذا الموقع. فعّلها من إعدادات الموقع (أيقونة القفل بجانب العنوان) ثم أعد المحاولة."
                          : push.status === "unsupported"
                          ? pushUnsupportedHint()
                          : "فعّلها لتصلك التذكيرات من المتصفح حتى لو أغلقت التطبيق."}
                      </p>
                    </div>
                    {push.status === "active" ? (
                      <span className="inline-flex items-center gap-1 shrink-0 text-[10px] font-medium" style={{ color: "var(--d-text)" }}>
                        <Icon name="CheckCircle2" size={13} /> مفعّلة
                      </span>
                    ) : null}
                  </div>

                  {push.status === "off" ? (
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <button className="btn btn-primary btn-sm" disabled={push.busy} onClick={push.enable}>
                        <Icon name={push.busy ? "Loader2" : "BellRing"} size={13} className={push.busy ? "animate-spin" : ""} />
                        {push.busy ? "جارٍ التفعيل…" : "تفعيل إشعارات مغلقة التطبيق"}
                      </button>
                    </div>
                  ) : null}

                  {push.status === "active" ? (
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <button className="btn btn-secondary btn-sm" disabled={push.busy} onClick={push.sendTest}>
                        <Icon name={push.busy ? "Loader2" : "Send"} size={13} className={push.busy ? "animate-spin" : ""} />
                        إشعار تجريبي
                      </button>
                      <button className="btn btn-ghost btn-sm" disabled={push.busy} onClick={push.disable}>
                        <Icon name="BellOff" size={13} /> إيقاف
                      </button>
                      {push.error ? <span className="text-[9.5px]" style={{ color: "var(--danger)" }}>{push.error}</span> : null}
                    </div>
                  ) : null}

                  {push.status === "denied" ? (
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <button className="btn btn-secondary btn-sm" disabled={push.busy} onClick={push.enable}>
                        <Icon name="RefreshCw" size={13} /> إعادة المحاولة
                      </button>
                    </div>
                  ) : null}

                  {push.status === "ios-install" ? (
                    <p className="text-[9.5px] muted mt-2 leading-relaxed">
                      بعد التثبيت على الشاشة الرئيسية، افتح التطبيق من الأيقونة ثم فعّل الإشعارات من هنا.
                    </p>
                  ) : null}

                  {pushActive && push.syncError ? (
                    <p className="text-[9.5px] mt-2 leading-relaxed" style={{ color: "var(--warn)" }}>
                      تعذّرت مزامنة جدول التذكيرات مع الخادم.{" "}
                      <button type="button" className="underline font-medium" onClick={push.resync}>إعادة المحاولة</button>
                    </p>
                  ) : null}
                  {!pushActive && push.error ? (
                    <p className="text-[9.5px] mt-2 leading-relaxed" style={{ color: "var(--danger)" }}>{push.error}</p>
                  ) : null}
                </div>
              ) : null}

              {!localRowHidden ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {reminders && reminders.permission === "granted" ? (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium" style={{ color: "var(--d-text)" }}><Icon name="CheckCircle2" size={13} /> إشعارات المتصفح مفعّلة</span>
                  ) : reminders && reminders.permission === "denied" ? (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium" style={{ color: "var(--danger)" }}><Icon name="BellOff" size={13} /> إشعارات المتصفح محظورة</span>
                  ) : reminders && reminders.permission === "unsupported" ? (
                    <span className="text-[10px] muted">المتصفح لا يدعم إشعارات النظام</span>
                  ) : reminders ? (
                    <button className="btn btn-secondary btn-sm" onClick={reminders.requestPermission}><Icon name="Bell" size={13} /> تفعيل إشعارات المتصفح</button>
                  ) : null}
                  {reminders && reminders.permission !== "unsupported" ? (
                    <button className="btn btn-secondary btn-sm" onClick={reminders.sendTest}><Icon name="BellRing" size={13} /> إشعار تجريبي</button>
                  ) : null}
                </div>
              ) : null}

              <p className="text-[9.5px] muted mt-2.5 leading-relaxed">
                {pushActive
                  ? "تصلك التذكيرات من المتصفح حتى لو كان التطبيق مغلقاً، إضافة إلى التنبيهات داخل التطبيق أثناء فتحه."
                  : "تصلك التذكيرات داخل التطبيق ما دام مفتوحاً. لتصلك والتطبيق مغلق فعّل «إشعارات مغلقة التطبيق» (يتطلب فتح التطبيق من رابط https)."}
              </p>
            </div>
          </section>
        </div>

        <div className="hairline my-5" />
        <CloudSyncPanel cloud={cloud} />

        <div className="hairline my-5" />
        <div className="flex items-center gap-2 mb-3">
          <span className="icon-box icon-box-sm"><Icon name="Database" size={15} /></span>
          <div><h3 className="text-[12.5px] font-semibold">البيانات والنسخ الاحتياطي</h3><p className="text-[9.5px] muted">LocalStorage · {storageLabel} · {state.meta?.importedAt ? `آخر استيراد ${dateTimeLabel(state.meta.importedAt)}` : "لم يتم الاستيراد بعد"}</p></div>
        </div>
        <div className="grid sm:grid-cols-3 gap-2">
          <button className="btn btn-secondary" onClick={backup}><Icon name="DatabaseBackup" size={15} /> نسخة احتياطية</button>
          <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}><Icon name="Upload" size={15} /> استعادة نسخة</button>
          <button className="btn btn-danger" onClick={() => setResetOpen(true)}><Icon name="RotateCcw" size={15} /> إعادة ضبط البيانات</button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => restore(e.target.files?.[0])} />
        </div>
        <p className="text-[9.5px] muted mt-3 leading-relaxed">
          هذه أداة تنظيمية شخصية وليست سجلاً طبياً. لا تُدخل أي بيانات تعريفية للمرضى. تُحفظ نسخة واحدة محلياً في هذا المتصفح فقط.
        </p>
      </Modal>

      <ConfirmDialog
        open={resetOpen} onClose={() => setResetOpen(false)} danger confirmLabel="نعم، أعد الضبط"
        title="إعادة ضبط البيانات؟"
        text="سيتم حذف جدولك وملاحظاتك وإحصاءاتك الحالية واستبدالها ببيانات تجريبية جديدة. نزّل نسخة احتياطية أولاً إن أردت الاحتفاظ ببياناتك."
        onConfirm={() => {
          setState(createInitialState(new Date()));
          showToast("تم إعادة ضبط البيانات إلى النموذج التجريبي.", "RotateCcw");
        }}
      />
    </>
  );
}
