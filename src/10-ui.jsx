/* ============================================================
   UI primitives
   ============================================================ */
function Icon({ name = "Circle", size = 18, strokeWidth = 1.9, className = "", style }) {
  const def = (window.lucide && window.lucide.icons && window.lucide.icons[name]) || (window.lucide && window.lucide.icons && window.lucide.icons.Circle);
  if (!def) return null;
  const attrs = def[1] || {};
  const children = def[2] || [];
  return React.createElement(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: attrs.viewBox || "0 0 24 24",
      width: size,
      height: size,
      fill: attrs.fill || "none",
      stroke: attrs.stroke || "currentColor",
      strokeWidth: strokeWidth,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: `lucide lucide-${name} ${className}`,
      style,
      "aria-hidden": "true",
      focusable: "false"
    },
    children.map(([tag, childAttrs], i) => React.createElement(tag, { ...childAttrs, key: i }))
  );
}

function TypeIcon({ type = "OFF", size = 18, strokeWidth = 2 }) {
  const meta = SHIFT_TYPES[type] || SHIFT_TYPES.OFF;
  return <Icon name={meta.icon} size={size} strokeWidth={strokeWidth} />;
}

function ShiftBadge({ type, code, size = "md", showCode = true }) {
  const meta = SHIFT_TYPES[type] || SHIFT_TYPES.OFF;
  const pad = size === "sm" ? "px-2 py-0.5 text-[10px]" : "shift-chip";
  return (
    <span className={`${size === "sm" ? "inline-flex items-center gap-1 rounded-full font-semibold " + pad : pad} shift-${type}`}>
      <span className={`shift-dot dot-${type}`} />
      <span>{meta.label}</span>
      {code && showCode ? <span className="opacity-70">· {code}</span> : null}
    </span>
  );
}

