/* ============================================================
   Annual harvest & reports
   ============================================================ */
function conicGradient(entries, total) {
  if (!total) return "var(--border)";
  let acc = 0;
  const stops = entries.map(([id, n]) => {
    const p = PROCEDURE_MAP[id];
    const start = (acc / total) * 360;
    acc += n;
    const end = (acc / total) * 360;
    return `${p ? p.color : "var(--muted)"} ${start}deg ${end}deg`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

function ReportsPage({ state, setState, now, showToast, saveNow }) {
  const annual = useMemo(() => annualStats(state, now), [state, now]);
  const todayKey = keyOf(now);
  const [metric, setMetric] = useState("patients");
  const [selected, setSelected] = useState(() => {
    const cur = currentRotation(state, now);
    return cur ? cur.index - 1 : 0;
  });

  const procTotals = useMemo(() => {
    const totals = {};
    let total = 0;
    state.rotations.forEach((r) => {
      for (let i = 0; i < r.days; i++) {
        const k = addDaysKey(r.start, i);
        if (k > todayKey) continue;
        Object.entries(dayProcedures(state, k)).forEach(([id, n]) => {
          totals[id] = (totals[id] || 0) + n;
          total += n;
        });
      }
    });
    return { totals, total, sorted: Object.entries(totals).sort((a, b) => b[1] - a[1]) };
  }, [state.dayStats, state.rotations, todayKey]);

  const metrics = {
    hours: { label: "الساعات", unit: "ساعة", key: "workedHours", fmt: (v) => formatHours(v) },
    patients: { label: "المرضى", unit: "مريض", key: "patients", fmt: (v) => String(v) },
    pph: { label: "PPH", unit: "PPH", key: "pph", fmt: (v) => (Number(v) || 0).toFixed(1) },
    procedures: { label: "الإجراءات", unit: "إجراء", key: "procedures", fmt: (v) => String(v) }
  };
  const m = metrics[metric];
  const values = annual.perRotation.map((r) => Number(r.stats[m.key]) || 0);
  const max = Math.max(...values, 1);
  const sel = annual.perRotation[selected] || annual.perRotation[0];
  const selValue = sel ? values[selected] || 0 : 0;

  const exportCSV = () => {
    const header = ["#", "الروتيشن", "القسم", "المستشفى", "من", "إلى", "ساعات العمل", "الورديات", "المرضى", "PPH", "الليالي", "الإجراءات", "نسبة الإنجاز"];
    const rows = annual.perRotation.map((r, i) => [
      r.index, r.name, r.dept, r.hospital, r.start, r.end,
      formatHours(r.stats.workedHours), r.stats.workedShifts, r.stats.patients,
      r.stats.workedHours ? (r.stats.patients / r.stats.workedHours).toFixed(2) : "0",
      r.stats.nights, r.stats.procedures, `${r.stats.completed}%`
    ]);
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    downloadBlob(`shiftsync-report-${todayKey}.csv`, csv, "text/csv;charset=utf-8");
    showToast("تم تصدير تقرير CSV.", "FileDown");
  };

  const exportJSON = () => {
    const payload = { ...state, exportedAt: new Date().toISOString(), exportVersion: APP_VERSION, annualSummary: annual };
    downloadBlob(`shiftsync-backup-${todayKey}.json`, JSON.stringify(payload, null, 2));
    saveNow && saveNow();
    showToast("تم تنزيل نسخة احتياطية كاملة من بياناتك.", "DatabaseBackup");
  };

  return (
    <div className="animate-page" id="annual-report">
      <div className="print-only mb-4" style={{ borderBottom: "1px solid #d8e1e1", paddingBottom: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>الحصاد السنوي — {state.doctor.name}</h1>
        <p style={{ fontSize: 11, color: "#556" }}>{state.doctor.specialty} · {state.doctor.hospital} · السنة العملية {state.rotations[0]?.start} إلى {state.rotations[12]?.end}</p>
        <p style={{ fontSize: 10, color: "#667" }}>تاريخ التقرير: {arabicDate(todayKey)}</p>
      </div>

      <div className="flex flex-col gap-4 pt-6 pb-3 lg:flex-row lg:items-end lg:justify-between no-print">
        <div>
          <div className="flex items-center gap-2 eyebrow"><Icon name="BarChart3" size={13} /> الحصاد السنوي</div>
          <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">حصاد السنة في لمحة</h1>
          <p className="text-[12px] muted mt-1.5">قارن الـ ١٣ روتيشن، صدّر تقريرك، واحتفظ بنسخة آمنة من بياناتك.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn btn-secondary btn-sm" onClick={exportJSON}><Icon name="DatabaseBackup" size={14} /> نسخة JSON</button>
          <button className="btn btn-secondary btn-sm" onClick={exportCSV}><Icon name="FileDown" size={14} /> ملخص CSV</button>
          <button className="btn btn-primary btn-sm" onClick={() => window.print()}><Icon name="Printer" size={14} /> طباعة / PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-4">
        <StatTile label="ساعات العمل" value={formatHours(annual.workedHours)} unit="ساعة" icon="Clock3" sub={`من ${formatHours(annual.plannedHours)} مخططة`} />
        <StatTile label="المرضى" value={annual.patients} unit="مريض" icon="Users" sub={`${annual.workedShifts} وردية فعلية`} />
        <StatTile label="متوسط PPH" value={annual.pph.toFixed(1)} unit="PPH" icon="Gauge" sub="مرضى / ساعة" />
        <StatTile label="الإجراءات" value={annual.procedures} unit="إجراء" icon="Stethoscope" sub="عبر السنة" />
        <StatTile label="الليالي" value={annual.nights} icon="MoonStar" sub={`${annual.off} يوم راحة`} />
        <StatTile label="روتيشن مكتمل" value={`${annual.completedRotations}/13`} icon="Trophy" sub={`${annual.perRotation.filter((r) => r.stats.completed > 0 && r.stats.completed < 100).length} قيد الإنجاز`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="panel panel-pad min-w-0 md:col-span-7 lg:col-span-8 print-block">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHead icon="ChartNoAxesColumnIncreasing" title="مقارنة الروتيشنات" subtitle="اختر المؤشر واضغط أي عمود لعرض التفاصيل" />
            <div className="no-print">
              <Segmented
                value={metric} onChange={setMetric} size="sm"
                options={[
                  { value: "patients", label: "المرضى" },
                  { value: "hours", label: "الساعات" },
                  { value: "pph", label: "PPH" },
                  { value: "procedures", label: "الإجراءات" }
                ]}
              />
            </div>
          </div>

          <div className="relative mt-6 pr-7">
            <div className="absolute right-0 top-0 bottom-6 flex flex-col justify-between text-[8.5px] faint num">
              <span>{m.fmt(max)}</span>
              <span>{m.fmt(max * 0.75)}</span>
              <span>{m.fmt(max * 0.5)}</span>
              <span>{m.fmt(max * 0.25)}</span>
              <span>0</span>
            </div>
            <div className="relative h-[240px]">
              {[0, 25, 50, 75, 100].map((p) => <div key={p} className="chart-grid-line" style={{ bottom: `${p}%` }} />)}
              <div className="relative flex items-stretch h-full gap-0.5">
                {annual.perRotation.map((r, i) => {
                  const v = values[i];
                  const pct = max ? (v / max) * 100 : 0;
                  const active = selected === i;
                  return (
                    <button
                      key={r.id}
                      className={`chart-bar ${active ? "active" : ""}`}
                      onMouseEnter={() => setSelected(i)}
                      onFocus={() => setSelected(i)}
                      onClick={() => setSelected(i)}
                      title={`${r.name}: ${m.fmt(v)} ${m.unit}`}
                      aria-label={`${r.name}: ${m.fmt(v)} ${m.unit}`}
                    >
                      <div className="flex-1 w-full flex flex-col justify-end items-center min-h-0 pb-1">
                        {active ? <span className="num text-[8.5px] font-semibold mb-1" style={{ color: "var(--text)" }}>{m.fmt(v)}</span> : null}
                        <div className="bar-fill" style={{ height: `${Math.max(pct, 1)}%`, background: `linear-gradient(180deg, ${r.color || "var(--accent)"}, color-mix(in srgb, ${r.color || "var(--accent)"} 55%, transparent))` }} />
                      </div>
                      <span className={`bar-label ${active ? "!text-[var(--accent)] font-semibold" : ""}`}>{r.index}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {sel ? (
            <div className="mt-4 rounded-2xl p-3.5 flex flex-wrap items-center gap-x-6 gap-y-2" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg num text-[10px] font-semibold" style={{ background: sel.color, color: "#fff" }}>{sel.index}</span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold truncate">{sel.name}</p>
                  <p className="text-[9px] muted truncate">{sel.hospital} · {arabicDate(sel.start, { short: true })} — {arabicDate(sel.end, { short: true })}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mr-auto">
                <div><p className="text-[8.5px] muted">{m.label}</p><p className="num text-[15px] font-semibold">{m.fmt(selValue)} <span className="text-[8px] muted">{m.unit}</span></p></div>
                <div><p className="text-[8.5px] muted">المرضى</p><p className="num text-[15px] font-semibold">{sel.stats.patients}</p></div>
                <div><p className="text-[8.5px] muted">PPH</p><p className="num text-[15px] font-semibold">{sel.stats.pph.toFixed(1)}</p></div>
                <div><p className="text-[8.5px] muted">إنجاز</p><p className="num text-[15px] font-semibold">{sel.stats.completed}%</p></div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="panel panel-pad min-w-0 md:col-span-5 lg:col-span-4 print-block">
          <SectionHead icon="PieChart" title="توزيع الإجراءات" subtitle={`${procTotals.total} إجراء هذا العام`} />
          <div className="flex justify-center mt-5">
            <div className="relative h-[150px] w-[150px] rounded-full" style={{ background: conicGradient(procTotals.sorted, procTotals.total) }}>
              <div className="absolute inset-[20px] rounded-full flex flex-col items-center justify-center" style={{ background: "var(--surface-solid)" }}>
                <span className="num display-title text-[26px] font-semibold">{procTotals.total}</span>
                <span className="text-[9px] muted">إجراء إجمالي</span>
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            {procTotals.sorted.slice(0, 5).map(([id, n]) => {
              const p = PROCEDURE_MAP[id];
              if (!p) return null;
              return (
                <div key={id} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[10.5px] soft"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} /> {p.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="num text-[10.5px] font-semibold">{n}</span>
                    <span className="text-[8.5px] faint w-8 text-left">{procTotals.total ? Math.round((n / procTotals.total) * 100) : 0}%</span>
                  </div>
                </div>
              );
            })}
            {!procTotals.sorted.length ? <p className="text-center text-[10px] muted py-4">لا توجد إجراءات مسجّلة بعد.</p> : null}
          </div>
        </div>
      </div>

      <div className="panel mt-4 overflow-hidden print-block">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
          <SectionHead icon="Table2" title="تفاصيل السنة" subtitle="ملخص كل روتيشن" />
          <span className="text-[9.5px] muted no-print inline-flex items-center gap-1"><Icon name="Save" size={11} /> محفوظ محلياً</span>
        </div>
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[10.5px] min-w-[760px]">
            <thead>
              <tr style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>
                {["#", "الروتيشن", "الفترة", "الساعات", "الورديات", "المرضى", "PPH", "الليالي", "الإجراءات", "الإنجاز"].map((h) => (
                  <th key={h} className="text-right font-medium px-3 py-2.5 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {annual.perRotation.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }} className="hover:bg-[var(--accent-softer)] transition-colors">
                  <td className="px-3 py-2.5 num font-semibold" style={{ color: r.color }}>{r.index}</td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-[11px]">{r.name}</p>
                    <p className="text-[8.5px] muted">{r.hospital}</p>
                  </td>
                  <td className="px-3 py-2.5 num text-[9.5px] muted whitespace-nowrap">{arabicDate(r.start, { short: true })} — {arabicDate(r.end, { short: true })}</td>
                  <td className="px-3 py-2.5 num">{formatHours(r.stats.workedHours)}</td>
                  <td className="px-3 py-2.5 num">{r.stats.workedShifts}</td>
                  <td className="px-3 py-2.5 num">{r.stats.patients}</td>
                  <td className="px-3 py-2.5 num font-medium">{r.stats.pph.toFixed(1)}</td>
                  <td className="px-3 py-2.5 num">{r.stats.nights}</td>
                  <td className="px-3 py-2.5 num">{r.stats.procedures}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12"><MiniProgress value={r.stats.completed} color={r.color} height={4} /></div>
                      <span className="num text-[9px]">{r.stats.completed}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel panel-pad mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 print-block">
        <div className="flex items-center gap-3">
          <span className="icon-box"><Icon name="CloudOff" size={18} /></span>
          <div>
            <p className="text-[11.5px] font-medium">بياناتك تبقى على جهازك</p>
            <p className="text-[10px] muted mt-0.5">تُحفظ تلقائياً في LocalStorage — نزّل نسخة JSON احتياطياً بشكل دوري.</p>
          </div>
        </div>
        <div className="flex gap-2 no-print">
          <button className="btn btn-secondary btn-sm" onClick={exportJSON}><Icon name="DatabaseBackup" size={13} /> نسخة احتياطية</button>
          <button className="btn btn-secondary btn-sm" onClick={exportCSV}><Icon name="FileDown" size={13} /> CSV</button>
        </div>
      </div>
    </div>
  );
}
