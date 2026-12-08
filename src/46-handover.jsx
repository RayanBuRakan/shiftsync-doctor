/* ============================================================
   End-of-shift handover
   ============================================================ */
function endedShiftForHandover(state, now, windowMinutes = 30) {
  const today = keyOf(now);
  let best = null;
  for (let i = 0; i <= 2; i++) {
    const key = addDaysKey(today, -i);
    const assignment = getAssignment(state, key);
    if (!assignment || assignment.type === "OFF") continue;
    const win = shiftWindow(state, key, assignment.type);
    if (!win) continue;
    const elapsed = now.getTime() - win.end.getTime();
    if (elapsed >= 0 && elapsed <= windowMinutes * 60000) {
      if (!best || win.end > best.end) {
        best = { dateKey: key, type: assignment.type, start: win.start, end: win.end };
      }
    }
  }
  return best;
}

function shiftForHandover(state, now, live) {
  if (live && live.active) {
    return { dateKey: live.dateKey, type: live.type, start: live.start, end: live.end };
  }
  return endedShiftForHandover(state, now, 24 * 60);
}

function buildHandoverSnapshot(state, now, shift) {
  const dateKey = shift.dateKey;
  const type = shift.type || getType(state, dateKey) || "OFF";
  const meta = SHIFT_TYPES[type] || SHIFT_TYPES.OFF;
  const rotation = getRotationForDate(state, dateKey);
  const win = shiftWindow(state, dateKey, type);
  const start = shift.start ? new Date(shift.start) : win ? win.start : now;
  const end = shift.end ? new Date(shift.end) : win ? win.end : now;
  const hours = Math.max(0, (end.getTime() - start.getTime()) / 3600000);

  const beds = state.beds
    .filter((bed) => bed.occupied)
    .map((bed) => ({
      id: bed.id,
      label: bedLabel(bed),
      code: bed.code || `حالة ${bed.id}`,
      note: String(bed.note || "").trim(),
      since: bed.since || null
    }));

  const patients = dayPatients(state, dateKey);
  const procedures = Object.entries(dayProcedures(state, dateKey))
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ id, label: PROCEDURE_MAP[id]?.label || id, count }))
    .sort((a, b) => b.count - a.count);
  const procedureCount = procedures.reduce((sum, p) => sum + p.count, 0);

  const lines = [
    `تسليم نهاية الشفت — ${meta.label}`,
    `${arabicDate(dateKey)} · ${timeLabel(start)} — ${timeLabel(end)}`
  ];
  if (rotation) {
    lines.push(`${rotation.name} · ${rotation.hospital || "—"}${rotation.dept ? ` · ${rotation.dept}` : ""}`);
  }
  lines.push("");
  lines.push(`الأسرّة المشغولة (${beds.length}/${state.beds.length}):`);
  if (beds.length) {
    beds.forEach((bed) => {
      const since = bed.since ? ` (منذ ${timeLabel(new Date(bed.since))})` : "";
      lines.push(`• ${bed.label} — ${bed.code}${bed.note ? ` — ${bed.note}` : " — بدون ملاحظة"}${since}`);
    });
  } else {
    lines.push("• لا توجد أسرّة مشغولة.");
  }
  lines.push("");
  lines.push(`مرضى الشفت: ${patients}`);
  lines.push(
    `الإجراءات المسجّلة: ${procedureCount}${procedures.length ? ` (${procedures.map((p) => `${p.label} ×${p.count}`).join("، ")})` : ""}`
  );
  lines.push("");
  lines.push(`أُعدّ عبر منسّق الورديات الذكي · ${timeLabel(now)}`);

  return {
    dateKey,
    type,
    start,
    end,
    hours,
    rotation,
    beds,
    totalBeds: state.beds.length,
    patients,
    procedures,
    procedureCount,
    privacyBlur: !!state.privacyBlur,
    text: lines.join("\n")
  };
}

