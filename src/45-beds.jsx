/* ============================================================
   Beds & procedures
   ============================================================ */
function BedEditModal({ open, bed, onClose, onSave, onDischarge, privacyBlur }) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!open || !bed) return;
    setCode(bed.code || "");
    setNote(bed.note || "");
  }, [open, bed]);
  if (!open || !bed) return null;
  return (
    <Modal
      open={open} onClose={onClose} title={bedLabel(bed)} subtitle={bed.occupied ? "تعديل ملاحظات الحالة" : "إشغال السرير"} icon="BedDouble" size="sm"
      footer={
        <>
          {bed.occupied ? <button className="btn btn-danger" onClick={() => { onDischarge(bed); onClose(); }}><Icon name="LogOut" size={14} /> تفريغ</button> : null}
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-primary" onClick={() => { onSave(bed, { code: code.trim() || `حالة ${bed.id}`, note: note.trim() }); onClose(); }}>
            <Icon name="Check" size={15} /> {bed.occupied ? "حفظ" : "إشغال السرير"}
          </button>
        </>
      }
    >
      <div className="rounded-xl px-3 py-2.5 mb-4 alert-soft text-[10.5px] leading-relaxed flex items-start gap-2">
        <Icon name="Shield" size={13} className="mt-0.5 shrink-0" />
        <span>لا تُدخل بيانات تعريفية للمرضى. استخدم رقماً داخلياً أو وصفاً سريرياً مختصراً فقط.</span>
      </div>
      <div>
        <label className="field-label">رمز الحالة (غير تعريفي)</label>
        <input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder={`حالة ${bed.id}`} />
      </div>
      <div className="mt-3">
        <label className="field-label">ملاحظة سريرية سريعة</label>
        <textarea className={`field ${privacyBlur ? "private-blur" : ""}`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: متابعة السوائل كل ٤ ساعات…" />
      </div>
      <p className="text-[9.5px] muted mt-3 leading-relaxed">
        لتغيير اسم السرير نفسه (مثل «غرفة ٣») أغلق هذه النافذة واستخدم زر <b>تخصيص</b> في لوحة الأسرّة.
      </p>
      {bed.occupied && bed.since ? (
        <p className="text-[10px] muted mt-3 inline-flex items-center gap-1.5"><Icon name="Clock3" size={11} /> مشغول منذ {dateTimeLabel(bed.since)}</p>
      ) : null}
    </Modal>
  );
}

