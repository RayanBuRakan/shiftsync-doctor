/* ============================================================
   Calendar, shift editor, rotation editor
   ============================================================ */
function shiftEndLabel(key, type, times) {
  if (!type || type === "OFF") return "—";
  const t = (times && times[type]) || DEFAULT_TIMES[type];
  if (!t) return "—";
  const start = parseKey(key);
  const [h, m] = String(t.start).split(":").map(Number);
  start.setHours(h || 0, m || 0, 0, 0);
  const end = new Date(start.getTime() + (Number(t.hours) || 0) * 3600000);
  return `${timeLabelFromString(t.start)} — ${timeLabel(end)}${end.getDate() !== start.getDate() ? " (+يوم)" : ""}`;
}

function leaveBlocksForRotation(state, rotation) {
  const blocks = [];
  let current = null;
  for (let i = 0; i < rotation.days; i++) {
    const key = addDaysKey(rotation.start, i);
    const type = getType(state, key) || "OFF";
    if (type === "OFF") {
      if (!current) current = { start: key, end: key, days: 0 };
      current.end = key;
      current.days += 1;
    } else if (current) {
      blocks.push(current);
      current = null;
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function RotationReportModal({ rotation, state, now, onClose }) {
  if (!rotation) return null;
  const stats = rotationStats(state, rotation, now);
  const blocks = leaveBlocksForRotation(state, rotation);
  const longBlocks = blocks.filter((b) => b.days > 3);
  const longDays = longBlocks.reduce((s, b) => s + b.days, 0);
  const totalPatients = (() => { let p = 0; for (let i=0;i<rotation.days;i++) p += dayPatients(state, addDaysKey(rotation.start,i)); return p; })();
  const totalProcedures = (() => { let p = 0; for (let i=0;i<rotation.days;i++) p += procedureTotal(dayProcedures(state, addDaysKey(rotation.start,i))); return p; })();
  const topProcs = (() => { const m={}; for(let i=0;i<rotation.days;i++){ const d=dayProcedures(state,addDaysKey(rotation.start,i)); Object.entries(d).forEach(([k,v])=>m[k]=(m[k]||0)+v);} return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,n])=>({label:PROCEDURE_MAP[id]?.label||id,n})); })();
  return (
    <Modal open={!!rotation} onClose={onClose} title="تقرير الروتيشن" subtitle="صفحة واحدة جاهزة للطباعة / PDF" icon="FileText" size="lg"
      footer={<><button className="btn btn-secondary" onClick={onClose}>إغلاق</button><button className="btn btn-primary" onClick={() => { document.body.classList.add("printing-report"); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove("printing-report"), 400); }, 80); }}><Icon name="Printer" size={15} /> طباعة / حفظ PDF</button></>}>
      <div id="rotation-report-print" className="rounded-2xl p-5 sm:p-6" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[10px] muted">تقرير روتيشن — منسّق الورديات الذكي</p>
            <h2 className="display-title text-[24px] mt-1">{rotation.name}</h2>
            <p className="text-[11px] muted mt-1">{rotation.hospital}{rotation.dept ? ` · ${rotation.dept}` : ""}</p>
            <p className="text-[10px] num muted mt-1">{arabicDate(rotation.start)} — {arabicDate(rotation.end)} ({rotation.days} يوم)</p>
          </div>
          <div className="text-left">
            <p className="text-[10px] muted">الطبيب</p>
            <p className="text-[13px] font-semibold">{state.doctor?.name || "—"}</p>
            <p className="text-[10px] muted mt-2">نسبة الإنجاز</p>
            <p className="num text-[22px] font-semibold" style={{ color: "var(--accent)" }}>{stats.completed}%</p>
          </div>
        </div>
        <div className="hairline my-4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ["الورديات", stats.shifts, "وردية"],
            ["الساعات", formatHours(stats.hours), "ساعة"],
            ["الليالي", stats.nights, "ليلة"],
            ["أيام الراحة", stats.offDays, "يوم"],
            ["المرضى", totalPatients, "مريض"],
            ["الإجراءات", totalProcedures, "إجراء"],
            ["إجازات طويلة (>٣)", longBlocks.length, "إجازة"],
            ["أيام الإجازات الطويلة", longDays, "يوم"]
          ].map(([label, value, unit]) => (
            <div key={label} className="rounded-xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <p className="text-[9px] muted">{label}</p>
              <p className="mt-1"><span className="num text-[20px] font-semibold">{value}</span> <span className="text-[9px] muted">{unit}</span></p>
            </div>
          ))}
        </div>
        {topProcs.length ? (
          <div className="mt-4">
            <p className="text-[10.5px] font-semibold mb-2">أكثر الإجراءات</p>
            <div className="flex flex-wrap gap-2">
              {topProcs.map((p) => <span key={p.label} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px]" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>{p.label} <b className="num">{p.n}</b></span>)}
            </div>
          </div>
        ) : null}
        {longBlocks.length ? (
          <div className="mt-4">
            <p className="text-[10.5px] font-semibold mb-2">الإجازات الطويلة</p>
            <div className="flex flex-wrap gap-2">
              {longBlocks.map((b, i) => <span key={i} className="text-[10px] rounded-lg px-2.5 py-1.5" style={{ background: "var(--e-soft)", color: "var(--e-text)" }}><b className="num">{b.days}</b> أيام · <span className="num">{arabicDate(b.start,{short:true})} — {arabicDate(b.end,{short:true})}</span></span>)}
            </div>
          </div>
        ) : null}
        <div className="hairline my-4" />
        <div className="flex items-center justify-between gap-2 text-[9px] muted">
          <span>منسّق الورديات الذكي · {state.doctor?.name || ""}</span>
          <span className="num">{arabicDate(keyOf(now))}</span>
        </div>
      </div>
    </Modal>
  );
}

