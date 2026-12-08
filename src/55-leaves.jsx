/* ============================================================
   Leaves / rest days tab
   ============================================================ */
function LeavesPage({ state, now }) {
  const todayKey = keyOf(now);
  const all = state.rotations.map((r) => {
    const stats = rotationStats(state, r, now);
    const blocks = leaveBlocksForRotation(state, r);
    const longBlocks = blocks.filter((b) => b.days > 3);
    const longDays = longBlocks.reduce((s, b) => s + b.days, 0);
    const longest = blocks.reduce((m, b) => Math.max(m, b.days), 0);
    const isPast = todayKey > r.end;
    const isCurrent = todayKey >= r.start && todayKey <= r.end;
    return { r, stats, blocks, longBlocks, longDays, longest, isPast, isCurrent };
  });

  const totals = all.reduce((acc, x) => {
    acc.rest += x.stats.offDays;
    acc.work += x.stats.shifts;
    acc.longBlocks += x.longBlocks.length;
    acc.longDays += x.longDays;
    acc.longest = Math.max(acc.longest, x.longest);
    return acc;
  }, { rest: 0, work: 0, longBlocks: 0, longDays: 0, longest: 0 });

  const totalDays = state.rotations.reduce((s, r) => s + r.days, 0);

  return (
    <div className="animate-page">
      <div className="pt-6 pb-4">
        <div className="flex items-center gap-2 eyebrow"><Icon name="Palmtree" size={13} /> إجازاتك وراحةك</div>
        <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">حاسبة أيام الراحة</h1>
        <p className="text-[12px] muted mt-1.5">أيام الراحة لكل روتيشن + الإجازات الطويلة (أكثر من ٣ أيام) + الإجمالي السنوي</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-4">
        <StatTile label="إجمالي أيام الراحة" value={totals.rest} icon="Coffee" sub={`من ${totalDays} يوم`} />
        <StatTile label="إجمالي الورديات" value={totals.work} icon="Stethoscope" sub="كل الروتيشنات" />
        <StatTile label="إجازات طويلة" value={totals.longBlocks} icon="Palmtree" sub="أكثر من ٣ أيام" />
        <StatTile label="أيام الإجازات الطويلة" value={totals.longDays} icon="CalendarDays" sub="مجموع أيامها" />
        <StatTile label="أطول إجازة" value={totals.longest} icon="MoonStar" sub="يوم متتالي" />
      </div>

      <div className="panel panel-pad">
        <SectionHead icon="BarChart3" title="تفصيل كل روتيشن" subtitle="الراحة، الإجازات الطويلة، ونسبة العمل/الراحة" />
        <div className="mt-4 overflow-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
          <table className="w-full text-[10.5px]" style={{ minWidth: 860 }}>
            <thead>
              <tr style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>
                <th className="text-right px-3 py-2.5 font-medium">الروتيشن</th>
                <th className="text-right px-3 py-2.5 font-medium">الفترة</th>
                <th className="text-right px-3 py-2.5 font-medium">أيام الراحة</th>
                <th className="text-right px-3 py-2.5 font-medium">الورديات</th>
                <th className="text-right px-3 py-2.5 font-medium">نسبة الراحة</th>
                <th className="text-right px-3 py-2.5 font-medium">إجازات طويلة (&gt;٣)</th>
                <th className="text-right px-3 py-2.5 font-medium">أيامها</th>
                <th className="text-right px-3 py-2.5 font-medium">أطول إجازة</th>
                <th className="text-right px-3 py-2.5 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {all.map(({ r, stats, longBlocks, longDays, longest, isPast, isCurrent }) => {
                const restPct = r.days ? Math.round((stats.offDays / r.days) * 100) : 0;
                return (
                  <tr key={r.id} style={{ borderTop: "1px solid var(--border)", background: isCurrent ? "var(--accent-softer)" : undefined }}>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: r.color }} />
                        <span className="font-medium truncate">{r.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 muted num whitespace-nowrap">{arabicDate(r.start, { short: true })} — {arabicDate(r.end, { short: true })}</td>
                    <td className="px-3 py-2.5 num font-semibold" style={{ color: "var(--e-text)" }}>{stats.offDays}</td>
                    <td className="px-3 py-2.5 num">{stats.shifts}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-[90px]">
                        <div className="flex-1"><MiniProgress value={restPct} color="var(--e)" height={4} /></div>
                        <span className="num muted text-[9.5px] w-8">{restPct}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 num">{longBlocks.length}</td>
                    <td className="px-3 py-2.5 num">{longDays || "—"}</td>
                    <td className="px-3 py-2.5 num">{longest || "—"}</td>
                    <td className="px-3 py-2.5">
                      <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ background: isCurrent ? "var(--accent-soft)" : "var(--surface-muted)", color: isCurrent ? "var(--accent)" : "var(--muted)" }}>
                        {isCurrent ? "حالي" : isPast ? "سابق" : "قادم"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              <tr style={{ borderTop: "2px solid var(--border-strong)", background: "var(--surface-muted)", fontWeight: 600 }}>
                <td className="px-3 py-2.5">الإجمالي</td>
                <td className="px-3 py-2.5 muted">كل السنة</td>
                <td className="px-3 py-2.5 num" style={{ color: "var(--e-text)" }}>{totals.rest}</td>
                <td className="px-3 py-2.5 num">{totals.work}</td>
                <td className="px-3 py-2.5 num muted">{totalDays ? Math.round((totals.rest / totalDays) * 100) : 0}%</td>
                <td className="px-3 py-2.5 num">{totals.longBlocks}</td>
                <td className="px-3 py-2.5 num">{totals.longDays}</td>
                <td className="px-3 py-2.5 num">{totals.longest}</td>
                <td className="px-3 py-2.5 muted">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {all.filter((x) => x.longBlocks.length > 0).map(({ r, longBlocks, isCurrent }) => (
          <div key={r.id} className="panel panel-pad">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: r.color }} />
                <h3 className="text-[12.5px] font-semibold truncate">{r.name}</h3>
                {isCurrent ? <span className="shift-chip" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>الحالي</span> : null}
              </div>
              <span className="text-[10px] muted">{longBlocks.length} إجازة طويلة · {longBlocks.reduce((s,b)=>s+b.days,0)} يوم</span>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {longBlocks.map((b, i) => (
                <div key={i} className="rounded-xl px-3 py-2" style={{ background: "var(--e-soft)", border: "1px solid color-mix(in srgb, var(--e) 18%, transparent)" }}>
                  <div className="flex items-center gap-2">
                    <span className="num text-[16px] font-semibold" style={{ color: "var(--e-text)" }}>{b.days}</span>
                    <span className="text-[10px]" style={{ color: "var(--e-text)" }}>أيام متتالية</span>
                  </div>
                  <p className="text-[9.5px] muted mt-1 num">{arabicDate(b.start, { short: true })} — {arabicDate(b.end, { short: true })}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
        {!all.some((x) => x.longBlocks.length > 0) ? (
          <EmptyState icon="Palmtree" title="لا توجد إجازات طويلة" text="لا توجد فترة راحة أطول من ٣ أيام متتالية في الجدول الحالي." />
        ) : null}
      </div>
    </div>
  );
}