function ProgressRing({
  value = 0, size = 108, stroke = 8, color = "var(--accent)", track = "var(--border)", children, className = ""
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = clamp(Number(value) || 0, 0, 100);
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function SectionHead({ icon, title, subtitle, action, tone = "accent" }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {icon ? (
          <span className="icon-box" style={tone === "accent" ? undefined : { background: "var(--surface-muted)", color: "var(--muted)" }}>
            <Icon name={icon} size={18} />
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold leading-snug">{title}</h3>
          {subtitle ? <p className="text-[11.5px] muted mt-0.5 truncate">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

function Toggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => !disabled && onChange(!checked)}
      className={`flex w-full items-center justify-between gap-4 text-right ${disabled ? "opacity-50" : ""}`}
      disabled={disabled}
    >
      <span>
        <span className="block text-[13px] font-medium">{label}</span>
        {description ? <span className="block text-[11px] muted mt-0.5">{description}</span> : null}
      </span>
      <span
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
        style={{ background: checked ? "var(--accent)" : "var(--border-strong)" }}
      >
        <span
          className="absolute h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform"
          style={{ transform: checked ? "translateX(-20px)" : "translateX(0)", right: 3 }}
        />
      </span>
    </button>
  );
}

function Segmented({ value, onChange, options, size = "md" }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl p-1" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all ${size === "sm" ? "px-2 py-1 text-[10.5px]" : "px-3 py-1.5 text-[12px]"}`}
            style={{
              background: active ? "var(--surface-solid)" : "transparent",
              color: active ? "var(--text)" : "var(--muted)",
              boxShadow: active ? "var(--shadow-sm)" : "none"
            }}
          >
            {o.icon ? <Icon name={o.icon} size={size === "sm" ? 12 : 14} /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function StatTile({ label, value, unit, icon, accent, sub, className = "" }) {
  return (
    <div className={`stat-tile ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10.5px] font-medium muted leading-tight">{label}</span>
        {icon ? <Icon name={icon} size={14} style={{ color: accent || "var(--muted)" }} /> : null}
      </div>
      <div className="flex items-baseline gap-1 mt-1.5">
        <span className="num text-[20px] font-semibold leading-none" style={{ color: accent || "var(--text)" }}>{value}</span>
        {unit ? <span className="text-[10px] muted">{unit}</span> : null}
      </div>
      {sub ? <p className="text-[10px] muted mt-1 leading-snug">{sub}</p> : null}
    </div>
  );
}

function EmptyState({ icon = "Inbox", title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-4">
      <span className="icon-box icon-box-lg mb-3" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>
        <Icon name={icon} size={22} />
      </span>
      <h4 className="text-[13px] font-semibold">{title}</h4>
      {text ? <p className="text-[11.5px] muted mt-1 max-w-[28ch] leading-relaxed">{text}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

function Modal({ open, onClose, title, subtitle, icon, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return;
    const handle = (e) => { if (e.key === "Escape") onClose && onClose(); };
    document.addEventListener("keydown", handle);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };
  return ReactDOM.createPortal(
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className={`modal-card ${widths[size] || widths.md}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b" style={{ background: "color-mix(in srgb, var(--surface-solid) 92%, transparent)", borderColor: "var(--border)", backdropFilter: "blur(16px)" }}>
          <div className="flex items-center gap-3 min-w-0">
            {icon ? <span className="icon-box"><Icon name={icon} size={18} /></span> : null}
            <div className="min-w-0">
              <h2 className="font-display text-[16px] font-semibold leading-tight">{title}</h2>
              {subtitle ? <p className="text-[11.5px] muted mt-0.5">{subtitle}</p> : null}
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="إغلاق">
            <Icon name="X" size={17} />
          </button>
        </div>
        <div className="px-5 sm:px-6 py-5">{children}</div>
        {footer ? <div className="sticky bottom-0 px-5 sm:px-6 py-4 border-t flex flex-wrap items-center justify-end gap-2" style={{ background: "color-mix(in srgb, var(--surface-solid) 94%, transparent)", borderColor: "var(--border)", backdropFilter: "blur(16px)" }}>{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = "تأكيد", danger = false }) {
  return (
    <Modal
      open={open} onClose={onClose} title={title} icon={danger ? "AlertTriangle" : "Info"} size="sm"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className={danger ? "btn btn-danger" : "btn btn-primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
        </>
      }
    >
      <p className="text-[13px] leading-7 soft">{text}</p>
    </Modal>
  );
}

function TooltipBadge({ children, color }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] font-medium" style={{ background: "var(--surface-muted)", color: color || "var(--muted)" }}>
      {children}
    </span>
  );
}

function MiniProgress({ value, color = "var(--accent)", height = 5 }) {
  return (
    <div className="gauge-track" style={{ height }}>
      <div className="gauge-fill" style={{ width: `${clamp(value, 0, 100)}%`, background: color }} />
    </div>
  );
}

function MiniSparkline({ values = [], color = "var(--accent)", height = 36 }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${height - 4 - ((v - min) / range) * (height - 8)}`).join(" ");
  return (
    <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.8" />
    </svg>
  );
}

function Spinner({ size = 18 }) {
  return <span className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent" style={{ width: size, height: size, opacity: 0.65 }} />;
}

function HeaderLogo() {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center rounded-[15px] text-white shrink-0" style={{ background: "linear-gradient(140deg, #0f766e 0%, #0d9488 55%, #14b8a6 100%)", boxShadow: "0 12px 28px -14px rgba(15,118,110,.75)" }}>
      <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12h3l2-5 3.5 10 2.5-7 1.5 2H21" />
        <path d="M18.5 3.5a2.12 2.12 0 0 1 3 3L15 13l-3 1 1-3 5.5-7.5Z" opacity=".52" />
      </svg>
      <span className="absolute -bottom-1 -left-1 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-emerald-400" style={{ borderColor: "var(--bg)" }}>
        <Icon name="Check" size={8} strokeWidth={3} className="text-emerald-950" />
      </span>
    </div>
  );
}
