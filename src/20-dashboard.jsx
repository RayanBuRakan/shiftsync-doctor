/* ============================================================
   Today / Live dashboard
   ============================================================ */
function LiveShiftCard({ state, setState, now, live, navigate, showToast, openShiftModal, openHandover }) {
  const isActive = !!(live && live.active);
  const meta = SHIFT_TYPES[live?.type || "OFF"];
  const remaining = live ? (isActive ? live.end - now : live.start - now) : 0;
  const duration = formatDuration(remaining);
  const total = live ? live.end - live.start : 0;
  const elapsed = live ? clamp(now - live.start, 0, total) : 0;
  const progress = isActive ? Math.round((elapsed / total) * 100) : 0;
  const patients = live ? dayPatients(state, live.dateKey) : 0;
  const procs = live ? dayProcedures(state, live.dateKey) : {};
  const procTotal = procedureTotal(procs);
  const elapsedHours = isActive ? Math.max((now - live.start) / 3600000, 0.25) : Math.max((total || 1) / 3600000, 1);
  const pph = isActive ? patients / elapsedHours : 0;

  const updatePatients = (delta) => {
    if (!live || !isActive) return;
    setState((prev) => {
      const existing = prev.dayStats[live.dateKey] || { patients: 0, procedures: {} };
      return {
        ...prev,
        dayStats: {
          ...prev.dayStats,
          [live.dateKey]: { ...existing, patients: Math.max(0, (existing.patients || 0) + delta) }
        }
      };
    });
  };

  if (!live) {
    return (
      <div className="panel panel-pad md:col-span-7 flex flex-col items-center justify-center min-h-[330px] text-center">
        <span className="icon-box icon-box-lg mb-4"><Icon name="CalendarOff" size={23} /></span>
        <h3 className="font-display text-lg font-semibold">لا توجد ورديات قادمة</h3>
        <p className="text-[12.5px] muted mt-2 max-w-[36ch] leading-relaxed">لم نجد أي شفت غير يوم راحة في الجدول الحالي. يمكنك تعديل الجدول أو استيراد جدول جديد.</p>
        <button className="btn btn-primary mt-5" onClick={() => navigate("calendar")}>
          <Icon name="CalendarDays" size={16} /> فتح الجدول
        </button>
      </div>
    );
  }

  return (
    <div className="panel live-card panel-pad md:col-span-7 anim" style={{ "--shift": meta.color }}>
      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[15px]" style={{ background: "rgba(255,255,255,.09)", border: "1px solid rgba(255,255,255,.1)", color: meta.color }}>
              <TypeIcon type={live.type} size={21} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className={isActive ? "dot-live" : "h-2 w-2 rounded-full bg-sky-300"} />
                <span className="text-[11.5px] font-medium" style={{ color: "rgba(230,255,251,.7)" }}>{isActive ? "الشفت الحالي · مباشر" : "الشفت القادم"}</span>
              </div>
              <p className="text-[12px] mt-0.5" style={{ color: "rgba(230,255,251,.56)" }}>{relativeDay(live.dateKey, now)} · {arabicDate(live.dateKey, { noYear: true })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {live.code ? (
              <span className="live-pill">
                <Icon name="Siren" size={12} /> {ZONE_CODES[live.code]?.label || live.code}
              </span>
            ) : null}
            <span className="rounded-full px-3 py-1.5 text-[11px] font-semibold" style={{ background: "rgba(255,255,255,.1)", color: "#eafffb", border: "1px solid rgba(255,255,255,.1)" }}>
              {meta.label} · {timeLabelFromString(live.times[live.type]?.start)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11.5px] mb-1.5" style={{ color: "rgba(230,255,251,.58)" }}>{isActive ? "العد التنازلي لنهاية الشفت" : "يبدأ بعد"}</p>
            <div className="flex items-end gap-3 flex-wrap">
              {duration.days > 0 ? (
                <span className="countdown font-display text-[26px] font-semibold" style={{ color: "rgba(230,255,251,.72)" }}>{duration.days} يوم</span>
              ) : null}
              <span className="countdown display-title text-[42px] sm:text-[51px] leading-none">{duration.text}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]" style={{ color: "rgba(230,255,251,.62)" }}>
              <span className="inline-flex items-center gap-1.5"><Icon name="Clock3" size={13} /> {timeLabelFromString(live.times[live.type]?.start)} — {timeLabel(live.end)}</span>
              <span className="inline-flex items-center gap-1.5"><Icon name="Timer" size={13} /> {formatHours(live.hours)} ساعات</span>
            </div>
          </div>
          <div className="shrink-0 self-start sm:self-auto">
            <ProgressRing value={isActive ? progress : 0} size={102} stroke={7} color={meta.color} track="rgba(255,255,255,.11)">
              <span className="num display-title text-[20px] font-semibold" style={{ color: "#f2fffc" }}>{isActive ? progress : "—"}<span className="text-[11px] opacity-60">%</span></span>
              <span className="text-[9.5px] mt-0.5" style={{ color: "rgba(230,255,251,.52)" }}>{isActive ? "مضى من الشفت" : "لم يبدأ"}</span>
            </ProgressRing>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-6">
          <div className="live-stat px-3.5 py-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] leading-tight" style={{ color: "rgba(230,255,251,.58)" }}>مرضى الشفت</span>
              <Icon name="Users" size={13} style={{ color: "rgba(230,255,251,.45)" }} />
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="num display-title text-[25px] font-semibold leading-none">{patients}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => updatePatients(-1)} disabled={!isActive || patients === 0} aria-label="خفض عدد المرضى" className="live-btn flex h-7 w-7 items-center justify-center rounded-lg transition disabled:opacity-30">
                  <Icon name="Minus" size={12} />
                </button>
                <button onClick={() => updatePatients(1)} disabled={!isActive} aria-label="إضافة مريض" className="live-btn flex h-7 w-7 items-center justify-center rounded-lg transition disabled:opacity-30">
                  <Icon name="Plus" size={12} />
                </button>
              </div>
            </div>
          </div>
          <div className="live-stat px-3.5 py-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] leading-tight" style={{ color: "rgba(230,255,251,.58)" }}>الإنتاجية الآن</span>
              <Icon name="Gauge" size={13} style={{ color: "rgba(230,255,251,.45)" }} />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="num display-title text-[25px] font-semibold leading-none">{pph.toFixed(1)}</span>
              <span className="text-[9.5px]" style={{ color: "rgba(230,255,251,.5)" }}>PPH</span>
            </div>
          </div>
          <div className="live-stat px-3.5 py-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] leading-tight" style={{ color: "rgba(230,255,251,.58)" }}>الإجراءات</span>
              <Icon name="Stethoscope" size={13} style={{ color: "rgba(230,255,251,.45)" }} />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="num display-title text-[25px] font-semibold leading-none">{procTotal}</span>
              <span className="text-[9.5px]" style={{ color: "rgba(230,255,251,.5)" }}>مسجّلة</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-5">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-sm live-btn" onClick={() => navigate("beds")}>
              <Icon name="BedDouble" size={14} /> منسّق الأسرّة
            </button>
            <button className="btn btn-sm live-btn" onClick={() => navigate("beds")}>
              <Icon name="Plus" size={14} /> إجراء سريع
            </button>
            <button className="btn btn-sm live-btn" onClick={openHandover}>
              <Icon name="ClipboardList" size={14} /> تسليم الشفت
            </button>
          </div>
          <button className="text-[11px] inline-flex items-center gap-1.5 opacity-65 hover:opacity-100 transition" onClick={() => openShiftModal(live.dateKey)}>
            <Icon name="PencilLine" size={12} /> تعديل الشفت
          </button>
        </div>
      </div>
    </div>
  );
}