function BedCard({ bed, privacyBlur, movingId, onEdit, onDischarge, onMove, onSelectTarget, onDragSwap }) {
  const isMoving = movingId === bed.id;
  const isTarget = movingId && movingId !== bed.id;
  const [dragOver, setDragOver] = React.useState(false);
  const touchRef = React.useRef(null);

  const onDragStart = (e) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/bed-id", String(bed.id));
    try { e.dataTransfer.setData("text/plain", String(bed.id)); } catch(err) {}
  };
  const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);
  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const from = Number(e.dataTransfer.getData("text/bed-id") || e.dataTransfer.getData("text/plain"));
    if (from && from !== bed.id) onDragSwap(from, bed.id);
  };

  const onPointerDown = (e) => {
    if (e.pointerType !== "touch") return;
    if (e.target.closest("button")) return;
    touchRef.current = { id: bed.id, x: e.clientX, y: e.clientY, active: false, el: e.currentTarget };
  };
  const onPointerMove = (e) => {
    const t = touchRef.current;
    if (!t || t.id !== bed.id) return;
    const dx = Math.abs(e.clientX - t.x), dy = Math.abs(e.clientY - t.y);
    if (!t.active && (dx > 10 || dy > 10)) { t.active = true; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.style.opacity = "0.6"; }
  };
  const onPointerUp = (e) => {
    const t = touchRef.current;
    if (!t || t.id !== bed.id) return;
    if (t.active) {
      e.currentTarget.style.opacity = "";
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const card = el && el.closest && el.closest("[data-bed-id]");
      const to = card ? Number(card.getAttribute("data-bed-id")) : null;
      if (to && to !== bed.id) onDragSwap(bed.id, to);
    }
    touchRef.current = null;
  };

  return (
    <div
      data-bed-id={bed.id}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className={`bed-card ${bed.occupied ? "occupied" : ""} ${isMoving ? "selected" : ""} ${isTarget || dragOver ? "moving-target" : ""}`}
      onClick={() => { if (isTarget) onSelectTarget(bed.id); }}
      role={isTarget ? "button" : undefined}
      tabIndex={isTarget ? 0 : undefined}
      onKeyDown={(e) => { if (isTarget && (e.key === "Enter" || e.key === " ")) onSelectTarget(bed.id); }}
      style={{ cursor: "grab", touchAction: "pan-y" }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px]" style={{ background: bed.occupied ? "var(--accent-soft)" : "var(--surface-muted)", color: bed.occupied ? "var(--accent)" : "var(--faint)" }}>
            <Icon name="BedDouble" size={15} />
          </span>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold truncate" title={bedLabel(bed)}>{bedLabel(bed)}</p>
            <p className="text-[9px] muted">{bed.occupied ? "مشغول" : "متاح"}</p>
          </div>
        </div>
        <span className="h-2 w-2 rounded-full mt-1" style={{ background: bed.occupied ? "var(--d)" : "var(--border-strong)" }} />
      </div>
      {bed.occupied ? (
        <>
          <div className={`mt-3 ${privacyBlur ? "private-blur" : ""}`}>
            <p className="text-[10.5px] font-medium" style={{ color: "var(--accent)" }}>{bed.code || `حالة ${bed.id}`}</p>
            <p className="text-[10px] muted mt-1 min-h-[30px] leading-relaxed line-clamp-2">{bed.note || "لا توجد ملاحظة"}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 mt-3">
            <span className="text-[8.5px] faint inline-flex items-center gap-1" title={bed.since ? dateTimeLabel(bed.since) : ""}><Icon name="Clock3" size={9} /> {bed.since ? timeLabel(new Date(bed.since)) : "—"}</span>
            <div className="flex items-center gap-1">
              <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); onMove(bed.id); }} aria-label="نقل أو تبديل السرير" style={{ color: isMoving ? "var(--accent)" : undefined }}><Icon name="ArrowLeftRight" size={12} /></button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); onEdit(bed); }} aria-label="تعديل"><Icon name="Pencil" size={12} /></button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); onDischarge(bed); }} aria-label="تفريغ السرير" style={{ color: "var(--danger)" }}><Icon name="CheckCheck" size={12} /></button>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-3 flex flex-col items-start">
          <p className="text-[10px] muted min-h-[42px] leading-relaxed">سرير جاهز لاستقبال حالة جديدة. أضف ملاحظة سريعة عند الإشغال.</p>
          <button className="btn btn-secondary btn-sm mt-1" onClick={(e) => { e.stopPropagation(); onEdit(bed); }}><Icon name="Plus" size={12} /> إشغال</button>
        </div>
      )}
    </div>
  );
}