function RotationDetailPanel({ state, setState, rotation, now, showToast, openShiftModal, openRotationModal, navigate, onReport }) {
  const [filter, setFilter] = useState("all"); // all | off | work | long
  if (!rotation) return null;
  const stats = rotationStats(state, rotation, now);
  const blocks = leaveBlocksForRotation(state, rotation);
  const longBlocks = blocks.filter((b) => b.days > 3);
  const longLeaveDays = longBlocks.reduce((s, b) => s + b.days, 0);
  const isPast = keyOf(now) > rotation.end;
  const isCurrent = keyOf(now) >= rotation.start && keyOf(now) <= rotation.end;

  const rows = [];
  for (let i = 0; i < rotation.days; i++) {
    const key = addDaysKey(rotation.start, i);
    const a = getAssignment(state, key);
    const type = a?.type || "OFF";
    const patients = dayPatients(state, key);
    const procs = procedureTotal(dayProcedures(state, key));
    rows.push({ key, type, code: a?.code || "", patients, procs });
  }

  const filtered = rows.filter((r) => {
    if (filter === "off") return r.type === "OFF";
    if (filter === "work") return r.type !== "OFF";
    if (filter === "long") {
      return longBlocks.some((b) => r.key >= b.start && r.key <= b.end);
    }
    return true;
  });

  const setPatients = (key, value) => {
    const n = Math.max(0, Number(value) || 0);
    setState((prev) => {
      const prevStats = prev.dayStats[key] || { patients: 0, procedures: {} };
      return { ...prev, dayStats: { ...prev.dayStats, [key]: { ...prevStats, patients: n } } };
    });
  };

  const setRowType = (key, type) => {
    setState((prev) => ({ ...prev, shifts: { ...prev.shifts, [key]: { type } } }));
  };

  const totalPatients = rows.reduce((s, r) => s + (Number(r.patients) || 0), 0);
  const totalProcedures = rows.reduce((s, r) => s + (Number(r.procs) || 0), 0);
  const goalP = Number(rotation.goalProcedures) || 0;
  const goalM = Number(rotation.goalPatients) || 0;

  return (
    <div className="panel panel-pad mt-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="num text-[11px] font-semibold px-2 py-1 rounded-lg" style={{ background: `color-mix(in srgb, ${rotation.color} 14%, transparent)`, color: rotation.color }}>روتيشن {rotation.index}</span>
            {isCurrent ? <span className="shift-chip" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>الحالي</span> : null}
            {isPast ? <span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>سابق</span> : null}
          </div>
          <h2 className="display-title text-[22px] sm:text-[26px] mt-2">{rotation.name}</h2>
          <p className="text-[11px] muted mt-1">{rotation.hospital}{rotation.dept ? ` · ${rotation.dept}` : ""}</p>
          <p className="text-[10px] muted mt-1 num">{arabicDate(rotation.start)} — {arabicDate(rotation.end)} · {rotation.days} يوم</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-secondary btn-sm" onClick={() => openRotationModal(rotation)}><Icon name="Settings2" size={14} /> تعديل الروتيشن</button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate("import")}><Icon name="FileSpreadsheet" size={14} /> استيراد جدول</button>
          <button className="btn btn-primary btn-sm" onClick={() => onReport && onReport(rotation)}><Icon name="Printer" size={14} /> تقرير PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-4">
        <StatTile label="الورديات" value={stats.shifts} icon="Stethoscope" sub={`${stats.workedShifts} منجزة`} />
        <StatTile label="المرضى" value={totalPatients} icon="Users" sub="مجموع الروتيشن" />
        <StatTile label="الليالي" value={stats.nights} icon="MoonStar" sub={`${stats.remainingNights} متبقية`} />
        <StatTile label="أيام الراحة" value={stats.offDays} icon="Coffee" sub={`من ${rotation.days} يوم`} />
        <StatTile label="إجازات طويلة" value={longBlocks.length} icon="Palmtree" sub={`${longLeaveDays} يوم (>3)`} />
        <StatTile label="الإنجاز" value={`${stats.completed}%`} icon="Target" sub={isPast ? "مكتمل" : "من الروتيشن"} />
      </div>

      <div className="mt-4 rounded-2xl p-4" style={{ background: "linear-gradient(145deg, var(--accent-soft), var(--surface-muted))", border: "1px solid var(--border)" }}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <p className="text-[11px] font-semibold inline-flex items-center gap-1.5"><Icon name="Target" size={14} style={{ color: "var(--accent)" }} /> بطاقة الروتيشن</p>
            <p className="text-[9.5px] muted mt-1">{isPast ? "ملخص نهاية الروتيشن — ما الذي أنجزته." : "تقدّمك الحي في هذا الروتيشن."}</p>
          </div>
          <span className="shift-chip" style={{ background: "var(--surface)", color: "var(--muted)" }}>{stats.completed}%</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-3">
          <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between text-[10.5px]"><span className="muted">الإجراءات المنجزة</span><span className="num font-semibold">{totalProcedures}{goalP ? ` / ${goalP}` : ""}</span></div>
            <div className="mt-2"><MiniProgress value={goalP ? Math.min(100, (totalProcedures/goalP)*100) : (stats.completed || 0)} color="var(--accent)" height={6} /></div>
            <p className="text-[9px] muted mt-1.5">{goalP ? (totalProcedures >= goalP ? "وصلت للهدف!" : `بقي ${Math.max(0, goalP-totalProcedures)} إجراء`) : "حدد هدف الإجراءات من تعديل الروتيشن."}</p>
          </div>
          <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between text-[10.5px]"><span className="muted">المرضى</span><span className="num font-semibold">{totalPatients}{goalM ? ` / ${goalM}` : ""}</span></div>
            <div className="mt-2"><MiniProgress value={goalM ? Math.min(100, (totalPatients/goalM)*100) : (stats.completed || 0)} color="var(--d)" height={6} /></div>
            <p className="text-[9px] muted mt-1.5">{goalM ? (totalPatients >= goalM ? "وصلت للهدف!" : `بقي ${Math.max(0, goalM-totalPatients)} مريض`) : "حدد هدف المرضى من تعديل الروتيشن."}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-3 text-[10px]">
          <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}><Icon name="Stethoscope" size={12} style={{ color:"var(--accent)" }} /> {stats.shifts} وردية</span>
          <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}><Icon name="MoonStar" size={12} style={{ color:"var(--n)" }} /> {stats.nights} ليالي</span>
          <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}><Icon name="Coffee" size={12} style={{ color:"var(--e)" }} /> {stats.offDays} أيام راحة</span>
        </div>
      </div>

      {longBlocks.length ? (
        <div className="mt-4 rounded-xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
          <p className="text-[10.5px] font-medium mb-2 inline-flex items-center gap-1.5"><Icon name="Palmtree" size={13} style={{ color: "var(--accent)" }} /> الإجازات الطويلة (أكثر من ٣ أيام)</p>
          <div className="flex flex-wrap gap-2">
            {longBlocks.map((b, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px]" style={{ background: "var(--e-soft)", color: "var(--e-text)" }}>
                <span className="num font-semibold">{b.days}</span> أيام
                <span className="opacity-60">·</span>
                <span className="num">{arabicDate(b.start, { short: true })} — {arabicDate(b.end, { short: true })}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-semibold">جدول الروتيشن</h3>
          <span className="text-[9.5px] muted">({filtered.length} يوم)</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[["all","الكل"],["work","ورديات"],["off","راحة"],["long","إجازات طويلة"]].map(([id, label]) => (
            <button key={id} className={`btn btn-sm ${filter === id ? "btn-primary" : "btn-secondary"}`} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="mt-3 overflow-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full text-[10.5px]" style={{ minWidth: 620 }}>
          <thead>
            <tr style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>
              <th className="text-right px-3 py-2 font-medium">التاريخ</th>
              <th className="text-right px-3 py-2 font-medium">اليوم</th>
              <th className="text-right px-3 py-2 font-medium">الشفت</th>
              <th className="text-right px-3 py-2 font-medium">الرمز</th>
              <th className="text-right px-3 py-2 font-medium">المرضى</th>
              <th className="text-right px-3 py-2 font-medium">إجراءات</th>
              <th className="text-right px-3 py-2 font-medium">تعديل</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const m = SHIFT_TYPES[r.type] || SHIFT_TYPES.OFF;
              const isToday = r.key === keyOf(now);
              const inLong = longBlocks.some((b) => r.key >= b.start && r.key <= b.end);
              return (
                <tr key={r.key} style={{ borderTop: "1px solid var(--border)", background: isToday ? "var(--accent-softer)" : inLong && r.type === "OFF" ? "color-mix(in srgb, var(--e-soft) 40%, transparent)" : undefined }}>
                  <td className="px-3 py-2 num whitespace-nowrap">{arabicDate(r.key, { short: true })}</td>
                  <td className="px-3 py-2 muted whitespace-nowrap">{WEEKDAYS_SHORT[parseKey(r.key).getDay()]}</td>
                  <td className="px-3 py-2">
                    <select className="field !py-1 !px-2 !text-[10px] !w-auto min-w-[96px]" value={r.type} onChange={(e) => setRowType(r.key, e.target.value)} style={{ color: m.text }}>
                      {["D","E","N","OFF"].map((t) => <option key={t} value={t}>{SHIFT_TYPES[t].label}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2 muted num">{r.code || "—"}</td>
                  <td className="px-3 py-2">
                    <input className="field !py-1 !px-2 !text-[10px] num w-[72px]" type="number" min="0" value={r.patients} onChange={(e) => setPatients(r.key, e.target.value)} />
                  </td>
                  <td className="px-3 py-2 num muted">{r.procs || "—"}</td>
                  <td className="px-3 py-2">
                    <button className="btn btn-ghost btn-sm" onClick={() => openShiftModal(r.key)}><Icon name="Pencil" size={12} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[9.5px] muted mt-2">يمكنك تعديل الشفت وعدد المرضى مباشرة من الجدول، أو فتح اليوم للتفاصيل.</p>
    </div>
  );
}

function CalendarPage({ state, setState, now, showToast, openShiftModal, openRotationModal, navigate }) {
  const todayKey = keyOf(now);
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const currentRot = currentRotation(state, now);
  const [selectedRotId, setSelectedRotId] = useState(() => (currentRotation(state, new Date()) || state.rotations[0] || {}).id || "");
  const [reportRotId, setReportRotId] = useState(null);
  const [yearStart, yearEnd] = state.rotations.length ? [state.rotations[0].start, state.rotations[12].end] : ["", ""];
  const selectedRot = state.rotations.find((r) => r.id === selectedRotId) || currentRot || state.rotations[0] || null;
  const reportRot = state.rotations.find((r) => r.id === reportRotId) || null;

  const summary = useMemo(() => {
    let work = 0, nights = 0, off = 0, total = 0;
    state.rotations.forEach((r) => {
      for (let i = 0; i < r.days; i++) {
        const k = addDaysKey(r.start, i);
        const a = getAssignment(state, k);
        total++;
        if (!a || a.type === "OFF") off++;
        else {
          work++;
          if (a.type === "N") nights++;
        }
      }
    });
    return { work, nights, off, total };
  }, [state.shifts, state.rotations]);

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const leading = monthStart.getDay();
  const gridStart = addDays(monthStart, -leading);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const monthShiftList = cells.filter((d) => isSameMonth(d, cursor) && getAssignment(state, keyOf(d)));
  const monthWork = monthShiftList.filter((d) => getType(state, keyOf(d)) !== "OFF").length;

  const firstRot = state.rotations[0];
  const lastRot = state.rotations[state.rotations.length - 1];
  const minMonth = firstRot ? new Date(parseKey(firstRot.start).getFullYear(), parseKey(firstRot.start).getMonth(), 1) : null;
  const maxMonth = lastRot ? new Date(parseKey(lastRot.end).getFullYear(), parseKey(lastRot.end).getMonth(), 1) : null;
  const atMin = minMonth && cursor.getTime() <= minMonth.getTime();
  const atMax = maxMonth && cursor.getTime() >= maxMonth.getTime();

  const moveMonth = (delta) => {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
    if (minMonth && next.getTime() < minMonth.getTime()) return;
    if (maxMonth && next.getTime() > maxMonth.getTime()) return;
    setCursor(next);
  };
  const goToday = () => setCursor(new Date(now.getFullYear(), now.getMonth(), 1));

  return (
    <div className="animate-page">
      <div className="flex flex-col gap-4 pt-6 pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 eyebrow"><Icon name="CalendarRange" size={13} /> السنة العملية {yearStart ? `${parseKey(yearStart).getFullYear()} / ${parseKey(yearEnd).getFullYear()}` : ""}</div>
          <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">الجدول السنوي</h1>
          <p className="text-[12px] muted mt-1.5">١٣ روتيشن · من ١ أكتوبر إلى ٣٠ سبتمبر · كل الأوقات قابلة للتخصيص</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-primary btn-sm" onClick={() => navigate("import")}>
            <Icon name="FileSpreadsheet" size={14} /> استيراد ذكي
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => currentRot && openRotationModal(currentRot)} disabled={!currentRot}>
            <Icon name="Settings2" size={14} /> توقيتات الروتيشن
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <Icon name="Printer" size={14} /> طباعة
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        <div className="panel flex items-center gap-3 px-4 py-3">
          <span className="icon-box icon-box-sm" style={{ background: "var(--d-soft)", color: "var(--d-text)" }}><Icon name="Stethoscope" size={15} /></span>
          <div><p className="text-[9.5px] muted">ورديات السنة</p><p className="num text-[18px] font-semibold leading-none mt-1">{summary.work}</p></div>
        </div>
        <div className="panel flex items-center gap-3 px-4 py-3">
          <span className="icon-box icon-box-sm" style={{ background: "var(--n-soft)", color: "var(--n-text)" }}><Icon name="MoonStar" size={15} /></span>
          <div><p className="text-[9.5px] muted">الليالي</p><p className="num text-[18px] font-semibold leading-none mt-1">{summary.nights}</p></div>
        </div>
        <div className="panel flex items-center gap-3 px-4 py-3">
          <span className="icon-box icon-box-sm" style={{ background: "var(--e-soft)", color: "var(--e-text)" }}><Icon name="Coffee" size={15} /></span>
          <div><p className="text-[9.5px] muted">أيام الراحة</p><p className="num text-[18px] font-semibold leading-none mt-1">{summary.off}</p></div>
        </div>
        <div className="panel flex items-center gap-3 px-4 py-3">
          <span className="icon-box icon-box-sm" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}><Icon name="CalendarDays" size={15} /></span>
          <div><p className="text-[9.5px] muted">أيام السنة</p><p className="num text-[18px] font-semibold leading-none mt-1">{summary.total}</p></div>
        </div>
      </div>

      <div className="panel panel-pad mb-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <SectionHead icon="Route" title="خط الروتيشنات" subtitle="اضغط أي روتيشن لتعديل اسمه وتوقيتاته" />
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] muted"><Icon name="MoveHorizontal" size={13} /> اسحب للاستعراض</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-thin" style={{ scrollbarWidth: "thin" }}>
          {state.rotations.map((r) => {
            const s = rotationStats(state, r, now);
            const isCurrent = currentRot && currentRot.id === r.id;
            const isSelected = selectedRot && selectedRot.id === r.id;
            return (
              <button key={r.id} onClick={() => { setSelectedRotId(r.id); setCursor(new Date(parseKey(r.start).getFullYear(), parseKey(r.start).getMonth(), 1)); }} className={`rotation-card ${isCurrent ? "current" : ""}`} style={isSelected ? { outline: "2px solid var(--accent)", outlineOffset: 1 } : undefined}>
                <div className="flex items-center justify-between gap-2">
                  <span className="num text-[10px] font-semibold" style={{ color: r.color }}>{String(r.index).padStart(2, "0")}</span>
                  <div className="flex items-center gap-1">
                    {isCurrent ? <span className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>الحالي</span> : <span className="text-[8.5px] faint">{s.completed}%</span>}
                    <span onClick={(e) => { e.stopPropagation(); openRotationModal(r); }} className="inline-flex h-5 w-5 items-center justify-center rounded-md hover:brightness-110" style={{ background: "var(--surface-muted)", color: "var(--muted)" }} title="تعديل الروتيشن"><Icon name="Settings2" size={10} /></span>
                  </div>
                </div>
                <p className="text-[12px] font-semibold mt-1.5 truncate">{r.name}</p>
                <p className="text-[9px] muted mt-0.5 truncate">{r.hospital}</p>
                <div className="mt-2"><MiniProgress value={s.completed} color={r.color} height={3} /></div>
                <div className="flex items-center justify-between mt-2 text-[8.5px] faint">
                  <span className="num">{arabicDate(r.start, { short: true })}</span>
                  <span className="num">{arabicDate(r.end, { short: true })}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2">
            <button className="btn btn-secondary btn-icon btn-sm" onClick={() => moveMonth(1)} aria-label="الشهر السابق" disabled={atMax}><Icon name="ChevronRight" size={16} /></button>
            <div className="text-center min-w-[136px]">
              <h2 className="font-display text-[16px] font-semibold">{monthLabel(cursor.getFullYear(), cursor.getMonth())}</h2>
              <p className="text-[9.5px] muted mt-0.5">{monthWork} وردية هذا الشهر</p>
            </div>
            <button className="btn btn-secondary btn-icon btn-sm" onClick={() => moveMonth(-1)} aria-label="الشهر التالي" disabled={atMin}><Icon name="ChevronLeft" size={16} /></button>
            <button className="btn btn-ghost btn-sm" onClick={goToday}>اليوم</button>
          </div>
          <div className="flex items-center gap-3 text-[10px] muted">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full dot-D" /> D صباحي</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full dot-E" /> E مسائي</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full dot-N" /> N ليلي</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full dot-OFF" /> راحة</span>
          </div>
        </div>
        <div className="px-2.5 sm:px-4 pb-4 pt-2">
          <div className="calendar-grid">
            {WEEKDAYS_SHORT.map((w) => <div key={w} className="calendar-weekday">{w}</div>)}
          </div>
          <div className="calendar-grid mt-0.5">
            {cells.map((d) => {
              const k = keyOf(d);
              const inMonth = isSameMonth(d, cursor);
              const rot = state.rotations.find((r) => r.start && r.end && k >= r.start && k <= r.end) || null;
              if (!rot) return <div key={k} className="calendar-day outside" aria-hidden="true" />;
              const a = getAssignment(state, k);
              const t = a ? a.type : "OFF";
              const isToday = k === todayKey;
              const meta = SHIFT_TYPES[t];
              return (
                <button
                  key={k}
                  onClick={() => openShiftModal(k)}
                  className={`calendar-day ${!inMonth ? "outside" : ""} ${isToday ? "today" : ""}`}
                  style={{
                    "--rot": rot?.color || "var(--accent)",
                    background: inMonth && t && t !== "OFF"
                      ? `color-mix(in srgb, var(--${t.toLowerCase()}-soft) 62%, var(--surface-muted))`
                      : undefined
                  }}
                  aria-label={`${arabicDate(k)} — ${SHIFT_TYPES[t].label}`}
                >
                  {rot ? <span className="rotation-mark" /> : null}
                  <div className="flex items-start justify-between gap-1">
                    <span className="day-number">{d.getDate()}</span>
                    {a?.code ? <span className="cal-code">{a.code}</span> : null}
                  </div>
                  {t ? (
                    <div className="cal-day-shift">
                      <span className="cal-shift-line">
                        <span className={`shift-dot dot-${t}`} />
                        <span>{t === "OFF" ? "راحة" : meta.label}{t !== "OFF" ? <span className="cal-short"> · {meta.short}</span> : null}</span>
                      </span>
                      {t !== "OFF" ? <span className="text-[8.5px] faint hidden sm:block">{timeLabelFromString(getTimes(state, k)[t]?.start)}</span> : null}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t text-[10px] muted" style={{ borderColor: "var(--border)" }}>
          <span className="inline-flex items-center gap-1.5"><Icon name="MousePointerClick" size={12} /> انقر على أي يوم لتعديل الشفت فوراً</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1 w-4 rounded-full" style={{ background: "var(--accent)" }} /> شريط لون الروتيشن الحالي</span>
        </div>
      </div>

      <RotationDetailPanel
        state={state}
        setState={setState}
        rotation={selectedRot}
        now={now}
        showToast={showToast}
        openShiftModal={openShiftModal}
        openRotationModal={openRotationModal}
        navigate={navigate}
        onReport={(r) => setReportRotId(r.id)}
      />
      <RotationReportModal rotation={reportRot} state={state} now={now} onClose={() => setReportRotId(null)} />
    </div>
  );
}

function ShiftEditorModal({ state, setState, dateKey, open, onClose, showToast }) {
  const [type, setType] = useState("OFF");
  const [code, setCode] = useState("");
  const [patients, setPatients] = useState(0);
  useEffect(() => {
    if (!open || !dateKey) return;
    const a = getAssignment(state, dateKey);
    setType(a?.type || "OFF");
    setCode(a?.code || "");
    setPatients(dayPatients(state, dateKey));
  }, [open, dateKey, state.shifts, state.dayStats]);
  if (!open || !dateKey) return null;
  const rot = getRotationForDate(state, dateKey);
  const times = getTimes(state, dateKey);
  const currentProcs = procedureTotal(dayProcedures(state, dateKey));

  const save = () => {
    setState((prev) => {
      const prevStats = prev.dayStats[dateKey] || { patients: 0, procedures: {} };
      return {
        ...prev,
        shifts: { ...prev.shifts, [dateKey]: { type, ...(code && type !== "OFF" ? { code } : {}) } },
        dayStats: { ...prev.dayStats, [dateKey]: { ...prevStats, patients: Math.max(0, Number(patients) || 0) } }
      };
    });
    showToast(`تم تحديث ${arabicDate(dateKey, { short: true })} إلى ${SHIFT_TYPES[type].label}.`, "CalendarCheck2");
    onClose();
  };

  return (
    <Modal
      open={open} onClose={onClose} title="تعديل الشفت" subtitle={`${arabicDate(dateKey)} · ${rot ? rot.name : "خارج الروتيشن"}`} icon="CalendarClock"
      footer={<><button className="btn btn-secondary" onClick={onClose}>إلغاء</button><button className="btn btn-primary" onClick={save}><Icon name="Check" size={15} /> حفظ التعديل</button></>}
    >
      <div className="grid grid-cols-2 gap-2.5">
        {["D", "E", "N", "OFF"].map((t) => {
          const m = SHIFT_TYPES[t];
          const active = type === t;
          return (
            <button
              key={t}
              onClick={() => { setType(t); if (t === "OFF") setCode(""); }}
              className="rounded-2xl p-3.5 text-right transition"
              style={{
                border: `1.5px solid ${active ? "var(--accent)" : "var(--border)"}`,
                background: active ? "var(--accent-softer)" : "var(--surface-solid)",
                boxShadow: active ? "0 0 0 3px var(--accent-soft)" : "none"
              }}
            >
              <div className="flex items-center justify-between">
                <span className="icon-box icon-box-sm" style={{ background: m.soft, color: m.text }}><TypeIcon type={t} size={15} /></span>
                <span className="num text-[10px] font-semibold" style={{ color: active ? "var(--accent)" : "var(--faint)" }}>{t}</span>
              </div>
              <p className="text-[13px] font-semibold mt-2.5">{m.label}</p>
              <p className="text-[10px] muted mt-0.5">{t === "OFF" ? "بدون وردية" : shiftEndLabel(dateKey, t, times)}</p>
            </button>
          );
        })}
      </div>

      {type !== "OFF" ? (
        <div className="mt-4">
          <label className="field-label">رمز منطقة الطوارئ (اختياري)</label>
          <div className="flex flex-wrap gap-1.5">
            <button className={`btn btn-sm ${!code ? "btn-primary" : "btn-secondary"}`} onClick={() => setCode("")}>بدون رمز</button>
            {Object.entries(ZONE_CODES).map(([c, info]) => (
              <button key={c} className={`btn btn-sm ${code === c ? "btn-primary" : "btn-secondary"}`} onClick={() => setCode(c)} title={info.desc}>{c} · {info.label}</button>
            ))}
          </div>
          {code ? <p className="text-[10px] muted mt-2 inline-flex items-center gap-1.5"><Icon name="Siren" size={11} /> {ZONE_CODES[code].desc}</p> : null}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="rounded-2xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
          <label className="field-label mb-1.5">عدد المرضى (لهذا اليوم)</label>
          <div className="flex items-center gap-2">
            <button className="btn btn-secondary btn-icon btn-sm" onClick={() => setPatients((p) => Math.max(0, (Number(p) || 0) - 1))} aria-label="إنقاص المرضى"><Icon name="Minus" size={12} /></button>
            <input className="field !py-1.5 text-center num" type="number" min="0" value={patients} onChange={(e) => setPatients(Math.max(0, Number(e.target.value) || 0))} />
            <button className="btn btn-secondary btn-icon btn-sm" onClick={() => setPatients((p) => (Number(p) || 0) + 1)} aria-label="زيادة المرضى"><Icon name="Plus" size={12} /></button>
          </div>
          <p className="text-[9px] muted mt-1.5">يُستخدم في إحصائيات الروتيشن.</p>
        </div>
        <StatTile label="إجراءات" value={currentProcs} icon="Stethoscope" />
        <StatTile label="مدة الشفت" value={type === "OFF" ? "—" : formatHours(times[type]?.hours || 0)} unit="ساعة" icon="Timer" />
      </div>
      <div className="mt-4 rounded-xl px-3 py-2.5 text-[10px] leading-relaxed muted" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
        <span className="inline-flex items-center gap-1.5"><Icon name="Info" size={12} /> أوقات الروتيشن الحالي: صباحي {timeLabelFromString(times.D.start)} · مسائي {timeLabelFromString(times.E.start)} · ليلي {timeLabelFromString(times.N.start)}. يمكن تغييرها من توقيتات الروتيشن.</span>
      </div>
    </Modal>
  );
}

function RotationEditorModal({ rotation, open, onClose, setState, state, now, showToast }) {
  const [name, setName] = useState("");
  const [hospital, setHospital] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [times, setTimes] = useState(clone(DEFAULT_TIMES));
  const [goalProcedures, setGoalProcedures] = useState("");
  const [goalPatients, setGoalPatients] = useState("");

  useEffect(() => {
    if (!open || !rotation) return;
    setName(rotation.name);
    setHospital(rotation.hospital);
    setStart(rotation.start || "");
    setEnd(rotation.end || "");
    setTimes(rotationTimes(rotation.times));
    setGoalProcedures(rotation.goalProcedures ?? "");
    setGoalPatients(rotation.goalPatients ?? "");
  }, [open, rotation]);

  if (!open || !rotation) return null;
  const updateTime = (type, key, value) => {
    setTimes((prev) => ({ ...prev, [type]: { ...prev[type], [key]: value } }));
  };
  const applyAll = () => {
    setState((prev) => ({
      ...prev,
      rotations: prev.rotations.map((r) => ({ ...r, times: clone(times) }))
    }));
    showToast("تم تعميم التوقيتات على الروتيشنات الـ ١٣.", "Layers");
  };
  const save = () => {
    const sDate = start || rotation.start;
    const eDate = end || rotation.end;
    if (sDate > eDate) { showToast("تاريخ بداية الروتيشن يجب أن يكون قبل النهاية.", "TriangleAlert"); return; }
    const days = Math.max(1, diffDays(eDate, sDate) + 1);
    setState((prev) => {
      const rotations = prev.rotations
        .map((r) => r.id === rotation.id ? { ...r, name: name.trim() || r.name, hospital: hospital.trim() || r.hospital, start: sDate, end: eDate, days, times: clone(times), goalProcedures: goalProcedures === "" ? "" : Math.max(0, Number(goalProcedures)||0), goalPatients: goalPatients === "" ? "" : Math.max(0, Number(goalPatients)||0) } : r)
        .sort((a,b)=>a.start.localeCompare(b.start))
        .map((r,i)=>({ ...r, index: i+1 }));
      // احذف أي وردية أصبحت خارج تواريخ الروتيشنات بعد التعديل.
      const shifts = {};
      Object.keys(prev.shifts || {}).forEach((k) => {
        if (rotations.some((r) => k >= r.start && k <= r.end)) shifts[k] = prev.shifts[k];
      });
      return { ...prev, rotations, shifts };
    });
    showToast("تم حفظ إعدادات الروتيشن.", "Route");
    onClose();
  };

  return (
    <Modal
      open={open} onClose={onClose} title={`الروتيشن ${rotation.index} · ${rotation.name}`} subtitle={`${arabicDate(rotation.start, { short: true })} — ${arabicDate(rotation.end, { short: true })}`} icon="Route"
      footer={<><button className="btn btn-secondary" onClick={applyAll}><Icon name="Layers" size={14} /> تعميم على الكل</button><button className="btn btn-primary" onClick={save}><Icon name="Check" size={15} /> حفظ</button></>}
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="field-label">اسم القسم / الروتيشن</label>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: قلب" />
        </div>
        <div>
          <label className="field-label">المستشفى</label>
          <input className="field" value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="اسم المستشفى" />
        </div>
        <div>
          <label className="field-label">تاريخ البداية</label>
          <input className="field" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label className="field-label">تاريخ النهاية</label>
          <input className="field" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div>
          <label className="field-label">هدف الإجراءات (اختياري)</label>
          <input className="field" type="number" min="0" value={goalProcedures} onChange={(e) => setGoalProcedures(e.target.value)} placeholder="مثال: 20" />
        </div>
        <div>
          <label className="field-label">هدف المرضى (اختياري)</label>
          <input className="field" type="number" min="0" value={goalPatients} onChange={(e) => setGoalPatients(e.target.value)} placeholder="مثال: 200" />
        </div>
      </div>
      <p className="text-[9.5px] muted mt-2">يمكنك تغيير تواريخ الروتيشن لتطابق جدولك الحقيقي (حتى لو يبدأ منتصف/نهاية الشهر).</p>
      <div className="mt-4 flex items-center justify-between">
        <div>
          <p className="text-[12.5px] font-medium">توقيتات الشفتات</p>
          <p className="text-[10px] muted mt-0.5">بداية الشفت ومدته لكل نوع. التغيير يُطبّق على أيام هذا الروتيشن.</p>
        </div>
        <span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>{rotationProgressLabel(rotation, now)}</span>
      </div>
      <div className="mt-3 space-y-2">
        {["D", "E", "N"].map((t) => {
          const m = SHIFT_TYPES[t];
          const end = (() => {
            const start = timeToMinutes(times[t].start);
            const mins = start + Number(times[t].hours) * 60;
            return minutesToTime(mins);
          })();
          return (
            <div key={t} className="rounded-2xl p-3.5" style={{ border: "1px solid var(--border)", background: "var(--surface-solid)" }}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="icon-box icon-box-sm" style={{ background: m.soft, color: m.text }}><TypeIcon type={t} size={15} /></span>
                <div className="min-w-[80px]">
                  <p className="text-[12px] font-semibold">{m.label}</p>
                  <p className="text-[9.5px] muted">{t} · {m.english}</p>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-2 min-w-[190px]">
                  <label className="block">
                    <span className="text-[9.5px] muted block mb-1">البداية</span>
                    <input type="time" className="field !min-h-[38px] !text-[12px]" value={times[t].start} onChange={(e) => updateTime(t, "start", e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="text-[9.5px] muted block mb-1">المدة (ساعات)</span>
                    <input type="number" min="1" max="24" step="0.5" className="field !min-h-[38px] !text-[12px]" value={times[t].hours} onChange={(e) => updateTime(t, "hours", clamp(Number(e.target.value), 1, 24))} />
                  </label>
                </div>
                <div className="text-left">
                  <p className="text-[9px] muted">ينتهي</p>
                  <p className="num text-[12px] font-semibold mt-1">{timeLabelFromString(end)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4">
        <StatTile label="ورديات" value={rotationStats(state, rotation, now).shifts} icon="CalendarDays" />
        <StatTile label="إجمالي الساعات" value={formatHours(rotationStats(state, rotation, now).hours)} unit="ساعة" icon="Clock3" />
        <StatTile label="المرضى" value={rotationStats(state, rotation, now).patients} icon="Users" />
      </div>
      <p className="text-[10px] muted mt-3 leading-relaxed inline-flex items-start gap-1.5">
        <Icon name="Info" size={12} className="mt-0.5 shrink-0" />
        «تعميم على الكل» ينسخ هذه التوقيتات لكل الروتيشنات الـ ١٣. «حفظ» يطبّقها على هذا الروتيشن فقط.
      </p>
    </Modal>
  );
}