function RotationRadar({ state, now, rotation, navigate, openRotationModal }) {
  if (!rotation) return null;
  const stats = rotationStats(state, rotation, now);
  const days = daysBetweenInclusive(rotation.start, rotation.end);
  const dayArray = Array.from({ length: days }, (_, i) => addDaysKey(rotation.start, i));
  const todayKey = keyOf(now);

  return (
    <div className="panel panel-pad md:col-span-5 flex flex-col">
      <SectionHead
        icon="Radar"
        title="رادار الروتيشن"
        subtitle={`الروتيشن ${rotation.index} من ١٣`}
        action={
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openRotationModal(rotation)} aria-label="تعديل الروتيشن">
            <Icon name="Settings2" size={15} />
          </button>
        }
      />
      <div className="mt-4 flex items-center gap-4">
        <ProgressRing value={stats.completed} size={88} stroke={7} color={rotation.color}>
          <span className="num text-[19px] font-semibold">{stats.completed}<span className="text-[10px]">%</span></span>
          <span className="text-[8.5px] muted">إنجاز</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full shrink-0" style={{ background: rotation.color }} />
            <h4 className="font-display text-[16px] font-semibold truncate">{rotation.name}</h4>
          </div>
          <p className="text-[11.5px] muted mt-1 truncate">{rotation.hospital} · {rotation.dept}</p>
          <p className="text-[10.5px] faint mt-1.5">{arabicDate(rotation.start, { short: true })} — {arabicDate(rotation.end, { short: true })}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4">
        <div className="stat-tile !p-2.5">
          <div className="flex items-center gap-1 text-[9.5px] muted"><Icon name="MoonStar" size={11} /> ليالٍ متبقية</div>
          <p className="num text-[18px] font-semibold mt-1 leading-none">{stats.remainingNights}</p>
        </div>
        <div className="stat-tile !p-2.5">
          <div className="flex items-center gap-1 text-[9.5px] muted"><Icon name="CalendarHeart" size={11} /> نهايات أسبوع</div>
          <p className="num text-[18px] font-semibold mt-1 leading-none">{stats.weekendsRemaining}</p>
        </div>
        <div className="stat-tile !p-2.5">
          <div className="flex items-center gap-1 text-[9.5px] muted"><Icon name="Coffee" size={11} /> أطول راحة</div>
          <p className="num text-[18px] font-semibold mt-1 leading-none">{stats.longestRest}<span className="text-[9px] muted"> أيام</span></p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-medium muted">خط الروتيشن اليومي</span>
          <span className="text-[9.5px] faint">{rotationProgressLabel(rotation, now)}</span>
        </div>
        <div className="flex items-end gap-[3px]" aria-label="خريطة أيام الروتيشن">
          {dayArray.map((k) => {
            const t = getType(state, k) || "OFF";
            const isToday = k === todayKey;
            const future = k > todayKey;
            return (
              <span
                key={k}
                title={`${arabicDate(k, { short: true })} · ${SHIFT_TYPES[t].label}`}
                className="flex-1 rounded-[3px] transition-opacity hover:opacity-100"
                style={{
                  height: t === "N" ? 22 : t === "OFF" ? 10 : 18,
                  background: `var(--${t.toLowerCase()})`,
                  opacity: isToday ? 1 : future ? 0.32 : 0.66,
                  outline: isToday ? "2px solid var(--text)" : "none",
                  outlineOffset: 1.5
                }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between mt-2.5">
          <div className="flex items-center gap-2.5 text-[9px] muted">
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full dot-D" /> صباحي</span>
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full dot-E" /> مسائي</span>
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full dot-N" /> ليلي</span>
          </div>
          {stats.nextRestKey ? (
            <span className="text-[9.5px] muted">راحة قادمة: <strong className="font-medium" style={{ color: "var(--text-soft)" }}>{relativeDay(stats.nextRestKey, now)}</strong></span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-2xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
        <span className="icon-box icon-box-sm" style={{ background: "var(--accent-soft)" }}><Icon name="Sparkles" size={14} /></span>
        <p className="text-[10.5px] leading-relaxed muted flex-1">
          {stats.nextRestKey
            ? `أقرب فرصة للراحة: ${relativeDay(stats.nextRestKey, now)}${stats.nextRestLength > 1 ? ` · ${stats.nextRestLength} أيام متتالية` : ""}`
            : "لا توجد راحة قادمة قريبة في هذا الروتيشن."}
        </p>
        <button className="btn btn-ghost btn-icon btn-sm shrink-0" onClick={() => navigate("calendar")} aria-label="عرض الجدول">
          <Icon name="ArrowLeft" size={14} />
        </button>
      </div>
    </div>
  );
}

function HydrationCard({ state, setState, now, active, showToast }) {
  const dateKey = active?.active ? active.dateKey : keyOf(now);
  const wellness = state.wellness[dateKey] || { water: 0, caffeine: 0 };
  const target = state.settings.targetWater || 8;
  const limit = state.settings.caffeineLimit || 3;
  const night = nextNightShift(state, now);
  const cutoff = night ? new Date(night.end.getTime() - 4 * 3600000) : null;
  const afterCutoff = cutoff ? now >= cutoff : false;
  const cups = Array.from({ length: target }, (_, i) => i);
  const remaining = Math.max(0, target - (wellness.water || 0));

  const update = (patch) => {
    setState((prev) => ({
      ...prev,
      wellness: {
        ...prev.wellness,
        [dateKey]: { water: 0, caffeine: 0, ...(prev.wellness[dateKey] || {}), ...patch }
      }
    }));
  };
  const addCaffeine = () => {
    if ((wellness.caffeine || 0) >= limit) {
      showToast("وصلت للحد الآمن من الكافيين لهذه الليلة. جرّب ماءً أو تمراً بدلاً منه.", "Coffee");
      return;
    }
    update({ caffeine: (wellness.caffeine || 0) + 1, caffeineAt: new Date().toISOString() });
  };

  return (
    <div className="panel panel-pad md:col-span-6 lg:col-span-4 flex flex-col">
      <SectionHead
        icon="GlassWater"
        title="الترطيب والكافيين"
        subtitle={`هدف اليوم ${target} أكواب`}
        action={<span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>{remaining} متبقية</span>}
      />
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "linear-gradient(160deg, rgba(56,189,248,.14), var(--surface-muted))", border: "1px solid var(--border)" }}>
            <Icon name="Droplets" size={23} style={{ color: "#38bdf8" }} />
            <span className="num absolute -bottom-1 -left-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold" style={{ background: "var(--surface-solid)", border: "1px solid var(--border)", color: "var(--text-soft)" }}>{wellness.water || 0}/{target}</span>
          </div>
          <div>
            <p className="text-[12px] font-medium">{remaining === 0 ? "أحسنت، هدف الترطيب مكتمل" : `${remaining} أكواب حتى الهدف`}</p>
            <p className="text-[10.5px] muted mt-0.5">رشفة صغيرة كل ٤٥ دقيقة</p>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {cups.map((i) => (
          <button
            key={i}
            onClick={() => update({ water: i < (wellness.water || 0) ? i : i + 1 })}
            className={`water-drop ${i < (wellness.water || 0) ? "filled" : ""}`}
            aria-label={`تسجيل ${i + 1} أكواب ماء`}
            title={`${i + 1} / ${target}`}
          >
            <Icon name="Droplet" size={15} strokeWidth={i < (wellness.water || 0) ? 2.4 : 1.8} />
          </button>
        ))}
        <button className="water-drop" onClick={() => update({ water: target })} aria-label="إكمال هدف الماء" title="إكمال الهدف" style={{ width: 28 }}>
          <Icon name="Check" size={13} />
        </button>
      </div>

      <div className="hairline my-4" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="icon-box icon-box-sm" style={{ background: "var(--e-soft)", color: "var(--e-text)" }}><Icon name="Coffee" size={14} /></span>
          <div>
            <p className="text-[11.5px] font-medium">كافيين</p>
            <p className={`text-[10px] ${afterCutoff && (wellness.caffeine || 0) > 0 ? "text-[var(--danger)]" : "muted"}`}>{wellness.caffeine || 0} من {limit} أكواب</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn btn-secondary btn-icon btn-sm" onClick={() => update({ caffeine: Math.max(0, (wellness.caffeine || 0) - 1) })} aria-label="خفض الكافيين"><Icon name="Minus" size={12} /></button>
          <button className="btn btn-secondary btn-icon btn-sm" onClick={addCaffeine} aria-label="إضافة كافيين"><Icon name="Plus" size={12} /></button>
        </div>
      </div>

      <div className="mt-3 rounded-xl px-3 py-2.5 text-[10px] leading-relaxed" style={{ background: afterCutoff ? "var(--danger-soft)" : "var(--surface-muted)", color: afterCutoff ? "var(--danger)" : "var(--muted)" }}>
        <div className="flex items-start gap-2">
          <Icon name={afterCutoff ? "BellRing" : "MoonStar"} size={12} className="mt-0.5 shrink-0" />
          <span>
            {night
              ? afterCutoff
                ? `تجاوزت وقت الكافيين الآمن (${timeLabel(cutoff)}). تبقّى أقل من ٤ ساعات على نهاية شفتك الليلي — أوقف القهوة الآن.`
                : `آخر وقت للكافيين: ${timeLabel(cutoff)} · قبل نهاية الشفت الليلي (${timeLabel(night.end)}) بأربع ساعات.`
              : "لا يوجد شفت ليلي خلال الأيام العشرة القادمة."}
          </span>
        </div>
      </div>
    </div>
  );
}

function FamilyCard({ state, setState, now, showToast }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(addDaysKey(keyOf(now), 1));
  const [time, setTime] = useState("18:00");
  const items = [...state.family].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = items.filter((f) => !f.done);

  const add = () => {
    if (!title.trim()) return;
    setState((prev) => ({
      ...prev,
      family: [...prev.family, { id: uid("fam"), title: title.trim(), date, time, done: false, icon: "Heart" }]
    }));
    setTitle("");
    setAdding(false);
    showToast("أضيف الالتزام العائلي إلى منسّقك.", "HeartHandshake");
  };
  const toggle = (id) => {
    setState((prev) => ({ ...prev, family: prev.family.map((f) => f.id === id ? { ...f, done: !f.done } : f) }));
  };
  const share = async () => {
    const text = `التزاماتي العائلية القادمة:\n${upcoming.slice(0, 6).map((f) => `• ${f.title} — ${arabicDate(f.date, { short: true })}، ${timeLabelFromString(f.time)}`).join("\n")}\n\n— ${state.doctor.name}`;
    const ok = await copyText(text);
    showToast(ok ? "نُسخت التزاماتك العائلية — شاركها مع من تحب." : "تعذّر النسخ، جرّب مرة أخرى.", "Share2");
  };

  return (
    <div className="panel panel-pad md:col-span-6 lg:col-span-4 flex flex-col">
      <SectionHead
        icon="HeartHandshake"
        title="منسّق الأسرة والمنزل"
        subtitle="ما بعد الشفت، أولاً"
        action={<button className="btn btn-ghost btn-icon btn-sm" onClick={share} aria-label="مشاركة الالتزامات"><Icon name="Share2" size={15} /></button>}
      />
      <div className="mt-3 flex-1">
        {upcoming.length === 0 ? (
          <EmptyState icon="Home" title="لا توجد التزامات قادمة" text="أضف موعداً عائلياً صغيراً بعد شفتك." />
        ) : (
          <div>
            {upcoming.slice(0, 3).map((f) => (
              <div className="family-row" key={f.id}>
                <button onClick={() => toggle(f.id)} className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition" style={{ borderColor: "var(--border-strong)", background: "var(--surface-solid)" }} aria-label={`إنجاز ${f.title}`}>
                  <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)", opacity: 0 }} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium truncate">{f.title}</p>
                  <p className="text-[9.5px] muted mt-0.5">{relativeDay(f.date, now)} · {timeLabelFromString(f.time)}</p>
                </div>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>
                  <Icon name={f.icon || "Heart"} size={13} />
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {adding ? (
        <div className="mt-3 rounded-2xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
          <input className="field !min-h-[38px] !text-[12px]" placeholder="مثال: العشاء العائلي" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus onKeyDown={(e) => e.key === "Enter" && add()} />
          <div className="grid grid-cols-2 gap-2 mt-2">
            <input type="date" className="field !min-h-[38px] !text-[11px]" value={date} onChange={(e) => setDate(e.target.value)} />
            <input type="time" className="field !min-h-[38px] !text-[11px]" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-2">
            <button className="btn btn-primary btn-sm flex-1" onClick={add}><Icon name="Plus" size={13} /> إضافة</button>
            <button className="btn btn-secondary btn-sm" onClick={() => setAdding(false)}>إلغاء</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <button className="btn btn-secondary btn-sm flex-1" onClick={share}><Icon name="Share2" size={13} /> مشاركة</button>
          <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setAdding(true)} aria-label="إضافة التزام"><Icon name="Plus" size={14} /></button>
        </div>
      )}
    </div>
  );
}

function BriefingCard({ state, now, active, rotation, showToast }) {
  const water = state.wellness[active?.active ? active.dateKey : keyOf(now)] || { water: 0, caffeine: 0 };
  const target = state.settings.targetWater || 8;
  const nearestFamily = [...state.family].filter((f) => !f.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const rotStats = rotation ? rotationStats(state, rotation, now) : null;
  const night = nextNightShift(state, now);
  const cutoff = night ? new Date(night.end.getTime() - 4 * 3600000) : null;
  const items = [];

  if (active?.active) {
    items.push({ icon: "Stethoscope", color: "var(--accent)", text: `أنت الآن في شفت ${SHIFT_TYPES[active.type].label}؛ بقي ${formatDuration(active.end - now).text} حتى نهايته.` });
  } else if (active?.upcoming) {
    items.push({ icon: "Clock3", color: "var(--accent)", text: `شفتك القادم ${SHIFT_TYPES[active.type].label} ${relativeDay(active.dateKey, now)} عند ${timeLabel(active.start)}.` });
  }
  if (water.water < target) items.push({ icon: "Droplets", color: "#38bdf8", text: `شربت ${water.water} من ${target} أكواب ماء. اجعل قارورة الماء قريبة منك.` });
  if (night && cutoff && now >= cutoff && water.caffeine > 0) items.push({ icon: "Coffee", color: "var(--danger)", text: `توقف عن الكافيين الآن؛ نهاية الشفت الليلي ${timeLabel(night.end)}.` });
  if (rotStats) items.push({ icon: "MoonStar", color: "var(--n)", text: `تبقّى ${rotStats.remainingNights} ليالٍ في روتيشن ${rotation.name}، وأقرب راحة ${rotStats.nextRestKey ? relativeDay(rotStats.nextRestKey, now) : "غير محددة"}.` });
  if (nearestFamily) items.push({ icon: "HeartHandshake", color: "var(--e)", text: `لديك «${nearestFamily.title}» ${relativeDay(nearestFamily.date, now)} الساعة ${timeLabelFromString(nearestFamily.time)}.` });

  const text = `إحاطة ${state.doctor.name} — ${arabicDate(keyOf(now))}\n${items.map((i) => `• ${i.text}`).join("\n")}`;

  return (
    <div className="panel panel-pad md:col-span-12 lg:col-span-4 flex flex-col overflow-hidden relative">
      <div className="absolute inset-x-0 top-0 h-28 pointer-events-none" style={{ background: "radial-gradient(80% 100% at 85% 0%, var(--accent-soft), transparent)" }} />
      <div className="relative">
        <SectionHead icon="Sparkles" title="الإحاطة الذكية" subtitle="ملخّصك قبل الشفت" action={<span className="inline-flex items-center gap-1 text-[9.5px] muted"><span className="dot-live" /> الآن</span>} />
        <div className="mt-4 space-y-3 flex-1">
          {items.slice(0, 5).map((item, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg" style={{ background: "var(--surface-muted)", color: item.color }}>
                <Icon name={item.icon} size={12} />
              </span>
              <p className="text-[11px] leading-relaxed soft">{item.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button
            className="btn btn-secondary btn-sm flex-1"
            onClick={async () => {
              const ok = await copyText(text);
              showToast(ok ? "نُسخت الإحاطة إلى الحافظة." : "تعذّر نسخ الإحاطة.", "ClipboardCheck");
            }}
          >
            <Icon name="Copy" size={13} /> نسخ الإحاطة
          </button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => window.print()} aria-label="طباعة الإحاطة"><Icon name="Printer" size={14} /></button>
        </div>
      </div>
    </div>
  );
}

function TodayPage({ state, setState, now, live, navigate, showToast, openShiftModal, openRotationModal, openHandover, reminders, push }) {
  const rotation = currentRotation(state, now);
  const todayKey = keyOf(now);
  const yearEnd = state.rotations[12]?.end;
  const yearStart = state.rotations[0]?.start;
  const yearProgress = yearStart && yearEnd ? clamp(Math.round((diffDays(todayKey, yearStart) + 1) / (diffDays(yearEnd, yearStart) + 1) * 100), 0, 100) : 0;
  const annual = useMemo(() => annualStats(state, now), [state, now]);
  const firstName = state.doctor.name.replace(/^د\.?\s*/, "").split(" ")[0] || state.doctor.name;

  return (
    <div className="animate-page">
      <section className="flex flex-col gap-5 pt-6 pb-1 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 eyebrow">
            <span className="dot-live" />
            <span>{arabicDate(keyOf(now))}</span>
            <span className="opacity-30">·</span>
            <span>{timeLabel(now)}</span>
          </div>
          <h1 className="display-title text-[27px] sm:text-[34px] leading-tight mt-2">
            {greetingFor(now, live)}، <span style={{ color: "var(--accent)" }}>{firstName}</span>
          </h1>
          <p className="text-[12.5px] sm:text-[13px] muted mt-2 max-w-[58ch] leading-relaxed">
            {live?.active
              ? `أنت في قلب الشفت ${SHIFT_TYPES[live.type].label}. خذ نفساً، رتّب أولوياتك، ودعنا نتابع الباقي.`
              : live?.upcoming
                ? `لا يوجد شفت نشط الآن. شفتك القادم ${SHIFT_TYPES[live.type].label} ${relativeDay(live.dateKey, now)} — وقت جيد للراحة والترطيب.`
                : "يومك هادئ. راجع جدولك القادم وخصص وقتاً لنفسك ولعائلتك."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate("calendar")}>
            <Icon name="CalendarDays" size={14} /> الجدول
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate("swap")}>
            <Icon name="ArrowLeftRight" size={14} /> محاكي التبديل
          </button>
          <div className="hidden sm:flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <div className="text-left">
              <p className="text-[9px] muted">إنجاز السنة</p>
              <p className="num text-[12px] font-semibold">{yearProgress}%</p>
            </div>
            <div className="w-20"><MiniProgress value={yearProgress} height={5} /></div>
          </div>
        </div>
      </section>

      <NextShiftCountdown state={state} setState={setState} now={now} live={live} reminders={reminders} push={push} showToast={showToast} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-5">
        <LiveShiftCard state={state} setState={setState} now={now} live={live} navigate={navigate} showToast={showToast} openShiftModal={openShiftModal} openHandover={openHandover} />
        <RotationRadar state={state} now={now} rotation={rotation} navigate={navigate} openRotationModal={openRotationModal} />
        <HydrationCard state={state} setState={setState} now={now} active={live} showToast={showToast} />
        <FamilyCard state={state} setState={setState} now={now} showToast={showToast} />
        <BriefingCard state={state} now={now} active={live} rotation={rotation} showToast={showToast} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
        <StatTile label="ساعات العام" value={formatHours(annual.hours)} unit="ساعة" icon="Clock3" sub={`${annual.shifts} وردية`} />
        <StatTile label="مرضى العام" value={annual.patients} unit="مريض" icon="Users" sub={`${annual.pph.toFixed(1)} PPH`} />
        <StatTile label="إجراءات العام" value={annual.procedures} unit="إجراء" icon="Stethoscope" sub={`${annual.completedRotations} روتیشن مكتمل`} />
        <StatTile label="ليالٍ هذا العام" value={annual.nights} unit="ليلة" icon="MoonStar" sub={`${annual.off} يوم راحة`} />
      </div>
    </div>
  );
}