function HandoverModal({ handover, onClose, showToast }) {
  const [showText, setShowText] = useState(false);
  useEffect(() => { setShowText(false); }, [handover?.snapshot?.text]);
  useEffect(() => {
    if (!showText) return;
    const field = document.querySelector('[role="dialog"] textarea[aria-label="نص التسليم الجاهز"]');
    if (field) {
      field.focus();
      field.select();
    }
  }, [showText]);

  if (!handover) return null;
  const snapshot = handover.snapshot;
  const meta = SHIFT_TYPES[snapshot.type] || SHIFT_TYPES.OFF;
  const bedCount = snapshot.beds.length;

  const copy = async () => {
    const ok = await copyText(snapshot.text);
    if (ok) {
      showToast("تم نسخ ملخص التسليم — الصقه في مجموعة المناوبة.", "ClipboardCheck");
    } else {
      setShowText(true);
      showToast("تعذّر النسخ التلقائي — فتحنا النص الجاهز وحدّدناه لك. انسخه يدوياً.", "AlertTriangle");
    }
  };

  const share = async () => {
    const ok = await shareText("تسليم نهاية الشفت", snapshot.text);
    if (!ok) showToast("تعذّرت المشاركة. جرّب «نسخ الملخص» أو النص الجاهز.", "AlertTriangle");
  };

  const bedStatus = bedCount === 0
    ? "لا توجد حالات مشغولة"
    : bedCount === 1
      ? "حالة واحدة تحتاج متابعة"
      : bedCount === 2
        ? "حالتان تحتاجان متابعة"
        : `${bedCount} حالات تحتاج متابعة`;

  return (
    <Modal
      open
      onClose={onClose}
      title="تسليم نهاية الشفت"
      subtitle={`${arabicDate(snapshot.dateKey)} · ${meta.label} · ${timeLabel(snapshot.start)} — ${timeLabel(snapshot.end)}`}
      icon="ClipboardList"
      size="lg"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>إغلاق</button>
          <button className="btn btn-secondary" onClick={share}><Icon name="Share2" size={14} /> مشاركة</button>
          <button className="btn btn-primary" onClick={copy}><Icon name="Copy" size={15} /> نسخ الملخص</button>
        </>
      }
    >
      {handover.auto ? (
        <div className="rounded-xl px-3 py-2.5 mb-4 alert-soft text-[10.5px] leading-relaxed flex items-start gap-2">
          <Icon name="MoonStar" size={14} className="mt-0.5 shrink-0" />
          <span>انتهى شفتك الآن. هذا ملخص سريع للمناوب التالي — انسخه قبل أن تُفرّغ الأسرّة تلقائياً بعد ٣٠ دقيقة.</span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatTile label="أسرّة مشغولة" value={`${bedCount}/${snapshot.totalBeds}`} icon="BedDouble" sub={bedCount ? "جاهزة للتسليم" : "لا حالات حالياً"} />
        <StatTile label="مرضى الشفت" value={snapshot.patients} icon="Users" sub="عدّاد الشفت" />
        <StatTile label="الإجراءات" value={snapshot.procedureCount} icon="Stethoscope" sub="مسجّلة" />
        <StatTile label="مدة الشفت" value={formatHours(snapshot.hours)} unit="ساعة" icon="Clock3" sub={meta.label} />
      </div>

      {snapshot.rotation ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="shift-chip" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
            <Icon name="RotateCcw" size={11} /> {snapshot.rotation.name}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] muted" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
            <Icon name="Building2" size={11} /> {snapshot.rotation.hospital || "—"}
          </span>
        </div>
      ) : null}

      <div className="mt-5 flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold inline-flex items-center gap-1.5"><Icon name="BedDouble" size={14} style={{ color: "var(--accent)" }} /> الأسرّة المشغولة</h3>
        <span className="text-[9.5px] muted inline-flex items-center gap-1.5">
          {snapshot.privacyBlur ? <><Icon name="EyeOff" size={11} /> مموّه على الشاشة · </> : null}
          {bedStatus}
        </span>
      </div>

      <div className="mt-2.5 space-y-2 max-h-[38vh] overflow-y-auto pl-1">
        {snapshot.beds.length ? snapshot.beds.map((bed) => (
          <div key={bed.id} className="rounded-xl px-3 py-2.5" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold inline-flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}><Icon name="BedDouble" size={11} /></span>
                {bed.label}
              </span>
              <span className="text-[9px] muted inline-flex items-center gap-1"><Icon name="Clock3" size={9} /> {bed.since ? timeLabel(new Date(bed.since)) : "—"}</span>
            </div>
            <div className={snapshot.privacyBlur ? "private-blur" : ""}>
              <p className="text-[10.5px] font-medium mt-2" style={{ color: "var(--accent)" }}>{bed.code}</p>
              <p className={`text-[10px] mt-1 leading-relaxed ${bed.note ? "soft" : "faint"}`}>{bed.note || "بدون ملاحظة"}</p>
            </div>
          </div>
        )) : (
          <EmptyState icon="BedDouble" title="لا أسرّة مشغولة" text="كل الأسرّة متاحة. يمكنك نسخ الملخص كإقرار نهاية الشفت." />
        )}
      </div>

      {snapshot.procedures.length ? (
        <div className="mt-4">
          <h3 className="text-[11px] font-semibold mb-2 inline-flex items-center gap-1.5"><Icon name="Stethoscope" size={13} style={{ color: "var(--accent)" }} /> إجراءات الشفت</h3>
          <div className="flex flex-wrap gap-1.5">
            {snapshot.procedures.map((p) => (
              <span key={p.id} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px]" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
                {p.label} <b className="num">×{p.count}</b>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <details className="mt-4" open={showText} onToggle={(e) => setShowText(e.currentTarget.open)}>
        <summary className="text-[10px] muted cursor-pointer select-none inline-flex items-center gap-1.5"><Icon name="FileText" size={12} /> عرض النص الجاهز للنسخ</summary>
        <textarea
          readOnly
          value={snapshot.text}
          onFocus={(e) => e.currentTarget.select()}
          className="field mt-2.5"
          rows={8}
          dir="rtl"
          aria-label="نص التسليم الجاهز"
          style={{ fontSize: 10.5, lineHeight: 1.9, resize: "vertical" }}
        />
      </details>

      <div className="mt-4 rounded-xl px-3 py-2.5 text-[9.5px] muted leading-relaxed flex items-start gap-2" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
        <Icon name="ShieldCheck" size={12} className="mt-0.5 shrink-0" />
        <span>الملخص يستخدم رموزاً وملاحظات مجهولة الهوية فقط. راجع الحالات قبل مشاركته مع المناوب التالي.</span>
      </div>
    </Modal>
  );
}