function BedsPage({ state, setState, now, live, showToast, openHandover }) {
  const [editingBed, setEditingBed] = useState(null);
  const [movingId, setMovingId] = useState(null);
  const [layoutMode, setLayoutMode] = useState(false);
  const shiftKey = live?.active ? live.dateKey : keyOf(now);
  const rotation = currentRotation(state, now);
  const totalBeds = state.beds.length;
  const occupied = state.beds.filter((b) => b.occupied).length;
  const patients = dayPatients(state, shiftKey);
  const procs = dayProcedures(state, shiftKey);
  const procTotal = procedureTotal(procs);
  const autoAt = live?.active ? new Date(live.end.getTime() + 30 * 60000) : null;

  const saveBed = (bed, patch) => {
    setState((prev) => ({
      ...prev,
      beds: prev.beds.map((b) => b.id === bed.id ? { ...b, ...patch, occupied: true, since: b.since || new Date().toISOString() } : b)
    }));
    showToast(bed.occupied ? "تم حفظ ملاحظات السرير." : `تم إشغال ${bedLabel(bed)}.`, "BedDouble");
  };

  const discharge = (bed) => {
    if (!bed.occupied) return;
    const prevBed = { ...bed };
    setState((prev) => {
      const stats = prev.dayStats[shiftKey] || { patients: 0, procedures: {} };
      return {
        ...prev,
        beds: prev.beds.map((b) => b.id === bed.id ? { ...b, occupied: false, code: null, note: "", since: null } : b),
        dayStats: { ...prev.dayStats, [shiftKey]: { ...stats, patients: (stats.patients || 0) + 1 } }
      };
    });
    showToast(`تم تفريغ ${bedLabel(bed)} · أُضيف مريض لعدّاد الشفت.`, "LogOut", () => {
      setState((prev) => {
        const stats = prev.dayStats[shiftKey] || { patients: 0, procedures: {} };
        return {
          ...prev,
          beds: prev.beds.map((b) => b.id === bed.id ? prevBed : b),
          dayStats: { ...prev.dayStats, [shiftKey]: { ...stats, patients: Math.max(0, (stats.patients || 0) - 1) } }
        };
      });
    });
  };

  const swapBeds = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) { setMovingId(null); return; }
    const source = state.beds.find((b) => b.id === fromId);
    const target = state.beds.find((b) => b.id === toId);
    if (!source || !target) return;
    setState((prev) => {
      const from = prev.beds.find((b) => b.id === fromId);
      const to = prev.beds.find((b) => b.id === toId);
      if (!from || !to) return prev;
      const content = (bed) => ({ occupied: bed.occupied, code: bed.code, note: bed.note, since: bed.since });
      return {
        ...prev,
        beds: prev.beds.map((b) => {
          if (b.id === fromId) return { ...b, ...content(to) };
          if (b.id === toId) return { ...b, ...content(from) };
          return b;
        })
      };
    });
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    showToast(`تم تبديل محتوى ${bedLabel(source)} مع ${bedLabel(target)}.`, "ArrowLeftRight");
    setMovingId(null);
  };

  const moveTo = (targetId) => {
    if (!movingId || movingId === targetId) { setMovingId(null); return; }
    swapBeds(movingId, targetId);
  };

  const renameBed = (id, label) => {
    setState((prev) => ({ ...prev, beds: prev.beds.map((b) => b.id === id ? { ...b, label } : b) }));
  };

  const addBed = () => {
    if (totalBeds >= 20) {
      showToast("الحد الأقصى ٢٠ سريرًا.", "TriangleAlert");
      return;
    }
    setState((prev) => {
      const nextId = prev.beds.reduce((max, b) => Math.max(max, Number(b.id) || 0), 0) + 1;
      return {
        ...prev,
        beds: [...prev.beds, { id: nextId, label: `سرير ${nextId}`, occupied: false, code: null, note: "", since: null }]
      };
    });
    showToast("تمت إضافة سرير جديد — عدّل اسمه أو رتّبه.", "Plus");
  };

  const removeBed = (bed) => {
    if (bed.occupied) {
      showToast("فرّغ السرير أولًا قبل حذفه.", "TriangleAlert");
      return;
    }
    if (totalBeds <= 1) {
      showToast("يجب أن يبقى سرير واحد على الأقل.", "TriangleAlert");
      return;
    }
    setState((prev) => ({ ...prev, beds: prev.beds.filter((b) => b.id !== bed.id) }));
    showToast(`تم حذف ${bedLabel(bed)} من المنسّق.`, "Trash2");
  };

  const moveBedOrder = (index, dir) => {
    setState((prev) => {
      const next = [...prev.beds];
      const j = index + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[index], next[j]] = [next[j], next[index]];
      return { ...prev, beds: next };
    });
  };

  const addProcedure = (proc) => {
    setState((prev) => {
      const stats = prev.dayStats[shiftKey] || { patients: 0, procedures: {} };
      return {
        ...prev,
        dayStats: {
          ...prev.dayStats,
          [shiftKey]: { ...stats, procedures: { ...(stats.procedures || {}), [proc.id]: ((stats.procedures || {})[proc.id] || 0) + 1 } }
        }
      };
    });
    showToast(`تم تسجيل «${proc.label}» في الشفت${live?.active ? " الحالي" : " اليوم"}.`, proc.icon, () => {
      setState((prev) => {
        const stats = prev.dayStats[shiftKey] || { patients: 0, procedures: {} };
        return {
          ...prev,
          dayStats: {
            ...prev.dayStats,
            [shiftKey]: {
              ...stats,
              procedures: { ...(stats.procedures || {}), [proc.id]: Math.max(0, ((stats.procedures || {})[proc.id] || 0) - 1) }
            }
          }
        };
      });
    });
  };

  const rotationCumulative = useMemo(() => {
    if (!rotation) return { total: 0, byProc: {} };
    const byProc = {};
    let total = 0;
    for (let i = 0; i < rotation.days; i++) {
      const k = addDaysKey(rotation.start, i);
      const p = dayProcedures(state, k);
      Object.entries(p).forEach(([id, n]) => { byProc[id] = (byProc[id] || 0) + n; total += n; });
    }
    return { total, byProc };
  }, [state.dayStats, rotation]);

  const sortedCumulative = Object.entries(rotationCumulative.byProc).sort((a, b) => b[1] - a[1]);
  const topCum = sortedCumulative.slice(0, 4);
  const maxCum = Math.max(...topCum.map(([, n]) => n), 1);
  const currentHistory = Object.entries(procs).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

  return (
    <div className="animate-page">
      <div className="flex flex-col gap-4 pt-6 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 eyebrow"><Icon name="BedDouble" size={13} /> منسّق الأسرّة والتدخلات</div>
          <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">سريرك، إجراءاتك، وتركيزك</h1>
          <p className="text-[12px] muted mt-1.5"><span className="num">{totalBeds}</span> أسرّة نشطة · ملاحظات بدون بيانات تعريفية · إجراءات بنقرة واحدة</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-primary btn-sm" onClick={openHandover}>
            <Icon name="ClipboardList" size={14} /> تسليم الشفت
          </button>
          <button
            className={`btn btn-sm ${state.privacyBlur ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setState((prev) => ({ ...prev, privacyBlur: !prev.privacyBlur }))}
          >
            <Icon name={state.privacyBlur ? "EyeOff" : "Eye"} size={14} /> {state.privacyBlur ? "الخصوصية مفعّلة" : "تمويه الخصوصية"}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] muted" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            <Icon name="TimerReset" size={13} /> تفريغ تلقائي بعد ٣٠ دقيقة
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        <StatTile label="أسرّة مشغولة" value={`${occupied}/${totalBeds}`} icon="BedDouble" sub={`${totalBeds - occupied} متاحة الآن`} />
        <StatTile label="مرضى الشفت" value={patients} icon="Users" sub={live?.active ? `${SHIFT_TYPES[live.type].label} · ${live.dateKey === keyOf(now) ? "اليوم" : "ليلة أمس"}` : "خارج الشفت"} />
        <StatTile label="إجراءات الشفت" value={procTotal} icon="Stethoscope" sub={currentHistory.length ? `${currentHistory.length} نوع` : "لم تُسجّل بعد"} />
        <StatTile label="إجراءات الروتيشن" value={rotationCumulative.total} icon="Activity" sub={rotation ? rotation.name : "—"} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="panel panel-pad min-w-0 md:col-span-7 lg:col-span-8">
          <SectionHead
            icon="LayoutGrid"
            title="لوحة الأسرّة"
            subtitle={live?.active ? `تفريغ تلقائي مجدول ${timeLabel(autoAt)} · ${state.privacyBlur ? "خصوصية مفعّلة" : "خصوصية معطلة"}` : "لا يوجد شفت نشط — العدّاد يستخدم تاريخ اليوم"}
            action={
              <div className="flex items-center gap-1.5">
                <span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>{occupied} مشغولة</span>
                <button
                  className={`btn btn-sm ${layoutMode ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setLayoutMode((v) => !v)}
                  aria-pressed={layoutMode}
                  title="تعديل الأسرّة: الاسم، الترتيب، الإضافة والحذف"
                >
                  <Icon name={layoutMode ? "Check" : "Settings2"} size={12} />
                  {layoutMode ? "تم" : "تخصيص"}
                </button>
              </div>
            }
          />
          {layoutMode ? (
            <div className="mt-4 rounded-xl p-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <p className="text-[10.5px] font-medium inline-flex items-center gap-1.5">
                  <Icon name="SlidersHorizontal" size={12} style={{ color: "var(--accent)" }} /> تخصيص الأسرّة
                  <span className="text-[9px] muted font-normal">— الاسم يظهر في البطاقة والتسليم</span>
                </p>
                <button className="btn btn-secondary btn-sm" onClick={addBed} disabled={totalBeds >= 20}>
                  <Icon name="Plus" size={12} /> إضافة سرير
                </button>
              </div>
              <div className="space-y-1.5">
                {state.beds.map((bed, idx) => (
                  <div key={bed.id} className="flex items-center gap-1.5">
                    <span className="num text-[9px] faint w-4 text-center shrink-0">{idx + 1}</span>
                    <input
                      className="field !py-1.5 !text-[11px] min-w-0 flex-1"
                      value={bed.label == null ? "" : bed.label}
                      onChange={(e) => renameBed(bed.id, e.target.value)}
                      placeholder={`سرير ${bed.id}`}
                      aria-label={`اسم السرير رقم ${idx + 1}`}
                      maxLength={24}
                    />
                    <span
                      className="text-[8.5px] shrink-0 rounded-md px-1.5 py-1 text-center"
                      style={{
                        minWidth: 44,
                        background: bed.occupied ? "var(--accent-soft)" : "var(--surface)",
                        color: bed.occupied ? "var(--accent)" : "var(--text-faint)",
                        border: "1px solid var(--border)"
                      }}
                    >
                      {bed.occupied ? "مشغول" : "متاح"}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => moveBedOrder(idx, -1)} disabled={idx === 0} aria-label={`تحريك ${bedLabel(bed)} لأعلى`}>
                        <Icon name="ArrowUp" size={11} />
                      </button>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => moveBedOrder(idx, 1)} disabled={idx === totalBeds - 1} aria-label={`تحريك ${bedLabel(bed)} لأسفل`}>
                        <Icon name="ArrowDown" size={11} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => removeBed(bed)}
                        disabled={bed.occupied || totalBeds <= 1}
                        aria-label={`حذف ${bedLabel(bed)}`}
                        title={bed.occupied ? "فرّغ السرير أولًا" : "حذف السرير"}
                        style={{ color: bed.occupied ? "var(--text-faint)" : "var(--danger)" }}
                      >
                        <Icon name="Trash2" size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[9px] muted mt-2 leading-relaxed inline-flex items-start gap-1.5">
                <Icon name="Shield" size={11} className="mt-0.5 shrink-0" />
                <span>استخدم أسماء غير تعريفية (مثل «غرفة ٣» أو «سرير أ»). تُحفظ التعديلات تلقائيًا وتُزامن سحابيًا.</span>
              </p>
            </div>
          ) : null}
          {movingId ? (
            <div className="mt-4 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5" style={{ background: "var(--accent-soft)", border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)", color: "var(--accent)" }}>
              <span className="text-[11px] inline-flex items-center gap-1.5"><Icon name="Move" size={13} /> اختر السرير الهدف لتبديل المحتوى</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setMovingId(null)}>إلغاء</button>
            </div>
          ) : null}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
            {state.beds.map((bed) => (
              <BedCard key={bed.id} bed={bed} privacyBlur={state.privacyBlur} movingId={movingId} onEdit={setEditingBed} onDischarge={discharge} onMove={(id) => setMovingId(movingId === id ? null : id)} onSelectTarget={moveTo} onDragSwap={swapBeds} />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t text-[10px] muted" style={{ borderColor: "var(--border)" }}>
            <span className="inline-flex items-center gap-1.5"><Icon name="ShieldCheck" size={12} /> {state.privacyBlur ? "الملاحظات مموّهة — لن تظهر في لقطة الشاشة" : "يمكنك تمويه الملاحظات قبل مشاركة الشاشة"}</span>
            <span className="inline-flex items-center gap-1.5"><Icon name="Undo2" size={12} /> يمكن التراجع عن أي تفريغ خلال لحظات</span>
          </div>
        </div>

        <div className="min-w-0 md:col-span-5 lg:col-span-4 space-y-4">
          <div className="panel panel-pad">
            <SectionHead
              icon="Zap"
              title="الإجراءات السريعة"
              subtitle={`${SHIFT_TYPES[live?.active ? live.type : "OFF"].label} · ${SHIFT_TYPES[live?.active ? live.type : "OFF"].label === "راحة" ? "اليوم" : "الشفت الحالي"}`}
              action={<span className="num text-[12px] font-semibold" style={{ color: "var(--accent)" }}>{procTotal}</span>}
            />
            <div className="grid grid-cols-2 gap-2 mt-4">
              {PROCEDURES.map((p) => (
                <button key={p.id} className="procedure-btn" onClick={() => addProcedure(p)}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]" style={{ background: `color-mix(in srgb, ${p.color} 12%, transparent)`, color: p.color }}>
                    <Icon name={p.icon} size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-medium truncate">{p.label}</span>
                    <span className="block text-[9px] muted mt-0.5">{(procs[p.id] || 0)} هذا الشفت</span>
                  </span>
                  <Icon name="Plus" size={12} className="opacity-40" />
                </button>
              ))}
            </div>
          </div>

          <div className="panel panel-pad">
            <SectionHead
              icon="History"
              title="حصاد الروتيشن"
              subtitle={rotation ? `${rotation.name} · إجمالي ${rotationCumulative.total}` : "لا يوجد روتيشن حالي"}
              action={<span className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>{rotationStats(state, rotation || state.rotations[0], now).completed}%</span>}
            />
            <div className="mt-4 space-y-2.5">
              {topCum.length ? topCum.map(([id, n], i) => {
                const p = PROCEDURE_MAP[id];
                if (!p) return null;
                return (
                  <div key={id}>
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="inline-flex items-center gap-1.5 soft"><Icon name={p.icon} size={12} style={{ color: p.color }} /> {p.label}</span>
                      <span className="num font-semibold">{n}</span>
                    </div>
                    <div className="mt-1.5"><MiniProgress value={(n / maxCum) * 100} color={p.color} height={4} /></div>
                  </div>
                );
              }) : <EmptyState icon="Stethoscope" title="لا إجراءات بعد" text="سجّل إجراءك الأول من الأزرار أعلاه." />}
            </div>
          </div>
        </div>
      </div>

      <BedEditModal open={!!editingBed} bed={editingBed} onClose={() => setEditingBed(null)} onSave={saveBed} onDischarge={discharge} privacyBlur={state.privacyBlur} />
    </div>
  );
}
