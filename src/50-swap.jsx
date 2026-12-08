/* ============================================================
   What-if swap simulator
   ============================================================ */
function swapSimulation(state, workKey, offKey) {
  if (!workKey || !offKey) return null;
  const workAssignment = getAssignment(state, workKey);
  if (!workAssignment || workAssignment.type === "OFF") return null;
  const next = {
    ...state,
    shifts: {
      ...state.shifts,
      [workKey]: { type: "OFF" },
      [offKey]: { ...workAssignment }
    }
  };
  return next;
}

function fatigueTone(score) {
  if (score < 32) return { color: "var(--d)", label: "منخفض" };
  if (score < 55) return { color: "var(--e)", label: "متوسط" };
  if (score < 75) return { color: "#f97316", label: "مرتفع" };
  return { color: "var(--danger)", label: "مرتفع جداً" };
}

function eventsOnDate(state, key) {
  return state.family.filter((f) => f.date === key && !f.done);
}

function eventTimeDate(event) {
  const d = parseKey(event.date);
  const [h, m] = String(event.time || "00:00").split(":").map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

function countFamilyConflicts(state, key, type) {
  const win = shiftWindow(state, key, type);
  if (!win) return { conflicts: [], compatible: eventsOnDate(state, key), win: null };
  const conflicts = eventsOnDate(state, key).filter((e) => {
    const t = eventTimeDate(e);
    return t >= win.start && t < win.end;
  });
  return { conflicts, compatible: eventsOnDate(state, key).filter((e) => !conflicts.includes(e)), win };
}

function SwapPage({ state, setState, now, live, showToast, navigate }) {
  const todayKey = keyOf(now);
  const [workKey, setWorkKey] = useState(live?.active ? live.dateKey : "");
  const [offKey, setOffKey] = useState("");
  const [colleague, setColleague] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const workOptions = useMemo(() => {
    const list = [];
    state.rotations.forEach((r) => {
      for (let i = 0; i < r.days; i++) {
        const k = addDaysKey(r.start, i);
        if (k < todayKey) continue;
        const a = getAssignment(state, k);
        if (a && a.type !== "OFF") list.push({ key: k, type: a.type, code: a.code, rot: r });
      }
    });
    return list.sort((a, b) => a.key.localeCompare(b.key)).slice(0, 80);
  }, [state.shifts, state.rotations, todayKey]);

  const offOptions = useMemo(() => {
    const list = [];
    state.rotations.forEach((r) => {
      for (let i = 0; i < r.days; i++) {
        const k = addDaysKey(r.start, i);
        if (k <= todayKey) continue;
        const a = getAssignment(state, k);
        if (!a || a.type === "OFF") list.push({ key: k, rot: r });
      }
    });
    return list.sort((a, b) => a.key.localeCompare(b.key)).slice(0, 80);
  }, [state.shifts, state.rotations, todayKey]);

  const selectedWork = workOptions.find((o) => o.key === workKey) || workOptions[0] || null;
  const selectedOff = offOptions.find((o) => o.key === offKey) || offOptions.find((o) => selectedWork && o.key > selectedWork.key) || offOptions[0] || null;

  const workDate = selectedWork?.key || "";
  const offDate = selectedOff?.key || "";
  const workType = selectedWork?.type || "OFF";
  const workMeta = SHIFT_TYPES[workType];
  const simulated = swapSimulation(state, workDate, offDate);
  const currentFatigue = workDate ? fatigueScore(state, workDate) : 0;
  const swappedFatigue = simulated && offDate ? fatigueScore(simulated, offDate) : 0;
  const delta = swappedFatigue - currentFatigue;
  const currentRest = workDate ? restContext(state, workDate) : null;
  const offRest = offDate ? restContext(state, offDate) : null;
  const currentConflicts = workDate ? countFamilyConflicts(state, workDate, workType) : { conflicts: [], compatible: [] };
  const offConflicts = offDate ? countFamilyConflicts(state, offDate, workType) : { conflicts: [], compatible: [] };
  const newConflicts = offConflicts.conflicts.length;
  const fatigueBefore = fatigueTone(currentFatigue);
  const fatigueAfter = fatigueTone(swappedFatigue);

  const verdict = (() => {
    if (!workDate || !offDate) return { title: "اختر يومين للمقارنة", tone: "var(--muted)", icon: "Info" };
    if (newConflicts > currentConflicts.conflicts.length) return { title: "تحذير: تعارض عائلي", tone: "var(--danger)", icon: "AlertTriangle" };
    if (delta <= -8) return { title: "تبديل يخفف الإرهاق", tone: "var(--d-text)", icon: "TrendingDown" };
    if (delta < 5) return { title: "تبديل متوازن نسبياً", tone: "var(--e-text)", icon: "Scale" };
    return { title: "قد يزيد الإرهاق", tone: "var(--danger)", icon: "TrendingUp" };
  })();

  const message = workDate && offDate
    ? `مرحباً${colleague.trim() ? ` د. ${colleague.trim()}` : " زميلي"}،\n\nأرغب بطلب تبديل مناوبة:\n\n• مناوبتي: ${arabicDate(workDate)} — ${workMeta.label} (${shiftEndLabel(workDate, workType, getTimes(state, workDate))})\n• يوم الراحة البديل: ${arabicDate(offDate)}\n\nمؤشر الإرهاق المتوقع: ${currentFatigue} ← ${swappedFatigue}${newConflicts ? `\n⚠️ يوجد ${newConflicts} التزام عائلي يحتاج ترتيباً.` : ""}\n\nهل يناسبك التبديل؟ شكراً لك.\n— ${state.doctor.name} · ${state.doctor.specialty}`
    : "اختر يوم مناوبة ويوم راحة لعرض الرسالة.";

  const approve = () => {
    if (!simulated) return;
    setState((prev) => ({
      ...prev,
      shifts: {
        ...prev.shifts,
        [workDate]: { type: "OFF" },
        [offDate]: { ...(getAssignment(prev, workDate) || { type: workType }) }
      }
    }));
    showToast(`تم اعتماد التبديل: انتقلت وردية ${workMeta.label} إلى ${arabicDate(offDate, { short: true })}.`, "ArrowLeftRight");
    setConfirmOpen(false);
    navigate("calendar");
  };

  const copyMessage = async () => {
    const ok = await copyText(message);
    showToast(ok ? "نُسخت رسالة طلب التبديل — جاهزة للإرسال." : "تعذّر نسخ الرسالة.", "ClipboardCheck");
  };

  const selectCard = (title, icon, options, value, onChange, currentKey, extra) => (
    <div className="swap-person">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[11px] font-medium muted"><span className="icon-box icon-box-sm" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}><Icon name={icon} size={14} /></span>{title}</span>
        {extra}
      </div>
      <select className="field mt-3 !text-[11.5px]" value={value || ""} onChange={(e) => onChange(e.target.value)}>
        {options.length === 0 ? <option value="">لا توجد خيارات</option> : null}
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {arabicDate(o.key)} {o.type ? `— ${SHIFT_TYPES[o.type].label}` : "— راحة"}
          </option>
        ))}
      </select>
      {currentKey ? (
        <div className="flex items-center justify-between gap-2 mt-2.5">
          <div className="flex items-center gap-2">
            {options.find((o) => o.key === currentKey)?.type ? <ShiftBadge type={options.find((o) => o.key === currentKey).type} /> : <ShiftBadge type="OFF" />}
            <span className="text-[10px] muted">{timeLabelFromString(options.find((o) => o.key === currentKey)?.type ? getTimes(state, currentKey)[options.find((o) => o.key === currentKey).type].start : "")}</span>
          </div>
          <span className="text-[9.5px] faint">{relativeDay(currentKey, now)}</span>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="animate-page">
      <div className="flex flex-col gap-4 pt-6 pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 eyebrow"><Icon name="ArrowLeftRight" size={13} /> محاكي التبديل الذكي</div>
          <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">قارن قبل أن تلتزم</h1>
          <p className="text-[12px] muted mt-1.5">اختبر أثر تبديل مناوبتك بيوم راحة: الإرهاق، الراحة، والعائلة.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] muted" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <Icon name="ShieldCheck" size={13} /> لا يُعدّل الجدول قبل الاعتماد
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="min-w-0 md:col-span-7 space-y-4">
          <div className="panel panel-pad">
            <SectionHead icon="CalendarSync" title="اختر التبديل" subtitle="مناوبتك الحالية مقابل يوم راحة بديل" />
            <div className="grid sm:grid-cols-[1fr_28px_1fr] items-center gap-2 mt-4">
              {selectCard("المناوبة الحالية", "Stethoscope", workOptions, workDate, setWorkKey, workDate, null)}
              <div className="hidden sm:flex items-center justify-center">
                <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}><Icon name="ArrowLeftRight" size={13} /></span>
              </div>
              {selectCard("يوم الراحة البديل", "Coffee", offOptions, offDate, setOffKey, offDate, null)}
            </div>
            <div className="mt-3">
              <label className="field-label">اسم الزميل (اختياري — للرسالة)</label>
              <input className="field" value={colleague} onChange={(e) => setColleague(e.target.value)} placeholder="مثال: د. ليلى" />
            </div>
            <div className="mt-4 rounded-2xl px-3.5 py-3 flex items-start gap-2.5" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <Icon name="Info" size={14} className="mt-0.5 shrink-0" style={{ color: "var(--accent)" }} />
              <p className="text-[10.5px] muted leading-relaxed">التبديل يعني نقل وردية <strong style={{ color: "var(--text-soft)" }}>{workDate ? arabicDate(workDate, { short: true }) : "—"}</strong> إلى يوم الراحة <strong style={{ color: "var(--text-soft)" }}>{offDate ? arabicDate(offDate, { short: true }) : "—"}</strong>. راجع أثر ذلك على راحتك والتزاماتك أولاً.</p>
            </div>
          </div>

          {workDate && offDate ? (
            <div className="panel panel-pad">
              <SectionHead icon="Gauge" title="مقارنة مؤشر الإرهاق" subtitle="تقدير مبني على تسلسل الورديات والليالي والراحة المحيطة" />
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="rounded-2xl p-4" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] muted">المناوبة الحالية</span>
                    <ShiftBadge type={workType} code={selectedWork?.code} size="sm" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-3"><span className="num text-[28px] font-semibold" style={{ color: fatigueBefore.color }}>{currentFatigue}</span><span className="text-[10px] muted">/100</span></div>
                  <div className="mt-2"><MiniProgress value={currentFatigue} color={fatigueBefore.color} /></div>
                  <p className="text-[9.5px] muted mt-2">راحة قبل: {currentRest?.sinceOff ?? "—"} يوم · بعد: {currentRest?.untilOff ?? "—"} يوم</p>
                </div>
                <div className="rounded-2xl p-4" style={{ background: "var(--accent-softer)", border: "1px solid color-mix(in srgb, var(--accent) 22%, var(--border))" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] muted">لو انتقلت ليوم الراحة</span>
                    <span className="shift-chip" style={{ background: "var(--surface-solid)", color: "var(--muted)" }}>{offDate === todayKey ? "اليوم" : relativeDay(offDate, now)}</span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-3"><span className="num text-[28px] font-semibold" style={{ color: fatigueAfter.color }}>{swappedFatigue}</span><span className="text-[10px] muted">/100</span></div>
                  <div className="mt-2"><MiniProgress value={swappedFatigue} color={fatigueAfter.color} /></div>
                  <p className="text-[9.5px] muted mt-2">راحة قبل: {offRest?.before ?? 0} يوم · بعد: {offRest?.after ?? 0} يوم</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5" style={{ background: "var(--surface-muted)" }}>
                <span className="text-[10px] muted">الفارق في الإرهاق بعد النقل</span>
                <span className="num text-[12px] font-semibold" style={{ color: delta <= 0 ? "var(--d-text)" : "var(--danger)" }}>{delta > 0 ? "+" : ""}{delta} نقطة</span>
              </div>
            </div>
          ) : null}

          <div className="panel panel-pad">
            <SectionHead icon="CalendarHeart" title="الالتزامات العائلية" subtitle="هل يتعارض التبديل مع مواعيدك؟" />
            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              <div className="rounded-2xl p-3.5" style={{ border: "1px solid var(--border)" }}>
                <div className="flex items-center justify-between"><span className="text-[10.5px] font-medium">يوم المناوبة</span><span className={`shift-chip ${currentConflicts.conflicts.length ? "shift-E" : "shift-D"}`}>{currentConflicts.conflicts.length ? `${currentConflicts.conflicts.length} تعارض` : "لا تعارض"}</span></div>
                <div className="mt-2 space-y-1.5">
                  {eventsOnDate(state, workDate).length ? eventsOnDate(state, workDate).map((e) => <p key={e.id} className="text-[10px] muted"><Icon name="Circle" size={6} className="inline ml-1" /> {e.title} · {timeLabelFromString(e.time)}</p>) : <p className="text-[10px] faint">لا توجد مواعيد في هذا اليوم.</p>}
                </div>
              </div>
              <div className="rounded-2xl p-3.5" style={{ border: "1px solid var(--border)" }}>
                <div className="flex items-center justify-between"><span className="text-[10.5px] font-medium">يوم الراحة البديل</span><span className={`shift-chip ${newConflicts ? "shift-E" : "shift-D"}`}>{newConflicts ? `${newConflicts} تعارض` : "لا تعارض"}</span></div>
                <div className="mt-2 space-y-1.5">
                  {eventsOnDate(state, offDate).length ? eventsOnDate(state, offDate).map((e) => <p key={e.id} className="text-[10px] muted"><Icon name="Circle" size={6} className="inline ml-1" /> {e.title} · {timeLabelFromString(e.time)}</p>) : <p className="text-[10px] faint">لا توجد مواعيد في هذا اليوم.</p>}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 md:col-span-5 space-y-4">
          <div className="panel panel-pad relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-28" style={{ background: `radial-gradient(90% 100% at 80% 0%, color-mix(in srgb, ${verdict.tone} 13%, transparent), transparent)` }} />
            <div className="relative">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${verdict.tone} 12%, transparent)`, color: verdict.tone }}><Icon name={verdict.icon} size={17} /></span>
                <div>
                  <p className="text-[10px] muted">خلاصة المحاكاة</p>
                  <h3 className="font-display text-[15px] font-semibold" style={{ color: verdict.tone === "var(--muted)" ? "var(--text)" : verdict.tone }}>{verdict.title}</h3>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="rounded-xl p-3" style={{ background: "var(--surface-muted)" }}>
                  <p className="text-[9px] muted">قبل</p>
                  <p className="num text-[20px] font-semibold mt-1">{currentFatigue}<span className="text-[9px] muted">/100</span></p>
                </div>
                <div className="rounded-xl p-3" style={{ background: "var(--accent-soft)" }}>
                  <p className="text-[9px] muted">بعد</p>
                  <p className="num text-[20px] font-semibold mt-1" style={{ color: "var(--accent)" }}>{swappedFatigue}<span className="text-[9px] muted">/100</span></p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5">
                <li className="flex items-start gap-2 text-[10.5px] soft"><Icon name="BedDouble" size={13} className="mt-0.5 shrink-0" style={{ color: "var(--accent)" }} /> تحصل على راحة {offRest?.before || 0} يوم قبل المناوبة الجديدة.</li>
                <li className="flex items-start gap-2 text-[10.5px] soft"><Icon name="Users" size={13} className="mt-0.5 shrink-0" style={{ color: "var(--accent)" }} /> {newConflicts ? `تنبيه: ${newConflicts} التزام عائلي يتقاطع مع المناوبة الجديدة.` : "لا تعارض مع الالتزامات العائلية المسجّلة."}</li>
                <li className="flex items-start gap-2 text-[10.5px] soft"><Icon name="MoonStar" size={13} className="mt-0.5 shrink-0" style={{ color: "var(--n)" }} /> {workType === "N" ? "هذه مناوبة ليلية — خطط للنوم مسبقاً." : "راجع ترتيب نومك بعد التبديل."}</li>
              </ul>
            </div>
          </div>

          <div className="panel panel-pad">
            <SectionHead icon="MessageSquareText" title="رسالة طلب التبديل" subtitle="جاهزة للنسخ والإرسال" action={<span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>عربي</span>} />
            <div className="mt-3 rounded-2xl p-3.5 max-h-[218px] overflow-auto scrollbar-thin" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <pre className="whitespace-pre-wrap text-[10.5px] leading-6 soft font-sans" style={{ direction: "rtl" }}>{message}</pre>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="btn btn-secondary btn-sm flex-1" onClick={copyMessage}><Icon name="Copy" size={13} /> نسخ</button>
              <a className="btn btn-secondary btn-sm flex-1" href={makeWhatsAppUrl(message)} target="_blank" rel="noreferrer"><Icon name="Send" size={13} /> واتساب</a>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => shareText("طلب تبديل مناوبة", message)} aria-label="مشاركة"><Icon name="Share2" size={14} /></button>
            </div>
          </div>

          <div className="panel panel-pad">
            <div className="flex items-start gap-2 mb-3">
              <Icon name="AlertTriangle" size={14} className="mt-0.5 shrink-0" style={{ color: "var(--e-text)" }} />
              <p className="text-[10px] muted leading-relaxed">اعتماد التبديل يعدّل جدولك الشخصي فقط. تأكد من موافقة الزميل وإدارة القسم قبل الاعتماد الرسمي.</p>
            </div>
            <button className="btn btn-primary btn-lg w-full" onClick={() => setConfirmOpen(true)} disabled={!simulated || !offDate}>
              <Icon name="CheckCheck" size={17} /> اعتماد التبديل في جدولي
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={approve}
        title="اعتماد التبديل؟" confirmLabel="نعم، اعتمد التبديل"
        text={`سيتم نقل وردية ${workMeta.label} من ${workDate ? arabicDate(workDate) : ""} إلى ${offDate ? arabicDate(offDate) : ""}، وسيصبح يوم المناوبة الحالي راحة. يمكنك التراجع لاحقاً من الجدول يدوياً.`}
      />
    </div>
  );
}
