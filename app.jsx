
/* ===== 00-core.jsx ===== */
/* ============================================================
   منسّق الورديات الذكي للطبيب
   Core: constants, dates, state, selectors
   ============================================================ */
const { useState, useEffect, useMemo, useRef, useCallback } = React;

const STORE_KEY = "shiftsync-doctor-v1";
const APP_VERSION = "1.11";

const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];
const WEEKDAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const WEEKDAYS_SHORT = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

const SHIFT_TYPES = {
  D: {
    label: "صباحي", short: "D", icon: "Sunrise", english: "Day",
    start: "07:00", hours: 9,
    color: "var(--d)", soft: "var(--d-soft)", text: "var(--d-text)",
    gradient: "linear-gradient(135deg, #0ba678, #34d399)",
    description: "شفت نهاري"
  },
  E: {
    label: "مسائي", short: "E", icon: "Sunset", english: "Evening",
    start: "15:00", hours: 8,
    color: "var(--e)", soft: "var(--e-soft)", text: "var(--e-text)",
    gradient: "linear-gradient(135deg, #e99a20, #f6c15c)",
    description: "شفت مسائي"
  },
  N: {
    label: "ليلي", short: "N", icon: "MoonStar", english: "Night",
    start: "23:00", hours: 9,
    color: "var(--n)", soft: "var(--n-soft)", text: "var(--n-text)",
    gradient: "linear-gradient(135deg, #6175d8, #9aa8f4)",
    description: "شفت ليلي"
  },
  OFF: {
    label: "راحة", short: "OFF", icon: "Coffee", english: "Off",
    start: null, hours: 0,
    color: "var(--off)", soft: "var(--off-soft)", text: "var(--off-text)",
    gradient: "linear-gradient(135deg, #94a3b8, #cbd5e1)",
    description: "يوم راحة"
  }
};

const ZONE_CODES = {
  TL: { label: "قائد فريق", desc: "Team Leader — طوارئ" },
  C2: { label: "منطقة C2", desc: "منطقة سريرية C2" },
  C3: { label: "منطقة C3", desc: "منطقة سريرية C3" },
  T: { label: "مسار سريع", desc: "Fast Track" }
};

const PROCEDURES = [
  { id: "catheter", label: "قسطرة", icon: "Activity", color: "#0ea5e9" },
  { id: "suture", label: "خياطة", icon: "Bandage", color: "#f59e0b" },
  { id: "ultrasound", label: "سونار", icon: "ScanLine", color: "#8b5cf6" },
  { id: "intubation", label: "تنبيب", icon: "Wind", color: "#14b8a6" },
  { id: "ecg", label: "تخطيط قلب", icon: "HeartPulse", color: "#ef6a6a" },
  { id: "iv", label: "خط وريدي", icon: "Droplets", color: "#3b82f6" },
  { id: "lumbar", label: "بزل قطني", icon: "Syringe", color: "#a855f7" },
  { id: "casting", label: "تجبير", icon: "Bone", color: "#84cc16" }
];

const PROCEDURE_MAP = Object.fromEntries(PROCEDURES.map((p) => [p.id, p]));

const ROTATION_TEMPLATES = [
  { name: "باطنة عامة", hospital: "مستشفى النور التخصصي", dept: "القسم الداخلي", color: "#0f766e" },
  { name: "طوارئ", hospital: "مستشفى النور التخصصي", dept: "الطوارئ", color: "#e99a20" },
  { name: "قلب", hospital: "مركز الحياة للقلب", dept: "القلب والأوعية", color: "#e05a72" },
  { name: "عناية مركزة", hospital: "مستشفى النور التخصصي", dept: "ICU", color: "#6175d8" },
  { name: "جراحة عامة", hospital: "مستشفى الشفاء", dept: "الجراحة", color: "#0e7490" },
  { name: "أطفال", hospital: "مستشفى الرحمة", dept: "طب الأطفال", color: "#d97706" },
  { name: "نساء وتوليد", hospital: "مستشفى الرحمة", dept: "النساء", color: "#be123c" },
  { name: "طب أسرة", hospital: "مركز الصحة المجتمعي", dept: "الرعاية الأولية", color: "#15803d" },
  { name: "أعصاب", hospital: "مستشفى الأمل", dept: "الأعصاب", color: "#7c3aed" },
  { name: "جراحة عظام", hospital: "مستشفى الشفاء", dept: "العظام", color: "#4d7c0f" },
  { name: "مسالك بولية", hospital: "مستشفى الأمل", dept: "المسالك", color: "#0284c7" },
  { name: "جلدية", hospital: "عيادات السلام", dept: "الجلدية", color: "#c026d3" },
  { name: "باطنة — التخرج", hospital: "مستشفى النور التخصصي", dept: "القسم الداخلي", color: "#0d9488" }
];

const SHIFT_PATTERNS = [
  ["D", "D", "E", "N", "OFF", "OFF", "D"],
  ["E", "N", "OFF", "D", "D", "OFF", "E"],
  ["D", "N", "OFF", "E", "E", "OFF", "D"],
  ["N", "OFF", "E", "E", "D", "OFF", "D"],
  ["D", "OFF", "D", "N", "OFF", "E", "E"]
];

const DEFAULT_TIMES = {
  D: { start: "07:00", hours: 9 },
  E: { start: "15:00", hours: 8 },
  N: { start: "23:00", hours: 9 }
};

/* ---------------- Dates ---------------- */
const pad2 = (n) => String(n).padStart(2, "0");
const clone = (obj) => JSON.parse(JSON.stringify(obj));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function startOfDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function keyOf(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function parseKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}
function addDaysKey(key, n) {
  return keyOf(addDays(parseKey(key), n));
}
function diffDays(aKey, bKey) {
  return Math.round((parseKey(aKey) - parseKey(bKey)) / 86400000);
}
function monthKey(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}
function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function yearRangeFromStart(startKey) {
  const start = parseKey(startKey);
  const end = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate() - 1);
  return [start, end];
}
function defaultAcademicStart(now = new Date()) {
  const y = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;
  return `${y}-10-01`;
}
function arabicDate(key, opts = {}) {
  const d = parseKey(key);
  const day = d.getDate();
  const month = MONTHS_AR[d.getMonth()];
  const year = d.getFullYear();
  if (opts.short) return `${day} ${month}`;
  if (opts.noYear) return `${WEEKDAYS_AR[d.getDay()]}، ${day} ${month}`;
  return `${WEEKDAYS_AR[d.getDay()]}، ${day} ${month} ${year}`;
}
function arabicDateFromDate(d, opts = {}) {
  return arabicDate(keyOf(d), opts);
}
function timeLabelFromString(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = hhmm.split(":").map(Number);
  const period = h < 12 ? "ص" : "م";
  const hr = h % 12 || 12;
  return `${hr}:${pad2(m || 0)} ${period}`;
}
function timeLabel(date) {
  if (!date) return "—";
  return timeLabelFromString(`${pad2(date.getHours())}:${pad2(date.getMinutes())}`);
}
function dateTimeLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${arabicDateFromDate(d, { short: true })} · ${timeLabel(d)}`;
}
function relativeDay(key, now = new Date()) {
  const delta = diffDays(key, keyOf(now));
  if (delta === 0) return "اليوم";
  if (delta === 1) return "غداً";
  if (delta === -1) return "أمس";
  if (delta > 1 && delta < 7) return `بعد ${delta} أيام`;
  return arabicDate(key, { short: true });
}
function monthLabel(year, month) {
  return `${MONTHS_AR[month]} ${year}`;
}
function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}
function daysBetweenInclusive(startKey, endKey) {
  return diffDays(endKey, startKey) + 1;
}
function timeToMinutes(str) {
  const [h, m] = String(str || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function minutesToTime(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}
function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (days > 0) return { days, text: `${pad2(h)}:${pad2(m)}:${pad2(s)}` };
  return { days: 0, text: `${pad2(h)}:${pad2(m)}:${pad2(s)}` };
}
function formatHours(hours) {
  const v = Math.round((hours || 0) * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
function greetingFor(now, live) {
  const h = now.getHours();
  if (live && live.active) {
    if (live.type === "N") return h < 5 ? "ليلة هادئة عليك" : "مساء المناوبة";
    if (live.type === "E") return "مساء المناوبة";
    if (live.type === "D") return h < 12 ? "صباح المناوبة" : "طاب يومك";
  }
  if (live && live.upcoming && !live.active) {
    const hours = (live.start - now) / 3600000;
    if (hours <= 3) return "استعد لشفتك";
  }
  if (h < 5) return "ليلة هادئة عليك";
  if (h < 12) return "صباح الخير";
  if (h < 17) return "طاب يومك";
  return "مساء الخير";
}
function initials(name) {
  const parts = String(name || "").replace(/^د\.?\s*/, "").trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]).join("");
}
function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 233280;
  return h;
}
function seeded(key, salt = 0) {
  return (hashString(key) * 9301 + 49297 + salt * 101) % 233280 / 233280;
}
function normalizeArabic(str) {
  return String(str || "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------------- State & seed ---------------- */
function rotationTimes(times) {
  return {
    D: { ...DEFAULT_TIMES.D, ...(times && times.D ? times.D : {}) },
    E: { ...DEFAULT_TIMES.E, ...(times && times.E ? times.E : {}) },
    N: { ...DEFAULT_TIMES.N, ...(times && times.N ? times.N : {}) }
  };
}

function buildRotations(yearStart) {
  const start = parseKey(yearStart);
  const y = start.getFullYear();
  const ny = y + 1;
  const ranges = [
    [new Date(y, 9, 1),  new Date(y, 9, 31)],
    [new Date(y, 10, 1), new Date(y, 10, 28)],
    [new Date(y, 10, 29),new Date(y, 11, 26)],
    [new Date(y, 11, 27),new Date(ny, 0, 23)],
    [new Date(ny, 0, 24),new Date(ny, 1, 20)],
    [new Date(ny, 1, 21),new Date(ny, 2, 20)],
    [new Date(ny, 2, 21),new Date(ny, 3, 17)],
    [new Date(ny, 3, 18),new Date(ny, 4, 15)],
    [new Date(ny, 4, 16),new Date(ny, 5, 12)],
    [new Date(ny, 5, 13),new Date(ny, 6, 10)],
    [new Date(ny, 6, 11),new Date(ny, 7, 7)],
    [new Date(ny, 7, 8), new Date(ny, 8, 4)],
    [new Date(ny, 8, 5), new Date(ny, 8, 30)]
  ];
  return ROTATION_TEMPLATES.map((t, i) => {
    const rStart = ranges[i][0];
    const rEnd = ranges[i][1];
    return {
      id: `rot_${i + 1}`,
      index: i + 1,
      name: t.name,
      hospital: t.hospital,
      dept: t.dept,
      color: t.color,
      start: keyOf(rStart),
      end: keyOf(rEnd),
      days: daysBetweenInclusive(keyOf(rStart), keyOf(rEnd)),
      times: clone(DEFAULT_TIMES)
    };
  });
}

function createInitialState(now = new Date()) {
  const yearStart = defaultAcademicStart(now);
  const rotations = buildRotations(yearStart);
  const todayKey = keyOf(now);
  // نبدأ بجدول فارغ تمامًا: لا نولّد أي ورديات وهمية.
  const shifts = {};
  const dayStats = {};

  return {
    version: APP_VERSION,
    doctor: {
      name: "د. أحمد السالم",
      specialty: "طبيب مقيم — الطب الباطني",
      hospital: "مستشفى النور التخصصي"
    },
    yearStart,
    rotations,
    shifts,
    dayStats,
    beds: [
      { id: 1, occupied: true, code: "حالة A1", note: "متابعة ضغط الدم والسوائل", since: new Date(now.getTime() - 2.4 * 3600000).toISOString() },
      { id: 2, occupied: true, code: "حالة A2", note: "انتظار نتيجة التحاليل", since: new Date(now.getTime() - 1.3 * 3600000).toISOString() },
      { id: 3, occupied: true, code: "حالة A3", note: "ألم صدري — تحت الملاحظة", since: new Date(now.getTime() - 3.1 * 3600000).toISOString() },
      { id: 4, occupied: false, code: null, note: "", since: null },
      { id: 5, occupied: false, code: null, note: "", since: null },
      { id: 6, occupied: true, code: "حالة A4", note: "متابعة سكر الدم كل ٤ ساعات", since: new Date(now.getTime() - 0.7 * 3600000).toISOString() },
      { id: 7, occupied: false, code: null, note: "", since: null },
      { id: 8, occupied: false, code: null, note: "", since: null },
      { id: 9, occupied: false, code: null, note: "", since: null },
      { id: 10, occupied: false, code: null, note: "", since: null }
    ],
    privacyBlur: false,
    wellness: {
      [todayKey]: { water: 4, caffeine: 2, caffeineAt: new Date(now.getTime() - 6 * 3600000).toISOString() }
    },
    family: [
      { id: uid("fam"), title: "فطور عائلي مع الوالدة", date: addDaysKey(todayKey, 1), time: "09:30", done: false, icon: "Heart" },
      { id: uid("fam"), title: "مراجعة دروس يوسف", date: addDaysKey(todayKey, 1), time: "17:30", done: false, icon: "BookOpen" },
      { id: uid("fam"), title: "عشاء مع سارة", date: addDaysKey(todayKey, 3), time: "20:30", done: false, icon: "UtensilsCrossed" }
    ],
    settings: {
      theme: "auto",
      targetWater: 8,
      caffeineLimit: 3,
      autoDischarge: true,
      privacyDefault: false,
      weekendDays: [5, 6],
      remindersEnabled: true,
      reminderLeadMinutes: 60
    },
    meta: {
      importedAt: null,
      importSource: null,
      autoCleared: [],
      handoverSeen: [],
      createdAt: now.toISOString()
    }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.version || !parsed.rotations || !parsed.shifts) return createInitialState();
    // احتفظ فقط بالورديات الواقعة داخل تواريخ الروتيشنات (احذف أي يوم خارجها).
    const ranges = (parsed.rotations || []).filter((r) => r && r.start && r.end);
    const shifts = {};
    Object.keys(parsed.shifts || {}).forEach((k) => {
      if (ranges.some((r) => k >= r.start && k <= r.end)) shifts[k] = parsed.shifts[k];
    });
    // Fill any newly added settings/meta keys from the defaults so older saved
    // states (and cloud copies) keep working without a manual reset.
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      doctor: { ...base.doctor, ...(parsed.doctor || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      meta: { ...base.meta, ...(parsed.meta || {}) },
      beds: Array.isArray(parsed.beds) ? parsed.beds : base.beds,
      family: Array.isArray(parsed.family) ? parsed.family : base.family,
      wellness: parsed.wellness && typeof parsed.wellness === "object" ? parsed.wellness : base.wellness,
      shifts
    };
  } catch (e) {
    console.warn("Unable to load local state", e);
    return createInitialState();
  }
}

/* ---------------- Selectors ---------------- */
function getRotationForDate(state, key) {
  if (!key) return null;
  const direct = state.rotations.find((r) => key >= r.start && key <= r.end);
  if (direct) return direct;
  return state.rotations.reduce((best, r) => {
    const dist = Math.min(Math.abs(diffDays(key, r.start)), Math.abs(diffDays(key, r.end)));
    if (!best || dist < best.dist) return { rot: r, dist };
    return best;
  }, null)?.rot || null;
}
function getTimes(state, key) {
  const rot = getRotationForDate(state, key);
  return rotationTimes(rot ? rot.times : DEFAULT_TIMES);
}
function getAssignment(state, key) {
  return state.shifts[key] || null;
}
function getType(state, key) {
  const a = state.shifts[key];
  return a ? a.type : null;
}
function shiftWindow(state, key, type) {
  if (!key || !type || type === "OFF") return null;
  const times = getTimes(state, key);
  const t = times[type];
  if (!t) return null;
  const start = parseKey(key);
  const [h, m] = String(t.start || "00:00").split(":").map(Number);
  start.setHours(h || 0, m || 0, 0, 0);
  const end = new Date(start.getTime() + Math.max(0.5, Number(t.hours) || 0) * 3600000);
  return { start, end, hours: Math.max(0.5, Number(t.hours) || 0), times };
}
function activeShiftFor(state, now = new Date()) {
  const today = keyOf(now);
  const candidates = [addDaysKey(today, -1), today];
  const found = [];
  candidates.forEach((key) => {
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") return;
    const win = shiftWindow(state, key, a.type);
    if (win && now >= win.start && now < win.end) found.push({ ...a, dateKey: key, ...win, active: true });
  });
  found.sort((a, b) => b.start - a.start);
  if (found.length) return found[0];
  return nextShiftFor(state, now);
}
function nextShiftFor(state, now = new Date()) {
  const today = keyOf(now);
  for (let i = 0; i < 120; i++) {
    const key = addDaysKey(today, i);
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") continue;
    const win = shiftWindow(state, key, a.type);
    if (win && win.end > now) {
      return { ...a, dateKey: key, ...win, active: false, upcoming: true };
    }
  }
  return null;
}
function upcomingShiftFor(state, now = new Date()) {
  const today = keyOf(now);
  for (let i = 0; i < 120; i++) {
    const key = addDaysKey(today, i);
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") continue;
    const win = shiftWindow(state, key, a.type);
    if (win && win.start > now) {
      return { ...a, dateKey: key, ...win, active: false, upcoming: true };
    }
  }
  return null;
}
function previousShiftEnd(state, beforeKey) {
  for (let i = 1; i <= 60; i++) {
    const key = addDaysKey(beforeKey, -i);
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") continue;
    const win = shiftWindow(state, key, a.type);
    if (win) return win.end;
  }
  return null;
}
function currentRotation(state, now = new Date()) {
  const key = keyOf(now);
  return state.rotations.find((r) => key >= r.start && key <= r.end) || null;
}
function dayPatients(state, key) {
  return state.dayStats[key]?.patients || 0;
}
function dayProcedures(state, key) {
  return state.dayStats[key]?.procedures || {};
}
function procedureTotal(procs) {
  return Object.values(procs || {}).reduce((a, b) => a + (Number(b) || 0), 0);
}
function bedLabel(bed) {
  if (!bed) return "سرير";
  const custom = String(bed.label || "").trim();
  return custom || `سرير ${bed.id}`;
}
function rotationStats(state, rotation, now = new Date()) {
  const todayKey = keyOf(now);
  let shifts = 0, hours = 0, patients = 0, procedures = 0, nights = 0, offDays = 0;
  let workedShifts = 0, workedHours = 0;
  let remainingNights = 0, weekendsRemaining = 0;
  let longestRest = 0, currentStreak = 0, nextRestKey = null, nextRestLength = 0;
  const total = daysBetweenInclusive(rotation.start, rotation.end);
  const times = rotationTimes(rotation.times);

  for (let i = 0; i < total; i++) {
    const key = addDaysKey(rotation.start, i);
    const a = getAssignment(state, key);
    const type = a ? a.type : "OFF";
    const future = key >= todayKey;
    if (type === "OFF") {
      offDays++;
      currentStreak++;
      longestRest = Math.max(longestRest, currentStreak);
      if (future && !nextRestKey) {
        nextRestKey = key;
        // measure the upcoming block
        let len = 0;
        let j = 0;
        while (j < 14 && getType(state, addDaysKey(key, j)) === "OFF") { len++; j++; }
        nextRestLength = len;
      }
      if (future && (parseKey(key).getDay() === 5 || parseKey(key).getDay() === 6)) weekendsRemaining++;
    } else {
      currentStreak = 0;
      shifts++;
      const shiftHours = Number(times[type]?.hours || 0);
      hours += shiftHours;
      if (key <= todayKey) {
        workedShifts++;
        workedHours += shiftHours;
      }
      patients += dayPatients(state, key);
      procedures += procedureTotal(dayProcedures(state, key));
      if (type === "N") {
        nights++;
        if (future) remainingNights++;
      }
    }
  }
  const elapsedDays = clamp(diffDays(todayKey, rotation.start) + 1, 0, total);
  const completed = todayKey > rotation.end ? 100 : todayKey < rotation.start ? 0 : Math.round((elapsedDays / total) * 100);
  return {
    shifts, hours, patients, procedures, nights, offDays, workedShifts, workedHours,
    remainingNights, weekendsRemaining, longestRest, nextRestKey, nextRestLength,
    completed, total,
    pph: workedHours > 0 ? patients / workedHours : 0
  };
}
function annualStats(state, now = new Date()) {
  const totals = {
    shifts: 0, hours: 0, patients: 0, procedures: 0, nights: 0, off: 0,
    completedRotations: 0, workedShifts: 0, workedHours: 0, plannedHours: 0, plannedShifts: 0
  };
  const perRotation = state.rotations.map((r) => {
    const s = rotationStats(state, r, now);
    totals.shifts += s.workedShifts;
    totals.hours += s.workedHours;
    totals.workedShifts += s.workedShifts;
    totals.workedHours += s.workedHours;
    totals.plannedHours += s.hours;
    totals.plannedShifts += s.shifts;
    totals.patients += s.patients;
    totals.procedures += s.procedures;
    totals.nights += s.nights;
    totals.off += s.offDays;
    if (s.completed === 100) totals.completedRotations++;
    return { ...r, stats: s };
  });
  return { ...totals, pph: totals.workedHours ? totals.patients / totals.workedHours : 0, perRotation };
}
function nextNightShift(state, now = new Date()) {
  const todayKey = keyOf(now);
  for (let i = 0; i < 10; i++) {
    const key = addDaysKey(todayKey, i);
    const a = getAssignment(state, key);
    if (a && a.type === "N") {
      const win = shiftWindow(state, key, "N");
      if (win && win.end > now) return { ...win, dateKey: key, ...a };
    }
  }
  return null;
}
function restContext(state, key) {
  let before = 0;
  let after = 0;
  for (let i = 1; i <= 10; i++) {
    if (getType(state, addDaysKey(key, -i)) === "OFF") before++; else break;
  }
  for (let i = 1; i <= 10; i++) {
    if (getType(state, addDaysKey(key, i)) === "OFF") after++; else break;
  }
  let sinceOff = null, untilOff = null;
  for (let i = 0; i <= 14; i++) {
    if (getType(state, addDaysKey(key, -i)) === "OFF") { sinceOff = i; break; }
  }
  for (let i = 1; i <= 21; i++) {
    if (getType(state, addDaysKey(key, i)) === "OFF") { untilOff = i; break; }
  }
  return { before, after, sinceOff, untilOff };
}
function fatigueScore(state, key) {
  const type = getType(state, key);
  if (type === "OFF") {
    const rest = restContext(state, key);
    return clamp(18 + (rest.untilOff === null ? 10 : 0) + (rest.sinceOff !== null && rest.sinceOff > 5 ? 10 : 0), 8, 45);
  }
  let score = 18;
  let consecutive = 0;
  for (let i = 0; i < 6; i++) {
    if (getType(state, addDaysKey(key, -i)) && getType(state, addDaysKey(key, -i)) !== "OFF") consecutive++; else break;
  }
  score += consecutive * 8;
  for (let i = -2; i <= 2; i++) {
    if (getType(state, addDaysKey(key, i)) === "N") score += i === 0 ? 15 : 6;
  }
  const times = getTimes(state, key);
  const hours = type && type !== "OFF" ? Number(times[type]?.hours || 0) : 0;
  score += Math.max(0, hours - 8) * 4;
  const rest = restContext(state, key);
  if (rest.sinceOff === null) score += 10;
  else if (rest.sinceOff > 5) score += 8;
  if (rest.untilOff === null) score += 8;
  if (type === "N") score += 8;
  return clamp(Math.round(score), 8, 100);
}
function rotationProgressLabel(rotation, now = new Date()) {
  const key = keyOf(now);
  if (key < rotation.start) return "لم تبدأ";
  if (key > rotation.end) return "مكتمل";
  return `اليوم ${diffDays(key, rotation.start) + 1} من ${rotation.days}`;
}

/* ---------------- Interaction helpers ---------------- */
function downloadBlob(filename, content, type = "application/json;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }
}
function shareText(title, text) {
  if (navigator.share) {
    return navigator.share({ title, text }).then(() => true).catch(() => copyText(text));
  }
  return copyText(text);
}
function makeWhatsAppUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}


/* ===== 10-ui.jsx ===== */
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


/* ===== 20-dashboard.jsx ===== */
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


/* ===== 30-calendar.jsx ===== */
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


/* ===== 40-import-engine.jsx ===== */
/* ============================================================
   Smart schedule import engine
   Google Sheets · Excel/CSV · pasted table
   ============================================================ */
const EN_MONTHS = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
  may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7,
  september: 8, sep: 8, sept: 8, october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11
};
const AR_MONTHS = {
  "يناير": 0, "جانفي": 0, "فبراير": 1, "فيفري": 1, "مارس": 2, "ابريل": 3, "ابريل": 3,
  "مايو": 4, "ماي": 4, "يونيو": 5, "جوان": 5, "يوليو": 6, "جويليه": 6, "اغسطس": 7,
  "اوت": 7, "سبتمبر": 8, "اكتوبر": 9, "نوفمبر": 10, "ديسمبر": 11
};
// أسماء شهور مستخدمة في المشرق/العراق (بعد تطبيع الهمزات والتاء المربوطة).
const MONTH_ALIASES = [
  ["تشرين الاول", 9], ["تشرين الثاني", 10], ["كانون الاول", 11], ["كانون الثاني", 0],
  ["شباط", 1], ["اذار", 2], ["نيسان", 3], ["ايار", 4], ["حزيران", 5],
  ["تموز", 6], ["اب", 7], ["ايلول", 8]
];
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

// بعض جداول المستشفيات تكتب الأرقام عربية/فارسية أو تصدّرها Excel مع
// علامات اتجاه مخفية، فيفشل التعرف على الأيام وتُرتّب الورديات بالتسلسل.
function normalizeDigits(value) {
  return String(value == null ? "" : value).replace(/[٠-٩۰-۹]/g, (ch) => {
    const i = AR_DIGITS.indexOf(ch);
    if (i >= 0) return String(i);
    const j = FA_DIGITS.indexOf(ch);
    return j >= 0 ? String(j) : ch;
  });
}

function cleanDateText(value) {
  return normalizeDigits(value)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\u00a0/g, " ")
    .trim();
}

function monthFromText(text) {
  const lower = normalizeArabic(text).toLowerCase();
  if (!lower) return null;
  for (const [name, idx] of Object.entries(AR_MONTHS)) {
    if (lower.includes(name)) return idx;
  }
  for (const [name, idx] of MONTH_ALIASES) {
    try {
      if (new RegExp(`(^|[^\\u0621-\\u064a])${name}([^\\u0621-\\u064a]|$)`, "u").test(lower)) return idx;
    } catch (e) { /* ignore malformed alias */ }
  }
  for (const [name, idx] of Object.entries(EN_MONTHS)) {
    if (new RegExp(`(^|[^a-z])${name}([^a-z]|$)`, "i").test(lower)) return idx;
  }
  return null;
}

function cleanRows(rows) {
  if (!Array.isArray(rows)) return [];
  const out = rows.map((r) => (Array.isArray(r) ? r.map((c) => c == null ? "" : String(c).trim()) : []));
  while (out.length && out[out.length - 1].every((c) => !c)) out.pop();
  while (out.length && out[0].every((c) => !c)) out.shift();
  return out;
}

function parseDelimitedText(text) {
  const raw = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!raw) return [];
  const firstLine = raw.split("\n").find((l) => l.trim()) || "";
  let delimiter = "\t";
  const tabs = (firstLine.match(/\t/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  if (tabs === 0 && commas === 0 && semis === 0) {
    if (/\s{2,}/.test(firstLine)) {
      return raw.split("\n").map((line) => line.trim().split(/\s{2,}/).map((c) => c.trim()));
    }
    delimiter = ",";
  } else if (commas >= tabs && commas >= semis) delimiter = ",";
  else if (semis > commas && semis > tabs) delimiter = ";";

  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quoted) {
      if (ch === '"' && raw[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else {
      if (ch === '"') quoted = true;
      else if (ch === delimiter) { row.push(field.trim()); field = ""; }
      else if (ch === "\n") { row.push(field.trim()); rows.push(row); row = []; field = ""; }
      else field += ch;
    }
  }
  row.push(field.trim());
  rows.push(row);
  return cleanRows(rows);
}

function googleSheetCsvUrl(url) {
  const input = String(url || "").trim();
  if (!input) return "";
  let id = "";
  let gid = "";
  try {
    const u = new URL(input);
    if (u.hostname.includes("docs.google.com")) {
      const m = u.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
      id = m ? m[1] : "";
      gid = u.searchParams.get("gid") || (u.hash.match(/gid=(\d+)/) || [])[1] || "";
    }
  } catch (e) {
    const m = input.match(/\/spreadsheets\/d\/([^/]+)/);
    id = m ? m[1] : "";
    const g = input.match(/[?&#]gid=(\d+)/);
    gid = g ? g[1] : "";
  }
  if (!id) return input;
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? `&gid=${gid}` : ""}`;
}

async function fetchGoogleSheetCsv(url) {
  const csvUrl = googleSheetCsvUrl(url);
  if (!csvUrl) throw new Error("ضع رابط Google Sheets أولاً.");
  const res = await fetch(csvUrl, { method: "GET", mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`تعذّر جلب الملف (رمز ${res.status}). تأكد أن الرابط عام.`);
  const text = await res.text();
  if (/^\s*<!doctype html/i.test(text) || /<html/i.test(text.slice(0, 200))) {
    throw new Error("أعاد Google صفحة ويب بدلاً من CSV. اجعل الملف عاماً أو استخدم «لصق الجدول».");
  }
  return parseDelimitedText(text);
}

function doctorNameTokens(name) {
  const n = normalizeArabic(String(name || "").replace(/^د\.?\s*/i, "").replace(/\bdr\.?\b/gi, "")).trim();
  return n.split(/\s+/).filter((t) => t.length > 1);
}

function cellMatchesDoctor(cell, tokens, fullName) {
  const value = normalizeArabic(cell);
  if (!value) return false;
  if (fullName && value.includes(fullName)) return true;
  if (!tokens.length) return false;
  const hits = tokens.filter((t) => value.includes(t)).length;
  return hits >= Math.min(tokens.length, 2);
}

function parseShiftValue(raw, colorType) {
  if (raw == null) return null;
  const original = String(raw).trim();
  if (!original) return null;
  let s = normalizeArabic(original).toUpperCase();
  if (!s || s.length > 40) return null;

  // Ignore obvious dates/times and header labels.
  if (/^\d{1,4}[\/\-.]\d{1,2}/.test(s) || /^\d{1,2}:\d{2}/.test(s)) return null;
  if (/^(الاسم|اسم|الطبيب|doctor|name|date|التاريخ|اليوم|day|shift|المناوبه|المناوبة)$/.test(s)) return null;

  let code = null;
  if (/\bTL\b/.test(s)) code = "TL";
  else if (/\bC2\b/.test(s)) code = "C2";
  else if (/\bC3\b/.test(s)) code = "C3";
  else if (/(^|[^A-Z0-9])T([^A-Z0-9]|$)/.test(s) && !/^(T)$/.test(s)) code = "T";
  else if (/^(T)$/.test(s)) code = "T";

  let body = s
    .replace(/\bTL\b/g, " ")
    .replace(/\bC[23]\b/g, " ")
    .replace(/(^|[^A-Z0-9])T([^A-Z0-9]|$)/g, " ")
    .replace(/[\/|,،;+·•()\[\]]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = body.split(" ").filter(Boolean);
  const has = (...list) => tokens.some((t) => list.includes(t));
  const compact = body.replace(/\s+/g, "");

  // Numbered variants such as D1, M2, E1, N3.
  const numbered = tokens.find((t) => /^[DMEN]\d{1,2}$/.test(t)) || (/^[DMEN]\d{1,2}$/.test(compact) ? compact : null);
  if (numbered) {
    const letter = numbered[0];
    return { type: letter === "D" || letter === "M" ? "D" : letter === "E" ? "E" : "N", code };
  }

  if (has("OFF", "AL", "A/L", "REST", "VAC", "O", "R", "اجازه", "اجازة", "راحه", "راحة", "عطله", "عطلة", "اوف", "أوف", "غ")) {
    return { type: "OFF", code: null };
  }
  if (has("N", "NIGHT", "NIGHTS", "NOCTURNAL", "ليلي", "ليل", "ليله", "ليلة", "ن") || compact === "NIGHT") {
    return { type: "N", code };
  }
  if (has("E", "EVENING", "EVE", "EVEN", "PM", "مسائي", "مساء", "مساي", "م") || compact === "EVENING") {
    return { type: "E", code };
  }
  if (has("D", "M", "MORNING", "MORN", "AM", "DAY", "DAYSHIFT", "صباحي", "صباح", "صباحا", "ص") || compact === "MORNING") {
    return { type: "D", code };
  }
  if (code) return { type: colorType || "D", code };
  if (colorType) return { type: colorType, code: null };
  return null;
}

function findMonthAnchor(rows, uptoRow, fallback) {
  let result = { ...fallback };
  for (let r = Math.min(uptoRow, rows.length - 1); r >= 0; r--) {
    for (let c = 0; c < rows[r].length; c++) {
      const cell = normalizeArabic(rows[r][c]);
      if (!cell) continue;
      const month = monthFromText(rows[r][c]);
      if (month !== null) {
        const yearMatch = cell.match(/20\d{2}/);
        result = { year: yearMatch ? Number(yearMatch[0]) : fallback.year, month };
        return result;
      }
    }
  }
  return result;
}

function detectDateOrder(cells) {
  let dmy = 0, mdy = 0;
  (cells || []).forEach((cell) => {
    const m = cleanDateText(cell).match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.]\d{2,4})?$/);
    if (!m) return;
    const a = Number(m[1]), b = Number(m[2]);
    if (a > 12 && b <= 12) dmy++;
    else if (b > 12 && a <= 12) mdy++;
  });
  return mdy > dmy ? "mdy" : "dmy";
}

function excelSerialToDate(serial) {
  if (typeof serial !== "number" || !isFinite(serial) || serial < 20000 || serial > 80000) return null;
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400;
  const d = new Date(utcValue * 1000);
  return isNaN(d.getTime()) ? null : new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function parseDateCell(value, anchor, order) {
  if (value == null || value === "") return null;
  if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  if (typeof value === "number") {
    if (Number.isInteger(value) && value >= 1 && value <= 31) {
      return new Date(anchor.year, anchor.month, value);
    }
    return excelSerialToDate(value);
  }

  const cleaned = cleanDateText(value);
  if (!cleaned) return null;
  // أزل الوقت إن وُجد: "29/11/2026 00:00:00" أو "2026-11-29T08:00" أو "8:30 م".
  const raw = cleaned
    .replace(/[Tt]\s*\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/, "")
    .replace(/\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?$/i, "")
    .trim();
  if (!raw || /^\d{1,2}:\d{2}/.test(raw)) return null;

  let m = raw.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  m = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    let first = Number(m[1]);
    let second = Number(m[2]);
    // لو الشهر أكبر من 12 فالملف يبدو بصيغة MM/DD وليس DD/MM.
    if (second > 12 && first <= 12) { const swap = first; first = second; second = swap; }
    else if (first <= 12 && second <= 12 && order === "mdy") { const swap = first; first = second; second = swap; }
    if (second < 1 || second > 12 || first < 1 || first > 31) return null;
    return new Date(year, second - 1, first);
  }

  m = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > 12 && b >= 1 && b <= 12) return new Date(anchor.year, b - 1, a);
    if (b > 12 && a >= 1 && a <= 12) return new Date(anchor.year, a - 1, b);
    if (order === "mdy" && a >= 1 && a <= 12 && b >= 1 && b <= 31) return new Date(anchor.year, a - 1, b);
    if (a >= 1 && a <= 31 && b >= 1 && b <= 12) return new Date(anchor.year, b - 1, a);
    return null;
  }

  if (/^\d{1,2}$/.test(raw)) {
    const day = Number(raw);
    if (day >= 1 && day <= 31) return new Date(anchor.year, anchor.month, day);
  }

  const lower = normalizeArabic(raw).toLowerCase();
  const month = monthFromText(raw);
  const withoutYear = lower.replace(/20\d{2}/g, " ");
  let day = null;
  const dayMatch = withoutYear.match(/(?:^|\s)(\d{1,2})(?:\s|$|,|،)/) || withoutYear.match(/(\d{1,2})/);
  if (dayMatch) day = Number(dayMatch[1]);
  const yearMatch = lower.match(/20\d{2}/);
  if (month !== null && day && day <= 31) {
    return new Date(yearMatch ? Number(yearMatch[0]) : anchor.year, month, day);
  }

  // "Mon 7" أو "7 Sat" أو "الأحد ٧" بدون اسم شهر.
  const weekdayEn = /(^|[^a-z])(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)([^a-z]|$)/i.test(lower);
  const weekdayAr = WEEKDAYS_AR.some((w) => lower.includes(normalizeArabic(w)));
  if (weekdayEn || weekdayAr) {
    const n = withoutYear.match(/(?:^|\s)(\d{1,2})(?:\s|$)/) || withoutYear.match(/(\d{1,2})/);
    if (n && Number(n[1]) >= 1 && Number(n[1]) <= 31) return new Date(anchor.year, anchor.month, Number(n[1]));
  }
  return null;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s, l };
}

function colorTypeFromStyle(cell) {
  if (!cell || !cell.s) return null;
  const s = cell.s;
  const candidates = [
    s.fgColor, s.bgColor,
    s.fill && s.fill.fgColor, s.fill && s.fill.bgColor,
    s.font && s.font.color
  ].filter(Boolean);
  for (const c of candidates) {
    let rgb = c.rgb || c.argb;
    if (!rgb) continue;
    rgb = String(rgb).replace(/^#/, "");
    if (rgb.length === 8) rgb = rgb.slice(2);
    if (!/^[0-9a-f]{6}$/i.test(rgb)) continue;
    const r = parseInt(rgb.slice(0, 2), 16);
    const g = parseInt(rgb.slice(2, 4), 16);
    const b = parseInt(rgb.slice(4, 6), 16);
    const { h, s: sat, l } = rgbToHsl(r, g, b);
    if (l > 0.985 || l < 0.18 || sat < 0.12) continue;
    if (h >= 65 && h <= 175) return "D";
    if (h >= 18 && h < 65) return "E";
    if (h >= 175 && h <= 275) return "N";
    if (h > 330 || h < 18) return "E";
    if (sat < 0.18) return "OFF";
  }
  return null;
}

function findDoctorCell(rows, doctorName) {
  const tokens = doctorNameTokens(doctorName);
  const fullName = normalizeArabic(String(doctorName || "").replace(/^د\.?\s*/i, "").trim());
  if (!tokens.length) return null;
  const matches = [];
  rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (!cellMatchesDoctor(cell, tokens, fullName)) return;
      const rowShiftCount = row.slice(c + 1).filter((x) => parseShiftValue(x)).length;
      let colShiftCount = 0;
      for (let rr = r + 1; rr < Math.min(rows.length, r + 80); rr++) {
        if (rows[rr][c] && parseShiftValue(rows[rr][c])) colShiftCount++;
      }
      matches.push({ r, c, value: cell, rowShiftCount, colShiftCount });
    });
  });
  if (!matches.length) return null;
  matches.sort((a, b) => Math.max(b.rowShiftCount, b.colShiftCount) - Math.max(a.rowShiftCount, a.colShiftCount));
  const best = matches[0];
  const orientation = best.colShiftCount > best.rowShiftCount ? "column" : "row";
  return { ...best, orientation };
}

function inferHeaderRow(rows, doctorRow, doctorCol, anchor) {
  let best = null;
  // ابحث في كل الصفوف فوق الطبيب (وليس ٥ صفوف فقط)، لأن جداول Excel/Sheets
  // قد تحتوي عنوان الرسالة وصفوف أسماء/أرقام هواتف بين صف التواريخ وصف الطبيب.
  for (let r = 0; r < doctorRow; r++) {
    const row = rows[r] || [];
    let count = 0;
    for (let c = doctorCol + 1; c < row.length; c++) {
      if (parseDateCell(row[c], anchor)) count++;
    }
    if (
      !best ||
      count > best.count ||
      (count === best.count && r > best.r) // عند التعادل: الأقرب لصف الطبيب
    ) best = { r, count };
  }
  return best && best.count >= 2 ? best.r : -1;
}

function parseDateCellWithRollover(value, anchor, prevDate, order) {
  let date = parseDateCell(value, anchor, order);
  if (!date) return null;
  // If source gave only a day number (or day+weekday) we anchored to anchor.month.
  // Detect month rollover: 29,30,31,1,2 => month+1.
  const raw = cleanDateText(value);
  const isDayOnly = /^\d{1,2}$/.test(raw) || /^(?:sun|mon|tue|wed|thu|fri|sat|sunday|monday|tuesday|wednesday|thursday|friday|saturday|أحد|احد|اثنين|إثنين|ثلاثاء|اربعاء|أربعاء|خميس|جمعة|سبت)?\s*\d{1,2}\s*(?:sun|mon|tue|wed|thu|fri|sat|sunday|monday|tuesday|wednesday|thursday|friday|saturday|أحد|احد|اثنين|إثنين|ثلاثاء|اربعاء|أربعاء|خميس|جمعة|سبت)?$/i.test(normalizeArabic(raw).toLowerCase());
  const isDayMonthNoYear = /^\d{1,2}[\/\-.]\d{1,2}$/.test(raw);
  if (prevDate && (isDayOnly || (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 31))) {
    // keep moving forward across month boundaries
    let candidate = new Date(prevDate.getFullYear(), prevDate.getMonth(), date.getDate());
    if (candidate <= prevDate) candidate = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, date.getDate());
    // but if it's wildly far (> 45 days), keep original
    if (diffDays(keyOf(candidate), keyOf(prevDate)) <= 45) return candidate;
  }
  if (prevDate && isDayMonthNoYear) {
    // for dd/mm without year, keep year continuity
    let candidate = new Date(prevDate.getFullYear(), date.getMonth(), date.getDate());
    if (diffDays(keyOf(candidate), keyOf(prevDate)) < -200) candidate = new Date(prevDate.getFullYear()+1, date.getMonth(), date.getDate());
    return candidate;
  }
  return date;
}

function parseRowOrientation(rows, doc, anchor, getStyle, doctorName) {
  const monthAnchor = findMonthAnchor(rows, doc.r, anchor);
  const headerRow = inferHeaderRow(rows, doc.r, doc.c, monthAnchor);
  const header = headerRow >= 0 ? rows[headerRow] : [];
  const dateOrder = detectDateOrder(header);
  const result = [];
  let seq = 0;
  let prevDate = null;
  let fromSourceDates = 0;

  const row = rows[doc.r] || [];
  for (let c = doc.c + 1; c < row.length; c++) {
    let date = (!anchor.ignoreDates && header[c]) ? parseDateCellWithRollover(header[c], monthAnchor, prevDate, dateOrder) : null;
    if (date) { prevDate = date; fromSourceDates++; }
    else if (!anchor.ignoreDates) {
      date = prevDate ? addDays(prevDate, 1) : (anchor.explicitStart ? addDays(anchor.explicitStart, seq) : addDays(new Date(anchor.year, anchor.month, 1), seq));
    }
    const cell = getStyle ? getStyle(doc.r, c) : null;
    const colorType = colorTypeFromStyle(cell);
    const parsed = parseShiftValue(row[c], colorType);
    if (!parsed) { seq++; continue; }
    if (anchor.ignoreDates) {
      date = anchor.explicitStart ? addDays(anchor.explicitStart, result.length) : addDays(new Date(anchor.year, anchor.month, 1), result.length);
    }
    seq++;
    result.push({
      date: keyOf(date), type: parsed.type, code: parsed.code || null,
      raw: String(row[c]), colorType
    });
  }
  return { result, headerRow, monthAnchor, orientation: "row", fromSourceDates };
}

function parseColumnOrientation(rows, doc, anchor, getStyle) {
  let bestDateCol = 0, bestCount = -1;
  for (let c = 0; c < Math.min(6, rows[doc.r]?.length || 0); c++) {
    if (c === doc.c) continue;
    let count = 0;
    for (let r = doc.r + 1; r < rows.length; r++) {
      if (parseDateCell(rows[r]?.[c], anchor)) count++;
    }
    if (count > bestCount) { bestCount = count; bestDateCol = c; }
  }
  const dateOrder = detectDateOrder(rows.slice(doc.r + 1).map((r) => r?.[bestDateCol]));
  const result = [];
  let seq = 0;
  let prevDate = null;
  let fromSourceDates = 0;
  for (let r = doc.r + 1; r < rows.length; r++) {
    const rawDate = rows[r]?.[bestDateCol];
    let date = !anchor.ignoreDates ? parseDateCellWithRollover(rawDate, anchor, prevDate, dateOrder) : null;
    if (date) { prevDate = date; fromSourceDates++; }
    else if (!anchor.ignoreDates) {
      date = prevDate ? addDays(prevDate, 1) : (anchor.explicitStart ? addDays(anchor.explicitStart, seq) : addDays(new Date(anchor.year, anchor.month, 1), seq));
    }
    const cell = getStyle ? getStyle(r, doc.c) : null;
    const colorType = colorTypeFromStyle(cell);
    const parsed = parseShiftValue(rows[r]?.[doc.c], colorType);
    if (!parsed) { seq++; continue; }
    if (anchor.ignoreDates) {
      date = anchor.explicitStart ? addDays(anchor.explicitStart, result.length) : addDays(new Date(anchor.year, anchor.month, 1), result.length);
    }
    seq++;
    result.push({ date: keyOf(date), type: parsed.type, code: parsed.code || null, raw: String(rows[r][doc.c]), colorType });
  }
  return { result, orientation: "column", dateColumn: bestDateCol, fromSourceDates };
}

function parseRepeatedDoctorRows(rows, doctorName, anchor, getStyle) {
  const tokens = doctorNameTokens(doctorName);
  const fullName = normalizeArabic(String(doctorName || "").replace(/^د\.?\s*/i, "").trim());
  const result = [];
  let prevDate = null;
  let fromSourceDates = 0;
  rows.forEach((row, r) => {
    if (!row.some((c) => cellMatchesDoctor(c, tokens, fullName))) return;
    let date = null, dateCol = -1;
    const rowOrder = detectDateOrder(row);
    if (!anchor.ignoreDates) {
      for (let c = 0; c < row.length; c++) {
        date = parseDateCellWithRollover(row[c], anchor, prevDate, rowOrder);
        if (date) { dateCol = c; break; }
      }
    }
    if (!date) {
      // sequence mode / no date found: map in order of appearance
      date = prevDate ? addDays(prevDate, 1) : (anchor.explicitStart ? addDays(anchor.explicitStart, result.length) : null);
      if (!date) return;
    }
    if (dateCol >= 0) fromSourceDates++;
    prevDate = date;
    for (let c = 0; c < row.length; c++) {
      if (c === dateCol) continue;
      if (cellMatchesDoctor(row[c], tokens, fullName)) continue;
      const colorType = colorTypeFromStyle(getStyle ? getStyle(r, c) : null);
      const parsed = parseShiftValue(row[c], colorType);
      if (parsed) {
        result.push({ date: keyOf(date), type: parsed.type, code: parsed.code || null, raw: String(row[c]), colorType });
        break;
      }
    }
  });
  return { result, fromSourceDates };
}

function dedupeShifts(list) {
  const map = new Map();
  list.forEach((s) => {
    if (!s.date) return;
    map.set(s.date, s);
  });
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function parseScheduleRows(inputRows, options = {}) {
  const rows = cleanRows(inputRows);
  const doctorName = options.doctorName || "";
  const anchorKey = options.anchorKey || monthKey(new Date());
  const [yearStr, monthStr] = anchorKey.split("-");
  let anchor = { year: Number(yearStr) || new Date().getFullYear(), month: clamp((Number(monthStr) || 1) - 1, 0, 11) };
  const explicitStart = options.startDate ? parseKey(String(options.startDate)) : null;
  if (explicitStart && !isNaN(explicitStart.getTime())) {
    anchor = { year: explicitStart.getFullYear(), month: explicitStart.getMonth(), explicitStart };
  }
  const ignoreDates = !!options.ignoreDates;
  anchor.ignoreDates = ignoreDates;
  const getStyle = options.getStyle || null;

  if (!rows.length) return { ok: false, error: "الجدول فارغ أو غير مقروء." };
  if (!doctorName.trim()) return { ok: false, error: "اكتب اسم الطبيب للبحث عنه داخل الجدول." };

  const doc = findDoctorCell(rows, doctorName);
  let parsed = { result: [], orientation: "row" };
  let headerRow = -1;
  let monthAnchor = anchor;

  if (doc) {
    if (doc.orientation === "row") {
      parsed = parseRowOrientation(rows, doc, anchor, getStyle, doctorName);
      headerRow = parsed.headerRow;
      monthAnchor = parsed.monthAnchor;
    } else {
      parsed = parseColumnOrientation(rows, doc, anchor, getStyle);
    }
  }

  // Schedules that repeat one row per date (date | doctor | shift) parse better
  // row-by-row than by following a single doctor cell horizontally.
  const repeatedParsed = parseRepeatedDoctorRows(rows, doctorName, anchor, getStyle);
  const repeated = repeatedParsed.result;
  let shifts = parsed.result;
  if (repeated.length >= 2 && repeated.length > shifts.length) {
    shifts = repeated;
    parsed = { ...parsed, orientation: "repeated", result: repeated, fromSourceDates: repeatedParsed.fromSourceDates };
  }
  if (!shifts.length) {
    shifts = repeated;
    if (shifts.length) parsed = { ...parsed, orientation: "repeated", result: repeated, fromSourceDates: repeatedParsed.fromSourceDates };
  }
  shifts = dedupeShifts(shifts);
  if (!shifts.length) {
    const sampleNames = [];
    rows.slice(0, 30).forEach((r) => {
      [0, 1, 2].forEach((c) => {
        const v = String(r[c] || "").trim();
        if (v && v.length > 4 && v.length < 45 && !parseShiftValue(v) && !parseDateCell(v, anchor) && !sampleNames.includes(v)) sampleNames.push(v);
      });
    });
    return {
      ok: false,
      error: "لم نعثر على ورديات مطابقة لاسم الطبيب. تأكد من كتابة الاسم كما يظهر في الجدول، أو جرّب لصق نطاق يحتوي اسمك.",
      sampleNames: sampleNames.slice(0, 8),
      doctorFound: !!doc
    };
  }

  return {
    ok: true,
    doctorFound: true,
    doctorCell: doc?.value || doctorName,
    orientation: parsed.orientation,
    headerRow,
    monthAnchor,
    shifts,
    matchCount: shifts.length,
    usedDates: !ignoreDates && (parsed.fromSourceDates || 0) > 0,
    sourceCount: options.sourceLabel || ""
  };
}

function parseWorkbookBuffer(buffer, options) {
  if (!window.XLSX) throw new Error("مكتبة قراءة Excel غير محمّلة.");
  const wb = XLSX.read(buffer, { type: "array", cellDates: true, cellStyles: true, cellNF: true, cellText: true });
  let best = null;
  const sheetResults = [];
  wb.SheetNames.forEach((sheetName) => {
    const ws = wb.Sheets[sheetName];
    if (!ws || !ws["!ref"]) return;
    let rows = [];
    try {
      rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "", blankrows: true });
    } catch (e) {
      rows = [];
    }
    if (!cleanRows(rows).length) return;
    const getStyle = (r, c) => {
      try {
        const addr = XLSX.utils.encode_cell({ r, c });
        return ws[addr] || null;
      } catch (e) { return null; }
    };
    const res = parseScheduleRows(rows, { ...options, getStyle, sourceLabel: sheetName });
    sheetResults.push({ sheetName, result: res, rows });
    if (res.ok && (!best || res.shifts.length > best.result.shifts.length)) {
      best = { sheetName, result: res, rows };
    }
  });
  if (!best) {
    const failure = sheetResults.find((s) => !s.result.ok)?.result || { error: "لم نجد جدولاً يحتوي ورديات مطابقة." };
    return { ...failure, ok: false, sheets: sheetResults.map((s) => s.sheetName) };
  }
  return { ...best.result, sheetName: best.sheetName, sheets: wb.SheetNames };
}


/* ===== 41-import-page.jsx ===== */
/* ============================================================
   Import page
   ============================================================ */
function sampleScheduleRows(now) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  const header = ["الطبيب", ...Array.from({ length: days }, (_, i) => String(i + 1))];
  const patterns = [
    ["D", "D", "E", "N", "OFF", "OFF", "D"],
    ["E", "N", "OFF", "D", "D", "OFF", "E"]
  ];
  const doctorRow = ["د. أحمد السالم"];
  const colleagueRow = ["د. ليلى الحربي"];
  for (let i = 0; i < days; i++) {
    doctorRow.push(patterns[0][i % 7]);
    colleagueRow.push(patterns[1][i % 7]);
  }
  return [header, doctorRow, colleagueRow];
}

async function loadTesseract() {
  if (window.Tesseract) return window.Tesseract;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error('تعذّر تحميل محرّك OCR. تحتاج اتصال إنترنت لأول مرة.'));
    document.head.appendChild(s);
  });
  return window.Tesseract;
}

function ImportPage({ state, setState, now, showToast, navigate }) {
  const [mode, setMode] = useState("link");
  const [link, setLink] = useState("");
  const [paste, setPaste] = useState("");
  const [file, setFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [ocrText, setOcrText] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [doctorName, setDoctorName] = useState(state.doctor.name);
  const [anchorKey, setAnchorKey] = useState(monthKey(now));
  const [startDate, setStartDate] = useState("");
  const [ignoreDates, setIgnoreDates] = useState(false);
  const [replaceAll, setReplaceAll] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [sourceLabel, setSourceLabel] = useState("");
  const inputRef = useRef(null);

  const sourceTitle = mode === "link" ? "رابط Google Sheets" : mode === "file" ? file?.name || "ملف Excel / CSV" : mode === "image" ? imageFile?.name || "صورة جدول" : "نص الجدول";
  const parsedShifts = result?.shifts || [];
  // انقل فقط الأيام الواقعة داخل تواريخ الروتيشنات الـ13.
  const inRotation = (date) => state.rotations.some((r) => r.start && r.end && date >= r.start && date <= r.end);
  const applyShifts = parsedShifts.filter((s) => inRotation(s.date));
  const outOfRange = parsedShifts.length - applyShifts.length;
  const currentShiftCount = Object.keys(state.shifts || {}).length;

  const setSample = () => {
    const rows = sampleScheduleRows(now);
    setPaste(rows.map((r) => r.join("\t")).join("\n"));
    setMode("paste");
    setResult(null);
    setError("");
  };

  const onFile = (f) => {
    if (!f) return;
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    const isImage = ["png","jpg","jpeg","webp","bmp","gif"].includes(ext) || (f.type||"").startsWith("image/");
    if (isImage) {
      setImageFile(f);
      setMode("image");
      setResult(null);
      setError("");
      setOcrText("");
      return;
    }
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      setError("الملف يجب أن يكون بصيغة XLSX أو XLS أو CSV أو صورة (PNG/JPG).");
      return;
    }
    setFile(f);
    setMode("file");
    setResult(null);
    setError("");
  };

  const analyze = async () => {
    setError("");
    setResult(null);
    setBusy(true);
    try {
      let parsed;
      const baseOptions = { doctorName, anchorKey, startDate: startDate || undefined, ignoreDates };
      if (mode === "link") {
        if (!link.trim()) throw new Error("ضع رابط Google Sheets أولاً.");
        const rows = await fetchGoogleSheetCsv(link);
        parsed = parseScheduleRows(rows, { ...baseOptions, sourceLabel: "Google Sheets" });
        setSourceLabel("Google Sheets");
      } else if (mode === "file") {
        if (!file) throw new Error("اختر ملف Excel أو CSV أولاً.");
        const buffer = await file.arrayBuffer();
        if ((file.name.split(".").pop() || "").toLowerCase() === "csv") {
          const text = new TextDecoder("utf-8").decode(buffer);
          const rows = parseDelimitedText(text);
          parsed = parseScheduleRows(rows, { ...baseOptions, sourceLabel: file.name });
        } else {
          parsed = parseWorkbookBuffer(buffer, baseOptions);
        }
        setSourceLabel(file.name);
      } else if (mode === "image") {
        let text = (ocrText || "").trim();
        if (!text) {
          if (!imageFile) throw new Error("اختر صورة الجدول أولاً.");
          setOcrProgress(1);
          const Tesseract = await loadTesseract();
          const { data } = await Tesseract.recognize(imageFile, "eng+ara", {
            logger: (m) => { if (m && m.status === "recognizing text") setOcrProgress(Math.round((m.progress || 0) * 100)); }
          });
          text = (data && data.text ? data.text : "").trim();
          setOcrText(text);
        }
        if (!text) throw new Error("لم أستطع قراءة نص واضح من الصورة. جرّب صورة أوضح أو قص الجدول فقط.");
        const rows = parseDelimitedText(text);
        parsed = parseScheduleRows(rows, { ...baseOptions, sourceLabel: imageFile?.name || "صورة جدول" });
        setSourceLabel(imageFile?.name || "صورة (OCR)");
      } else {
        if (!paste.trim()) throw new Error("الصق الجدول أولاً أو استخدم النموذج التجريبي.");
        const rows = parseDelimitedText(paste);
        parsed = parseScheduleRows(rows, { ...baseOptions, sourceLabel: "نص ملصق" });
        setSourceLabel("نص ملصق");
      }
      if (!parsed.ok) {
        setError(parsed.error || "تعذّر تحليل الجدول.");
        if (parsed.sampleNames?.length) setResult({ ...parsed, errorShown: true });
        return;
      }
      setResult(parsed);
    } catch (err) {
      let msg = err.message || "حدث خطأ غير متوقع أثناء قراءة الجدول.";
      if (mode === "link" && /fetch|network|Failed|CORS/i.test(msg)) {
        msg = "منع المتصفح الوصول للرابط (CORS). تأكد أن الملف «Anyone with the link» أو انسخ الجدول والصقه في تبويب اللصق.";
      }
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    if (!applyShifts.length) return;
    setState((prev) => {
      const shifts = replaceAll ? {} : { ...prev.shifts };
      applyShifts.forEach((s) => {
        shifts[s.date] = { type: s.type, ...(s.code ? { code: s.code } : {}) };
      });
      return {
        ...prev,
        shifts,
        meta: {
          ...prev.meta,
          importedAt: new Date().toISOString(),
          importSource: sourceLabel || sourceTitle,
          lastImportCount: applyShifts.length
        }
      };
    });
    showToast(replaceAll ? `تم استبدال الجدول واستيراد ${applyShifts.length} وردية فقط.` : `تم استيراد ${applyShifts.length} وردية وتحديث الجدول.`, "FileCheck2");
    setResult(null);
    navigate("calendar");
  };

  const modes = [
    { id: "link", label: "Google Sheets", icon: "Link2", desc: "رابط عام أو CSV" },
    { id: "file", label: "Excel / CSV", icon: "FileSpreadsheet", desc: "قراءة ملف كامل" },
    { id: "image", label: "صورة الجدول", icon: "ScanLine", desc: "OCR ذكي" },
    { id: "paste", label: "لصق الجدول", icon: "ClipboardPaste", desc: "أسرع طريقة" }
  ];

  return (
    <div className="animate-page">
      <section className="pt-6 pb-4">
        <div className="flex flex-wrap items-center gap-2 eyebrow"><Icon name="WandSparkles" size={14} /> محرك الاستيراد الذكي</div>
        <h1 className="display-title text-[25px] sm:text-[30px] leading-tight mt-1.5">استورد جدولك في ثوانٍ</h1>
        <p className="text-[12.5px] muted mt-1.5 max-w-[72ch] leading-relaxed">
          ابحث تلقائياً عن اسمك داخل جدول المناوبات، واستخرج وردياتك مع التعرف على الرموز الطبية والألوان. يدعم Google Sheets، Excel، CSV، صورة/لقطة شاشة (OCR)، أو اللصق المباشر.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="panel panel-pad min-w-0 md:col-span-8">
          <SectionHead icon="FileSpreadsheet" title="مصدر الجدول" subtitle="اختر طريقة الاستيراد المناسبة" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
            {modes.map((m) => (
              <button key={m.id} onClick={() => { setMode(m.id); setError(""); setResult(null); }} className={`import-source ${mode === m.id ? "active" : ""}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className="icon-box icon-box-sm" style={{ background: mode === m.id ? "var(--accent-soft)" : "var(--surface-muted)", color: mode === m.id ? "var(--accent)" : "var(--muted)" }}>
                    <Icon name={m.icon} size={15} />
                  </span>
                  <span className="h-3 w-3 rounded-full border" style={{ borderColor: mode === m.id ? "var(--accent)" : "var(--border-strong)", background: mode === m.id ? "var(--accent)" : "transparent", boxShadow: mode === m.id ? "inset 0 0 0 2px var(--surface-solid)" : "none" }} />
                </div>
                <p className="text-[11.5px] font-semibold mt-2.5">{m.label}</p>
                <p className="text-[9px] muted mt-0.5">{m.desc}</p>
              </button>
            ))}
          </div>

          <div className="mt-4">
            {mode === "link" ? (
              <div>
                <label className="field-label">رابط Google Sheets العام</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 muted"><Icon name="Link2" size={15} /></span>
                    <input className="field !pr-9" dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/..." value={link} onChange={(e) => setLink(e.target.value)} />
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => setLink("")}><Icon name="Eraser" size={13} /> تفريغ</button>
                </div>
                <p className="text-[10px] muted mt-2 leading-relaxed inline-flex items-start gap-1.5">
                  <Icon name="Info" size={11} className="mt-0.5 shrink-0" />
                  يجب أن يكون الملف «Anyone with the link — Viewer». سيُستخدم أول تبويب عام في الملف.
                </p>
              </div>
            ) : mode === "file" ? (
              <div>
                <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                <div
                  className={`drop-zone flex flex-col items-center justify-center text-center px-4 py-8 cursor-pointer ${dragging ? "dragging" : ""}`}
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
                  role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
                >
                  <span className="icon-box icon-box-lg mb-3" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}><Icon name="UploadCloud" size={22} /></span>
                  {file ? (
                    <>
                      <p className="text-[12.5px] font-semibold">{file.name}</p>
                      <p className="text-[10.5px] muted mt-1">{(file.size / 1024).toFixed(0)} كيلوبايت · اضغط للتبديل</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[12.5px] font-semibold">اسحب ملف Excel هنا أو اضغط للاختيار</p>
                      <p className="text-[10.5px] muted mt-1">XLSX · XLS · CSV — حتى ١٠ ميجابايت</p>
                    </>
                  )}
                </div>
              </div>
            ) : mode === "image" ? (
              <div>
                <input ref={inputRef} type="file" accept="image/*,.png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                <div className={`drop-zone flex flex-col items-center justify-center text-center px-4 py-8 cursor-pointer ${dragging ? "dragging" : ""}`}
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
                  role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}>
                  <span className="icon-box icon-box-lg mb-3" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}><Icon name="ScanLine" size={22} /></span>
                  {imageFile ? (
                    <><p className="text-[12.5px] font-semibold">{imageFile.name}</p><p className="text-[10.5px] muted mt-1">{(imageFile.size / 1024).toFixed(0)} كيلوبايت · اضغط للتبديل</p></>
                  ) : (
                    <><p className="text-[12.5px] font-semibold">ارفع لقطة شاشة لجدول الورديات</p><p className="text-[10.5px] muted mt-1">PNG · JPG · سيتم قراءة الجدول وتحويله تلقائيًا (OCR)</p></>
                  )}
                </div>
                {imageFile ? <p className="text-[10px] muted mt-2 inline-flex items-center gap-1.5"><Icon name="Info" size={11} /> أفضل نتيجة: صورة واضحة، قص الجدول فقط، وتأكد أن الأرقام/الرموز ظاهرة.</p> : null}
                {busy && mode === "image" ? <p className="text-[10px] mt-2" style={{ color: "var(--accent)" }}>جارٍ قراءة الصورة… {ocrProgress}%</p> : null}
                {ocrText ? (
                  <div className="mt-3">
                    <label className="field-label">النص المستخرج (يمكنك تصحيحه قبل الاعتماد)</label>
                    <textarea className="field min-h-[110px] font-mono text-[11px]" dir="ltr" value={ocrText} onChange={(e)=>setOcrText(e.target.value)} />
                    <p className="text-[9.5px] muted mt-1">عدّل النص ثم اضغط «تحليل الجدول» ليُعاد تفسيره.</p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="field-label">الصق خلايا الجدول (Tab أو CSV)</label>
                  <button className="text-[10px] inline-flex items-center gap-1" style={{ color: "var(--accent)" }} onClick={setSample}><Icon name="Sparkles" size={11} /> جرّب نموذجاً</button>
                </div>
                <textarea className="field min-h-[132px] font-mono text-[11px]" dir="ltr" placeholder={"الطبيب\t1\t2\t3\t4...\nد. أحمد السالم\tD\tD\tE\tN..."} value={paste} onChange={(e) => setPaste(e.target.value)} />
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            <div>
              <label className="field-label">اسم الطبيب داخل الجدول</label>
              <div className="relative">
                <span className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--accent)" }}><Icon name="Search" size={15} /></span>
                <input className="field !pr-9" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="اكتب الاسم كما يظهر في الجدول" />
              </div>
            </div>
            <div>
              <label className="field-label">تاريخ أول يوم في الجدول (مهم عند غياب التواريخ)</label>
              <input type="date" className="field" value={startDate} onChange={(e) => { setStartDate(e.target.value); if(e.target.value) setAnchorKey(e.target.value.slice(0,7)); }} />
              <label className="flex items-center gap-2 mt-2 text-[10px] muted cursor-pointer">
                <input type="checkbox" checked={ignoreDates} onChange={(e)=>setIgnoreDates(e.target.checked)} />
                تجاهل تواريخ الجدول واستخدم الترتيب بالتسلسل من تاريخ البداية
              </label>
              <p className="text-[9px] muted mt-1">فعّل هذا الخيار إذا الجدول يعطيك تواريخ خاطئة وتريد نقل الشفتات بالترتيب تمامًا.</p>
            </div>
          </div>

          {error ? (
            <div className="mt-4 alert-danger rounded-2xl px-3.5 py-3 text-[11px] leading-relaxed flex items-start gap-2">
              <Icon name="AlertCircle" size={14} className="mt-0.5 shrink-0" />
              <div>
                <p>{error}</p>
                {result?.sampleNames?.length ? (
                  <p className="mt-1.5">أسماء ظهرت في الجدول: <strong>{result.sampleNames.join(" · ")}</strong></p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
            <div className="flex items-center gap-3 text-[10px] muted">
              <span className="inline-flex items-center gap-1"><Icon name="ShieldCheck" size={11} /> يُحفظ محلياً على جهازك</span>
              <span className="hidden sm:inline-flex items-center gap-1"><Icon name="ScanSearch" size={11} /> بحث تلقائي بالاسم</span>
            </div>
            <button className="btn btn-primary btn-lg" onClick={analyze} disabled={busy}>
              {busy ? <Spinner size={16} /> : <Icon name="ScanSearch" size={17} />}
              {busy ? "جارٍ التحليل…" : "قراءة وتحليل الجدول"}
            </button>
          </div>
        </div>

        <div className="min-w-0 md:col-span-4 space-y-4">
          <div className="panel panel-pad">
            <SectionHead icon="ListChecks" title="كيف يعمل؟" subtitle="ثلاث خطوات فقط" />
            <div className="mt-4 space-y-3">
              {[
                { n: "1", t: "اختر المصدر", d: "رابط عام، ملف، أو لصق مباشر" },
                { n: "2", t: "ابحث باسمك", d: "الخوارزمية تجد صفك أو عمودك تلقائياً" },
                { n: "3", t: "راجع ثم طبّق", d: "معاينة كاملة قبل أي تغيير" }
              ].map((s) => (
                <div key={s.n} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg num text-[10px] font-semibold" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>{s.n}</span>
                  <div>
                    <p className="text-[11.5px] font-medium">{s.t}</p>
                    <p className="text-[10px] muted mt-0.5">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="panel panel-pad">
            <SectionHead icon="Palette" title="الرموز والألوان المدعومة" subtitle="يتعرّف على الرمز أو لون الخلية" />
            <div className="grid grid-cols-2 gap-2 mt-4">
              {["D", "E", "N", "OFF"].map((t) => (
                <div key={t} className="flex items-center gap-2 rounded-xl px-2.5 py-2" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
                  <span className={`h-2.5 w-2.5 rounded-full dot-${t}`} />
                  <span className="text-[10.5px] font-medium">{SHIFT_TYPES[t].label}</span>
                  <span className="num text-[9.5px] faint mr-auto">{t}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {Object.entries(ZONE_CODES).map(([c, info]) => (
                <span key={c} className="shift-chip" style={{ background: "var(--surface-muted)", color: "var(--muted)" }}>{c} · {info.label}</span>
              ))}
            </div>
            <p className="text-[9.5px] muted mt-3 leading-relaxed">رموز مثل D/M، E، N، OFF/AL، TL، C2، C3، T — تتعرّف أيضاً على التلوين الأخضر والبرتقالي والأزرق.</p>
          </div>
        </div>
      </div>

          {result?.ok ? (
        <div className="panel panel-pad mt-4 animate-page">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="icon-box icon-box-lg" style={{ background: "var(--d-soft)", color: "var(--d-text)" }}><Icon name="FileCheck2" size={21} /></span>
              <div>
                <h2 className="font-display text-[16px] font-semibold">تم العثور على {result.shifts.length} وردية</h2>
                <p className="text-[10.5px] muted mt-0.5">الطبيب: {result.doctorCell} · المصدر: {result.sheetName || sourceLabel || sourceTitle} · {applyShifts.length} وردية داخل الروتيشنات</p>
                <p className="text-[10.5px] mt-1" style={{ color: result.usedDates ? "var(--accent)" : "#b45309" }}>
                  {result.usedDates
                    ? `تواريخ مقروءة من الجدول: من ${result.shifts[0]?.date} إلى ${result.shifts[result.shifts.length - 1]?.date}`
                    : "لم تُقرأ تواريخ من الجدول — الورديات مرتبة بالتسلسل من أول الشهر."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-secondary" onClick={() => setResult(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={apply} disabled={!applyShifts.length}><Icon name="CheckCheck" size={15} /> تطبيق {applyShifts.length} وردية</button>
            </div>
          </div>
          {result.usedDates === false && !ignoreDates ? (
            <div className="mt-3 rounded-xl px-3 py-2 text-[10.5px] flex items-start gap-1.5" style={{ background: "rgba(245,158,11,.12)", border: "1px solid rgba(245,158,11,.35)", color: "#b45309" }}>
              <Icon name="AlertTriangle" size={13} /> لم يتعرّف المحرك على صف التواريخ، فرتّب الورديات وراء بعضها بالتسلسل. أدخل «تاريخ أول يوم في الجدول» ثم أعد التحليل، أو أرسل الملف لفحص صيغة التاريخ.
            </div>
          ) : null}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setReplaceAll(true)}
              className="rounded-xl px-3 py-2.5 text-right transition"
              style={{
                background: replaceAll ? "var(--accent-soft)" : "var(--surface-muted)",
                border: `1px solid ${replaceAll ? "var(--accent)" : "var(--border)"}`,
                color: replaceAll ? "var(--accent)" : "var(--text-soft)"
              }}
            >
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                <Icon name={replaceAll ? "CheckCircle2" : "Circle"} size={14} /> استبدال كامل
              </span>
              <span className="block text-[9.5px] mt-0.5 leading-relaxed" style={{ color: "var(--muted)" }}>
                حذف {currentShiftCount} وردية حالية والاعتماد على الملف فقط
              </span>
            </button>
            <button
              type="button"
              onClick={() => setReplaceAll(false)}
              className="rounded-xl px-3 py-2.5 text-right transition"
              style={{
                background: !replaceAll ? "var(--accent-soft)" : "var(--surface-muted)",
                border: `1px solid ${!replaceAll ? "var(--accent)" : "var(--border)"}`,
                color: !replaceAll ? "var(--accent)" : "var(--text-soft)"
              }}
            >
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                <Icon name={!replaceAll ? "CheckCircle2" : "Circle"} size={14} /> دمج مع الحالي
              </span>
              <span className="block text-[9.5px] mt-0.5 leading-relaxed" style={{ color: "var(--muted)" }}>
                تحديث المتشابه وإبقاء بقية وردياتك
              </span>
            </button>
          </div>
          {outOfRange > 0 ? <div className="mt-3 alert-soft rounded-xl px-3 py-2 text-[10px] flex items-center gap-1.5"><Icon name="Info" size={12} /> {outOfRange} وردية خارج تواريخ الروتيشنات الـ13 — لن تُستورد (عدّل تواريخ الروتيشنات من الجدول إذا لزم).</div> : null}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 mt-4 max-h-[260px] overflow-auto scrollbar-thin pl-1">
            {result.shifts.slice(0, 120).map((s) => {
              const valid = inRotation(s.date);
              return (
                <div key={s.date} className={`rounded-xl px-2 py-2 ${valid ? "" : "opacity-40"}`} title={valid ? "" : "خارج تواريخ الروتيشنات — لن تُستورد"} style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="num text-[9.5px] font-medium">{arabicDate(s.date, { short: true })}</span>
                    {s.code ? <span className="cal-code">{s.code}</span> : null}
                  </div>
                  <div className="mt-1"><ShiftBadge type={s.type} size="sm" showCode={false} /></div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[9.5px] muted">
            <span><Icon name="CheckCircle2" size={11} className="inline ml-1" style={{ color: "var(--d-text)" }} /> صف/عمود الطبيب: {result.orientation === "row" ? "صف أفقي" : result.orientation === "column" ? "عمود رأسي" : "سجلات متكررة"}</span>
            <span><Icon name="Palette" size={11} className="inline ml-1" /> تم التعرف على الرموز والألوان حيث توفرت</span>
            <span><Icon name="Clock3" size={11} className="inline ml-1" /> لن تُحذف أي بيانات سريرية موجودة</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}


/* ===== 45-beds.jsx ===== */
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


/* ===== 46-handover.jsx ===== */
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


/* ===== 50-swap.jsx ===== */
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


/* ===== 55-leaves.jsx ===== */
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


/* ===== 60-reports.jsx ===== */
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


/* ===== 70-settings.jsx ===== */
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


/* ===== 75-reminders.jsx ===== */
/* ============================================================
   Next-shift countdown & reminders
   ============================================================ */
const REMINDER_LOG_KEY = "shiftsync-reminder-log-v1";
const END_ALERT_WINDOW_MS = 15 * 60000;
const START_ALERT_WINDOW_MS = 5 * 60000;
const REMINDER_LEADS = [
  { value: 15, label: "15 د" },
  { value: 30, label: "30 د" },
  { value: 60, label: "ساعة" },
  { value: 120, label: "ساعتان" }
];

function reminderSettings(state) {
  const s = (state && state.settings) || {};
  const lead = Number(s.reminderLeadMinutes);
  return {
    enabled: s.remindersEnabled !== false,
    leadMinutes: REMINDER_LEADS.some((l) => l.value === lead) ? lead : 60
  };
}
function reminderLeadLabel(minutes) {
  const m = Number(minutes) || 60;
  if (m === 60) return "ساعة";
  if (m === 120) return "ساعتين";
  return `${m} دقيقة`;
}
function reminderLeftLabel(ms) {
  const d = formatDuration(Math.max(0, ms));
  return d.days > 0 ? `${d.days} يوم ${d.text}` : d.text;
}

/* ---------------- Browser notification helpers ---------------- */
function reminderPermission() {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission || "default";
}
function loadReminderLog() {
  try {
    const raw = localStorage.getItem(REMINDER_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}
function saveReminderLog(log) {
  try {
    const cutoff = Date.now() - 14 * 86400000;
    const pruned = {};
    Object.keys(log).forEach((k) => {
      if (Number(log[k]) > cutoff) pruned[k] = log[k];
    });
    localStorage.setItem(REMINDER_LOG_KEY, JSON.stringify(pruned));
  } catch (e) {}
}
function pushBrowserNotification(title, options = {}) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  try {
    const n = new Notification(title, {
      dir: "rtl",
      lang: "ar",
      tag: options.tag || "shiftsync-reminder",
      body: options.body || ""
    });
    n.onclick = () => {
      try { window.focus(); } catch (e) {}
      n.close();
    };
    return true;
  } catch (e) {
    // Some mobile browsers only allow notifications from a service worker;
    // the in-app toast still fires, so we just skip the system notification.
    return false;
  }
}

/* ---------------- Which reminder is due right now? ---------------- */
function dueShiftReminders(state, now, live) {
  const cfg = reminderSettings(state);
  if (!cfg.enabled) return [];
  const due = [];
  const t = now.getTime();
  const upcoming = upcomingShiftFor(state, now);

  if (upcoming) {
    const label = SHIFT_TYPES[upcoming.type].label;
    const startMs = upcoming.start.getTime();
    const leadMs = cfg.leadMinutes * 60000;
    if (t >= startMs - leadMs && t < startMs) {
      const left = reminderLeftLabel(startMs - t);
      const when = `${relativeDay(upcoming.dateKey, now)} عند ${timeLabel(upcoming.start)}`;
      due.push({
        key: `${upcoming.dateKey}:${upcoming.type}:before`,
        kind: "before",
        icon: "BellRing",
        title: `اقترب موعد شفتك ${label}`,
        body: `يبدأ ${when} · بعد ${left}`,
        message: `اقترب موعد شفتك ${label} — يبدأ ${when} (بعد ${left}).`
      });
    }
  }

  // "حان الموعد" is checked on the day itself: by the time the shift starts it
  // is the active shift, so it is no longer returned by upcomingShiftFor().
  const todayKey = keyOf(now);
  [todayKey, addDaysKey(todayKey, -1)].forEach((key) => {
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") return;
    const win = shiftWindow(state, key, a.type);
    if (!win) return;
    const startMs = win.start.getTime();
    if (t >= startMs && t < startMs + START_ALERT_WINDOW_MS) {
      const label = SHIFT_TYPES[a.type].label;
      const when = `${arabicDate(key, { noYear: true })} · ${timeLabel(win.start)}`;
      due.push({
        key: `${key}:${a.type}:start`,
        kind: "start",
        icon: "AlarmClock",
        title: `حان موعد شفتك ${label}`,
        body: when,
        message: `حان موعد شفتك ${label} — ${when}. يومًا موفقًا!`
      });
    }
  });

  if (live && live.active) {
    const leftMs = live.end.getTime() - t;
    if (leftMs > 0 && leftMs <= END_ALERT_WINDOW_MS) {
      const left = formatDuration(leftMs).text;
      const label = SHIFT_TYPES[live.type].label;
      due.push({
        key: `${live.dateKey}:${live.type}:end`,
        kind: "end",
        icon: "Clock3",
        title: `شارف شفتك ${label} على الانتهاء`,
        body: `بقي ${left} على نهاية الشفت · جهّز ملاحظات التسليم.`,
        message: `بقي ${left} على نهاية شفتك ${label}. جهّز ملاحظات التسليم.`
      });
    }
  }

  return due;
}

/* ---------------- Hook: fires reminders once each ---------------- */
function useShiftReminders({ state, live, now, showToast }) {
  const [permission, setPermission] = useState(reminderPermission);
  const logRef = useRef(null);
  if (logRef.current === null) logRef.current = loadReminderLog();

  useEffect(() => {
    const sync = () => setPermission(reminderPermission());
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    const due = dueShiftReminders(state, now, live);
    if (!due.length) return;
    const log = logRef.current;
    let changed = false;
    due.forEach((item) => {
      if (log[item.key]) return;
      log[item.key] = Date.now();
      changed = true;
      showToast(item.message, item.icon || "BellRing");
      pushBrowserNotification(item.title, { body: item.body, tag: item.key });
    });
    if (changed) saveReminderLog(log);
  }, [state, now, live, showToast]);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") {
      setPermission("unsupported");
      showToast("هذا المتصفح لا يدعم إشعارات النظام — ستصلك التنبيهات داخل التطبيق.", "BellOff");
      return "unsupported";
    }
    if (Notification.permission === "granted") {
      setPermission("granted");
      return "granted";
    }
    if (Notification.permission === "denied") {
      setPermission("denied");
      showToast("إشعارات المتصفح محظورة من إعداداته — التنبيهات ستصلك داخل التطبيق. فعّلها من أيقونة القفل بجانب العنوان.", "BellOff");
      return "denied";
    }
    try {
      const result = await new Promise((resolve) => {
        let settled = false;
        const done = (value) => {
          if (!settled) {
            settled = true;
            resolve(value || "default");
          }
        };
        const maybe = Notification.requestPermission(done);
        if (maybe && typeof maybe.then === "function") maybe.then(done).catch(() => done("default"));
      });
      setPermission(result);
      if (result === "granted") showToast("تم تفعيل إشعارات المتصفح — سنذكّرك قبل الشفت القادم.", "BellRing");
      else showToast("لم يُسمح بالإشعارات — ستصلك التنبيهات داخل التطبيق فقط.", "BellOff");
      return result;
    } catch (e) {
      showToast("تعذّر طلب إذن الإشعارات من المتصفح.", "AlertCircle");
      return "default";
    }
  }, [showToast]);

  const sendTest = useCallback(async () => {
    let perm = reminderPermission();
    if (perm === "default") perm = await requestPermission();
    setPermission(perm);
    const freshNow = new Date();
    const up = upcomingShiftFor(state, freshNow);
    const cfg = reminderSettings(state);
    const body = up
      ? `شفتك القادم ${SHIFT_TYPES[up.type].label} · ${relativeDay(up.dateKey, freshNow)} ${timeLabel(up.start)} — سنذكّرك قبل ${reminderLeadLabel(cfg.leadMinutes)}.`
      : "هذه تجربة إشعار من منسّق الورديات الذكي.";
    if (perm === "granted") {
      const sent = pushBrowserNotification("تنبيه تجريبي · منسّق الورديات", { body, tag: "shiftsync-test" });
      if (!sent) showToast("المتصفح لم يُظهر الإشعار هنا — ستصلك التنبيهات داخل التطبيق.", "BellOff");
      else showToast("أرسلنا إشعاراً تجريبياً — تحقق من مركز الإشعارات.", "BellRing");
    } else {
      showToast(body, "BellRing");
    }
  }, [state, requestPermission, showToast]);

  return {
    supported: typeof Notification !== "undefined",
    permission,
    requestPermission,
    sendTest
  };
}

/* ---------------- Today-page countdown strip ---------------- */
function NextShiftCountdown({ state, setState, now, live, reminders, push, showToast }) {
  const cfg = reminderSettings(state);
  const upcoming = upcomingShiftFor(state, now);
  const active = live && live.active ? live : null;
  if (!upcoming && !active) return null;

  const countingToStart = !!upcoming;
  const target = upcoming || active;
  const type = target.type;
  const meta = SHIFT_TYPES[type] || SHIFT_TYPES.OFF;
  const diffMs = countingToStart ? upcoming.start.getTime() - now.getTime() : active.end.getTime() - now.getTime();
  const left = formatDuration(Math.max(0, diffMs));
  const urgent = countingToStart && diffMs <= 60 * 60 * 1000;

  const prevEnd = countingToStart ? previousShiftEnd(state, upcoming.dateKey) : null;
  const span = prevEnd && countingToStart ? upcoming.start.getTime() - prevEnd.getTime() : 0;
  const progress = span > 0 ? clamp(((now.getTime() - prevEnd.getTime()) / span) * 100, 0, 100) : 0;

  const setEnabled = (value) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, remindersEnabled: value } }));
  };
  const toggleReminders = async () => {
    if (cfg.enabled) {
      setEnabled(false);
      showToast("تم إيقاف تنبيهات الشفت القادم.", "BellOff");
      return;
    }
    setEnabled(true);
    if (reminders.permission === "default") {
      reminders.requestPermission();
    } else if (reminders.permission === "unsupported") {
      showToast("تم تفعيل التنبيهات — ستصلك داخل التطبيق لأن المتصفح لا يدعم إشعارات النظام.", "BellRing");
    } else if (reminders.permission === "denied") {
      showToast("تم تفعيل التنبيه داخل التطبيق — إشعارات المتصفح محظورة من إعداداته.", "BellRing");
    } else {
      showToast(`تم تفعيل تنبيهات الشفت القادم — سنذكّرك قبل ${reminderLeadLabel(cfg.leadMinutes)}.`, "BellRing");
    }
  };
  const setLead = (value) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, reminderLeadMinutes: value } }));
    showToast(`سيصلك التذكير قبل ${reminderLeadLabel(value)} من بدء الشفت.`, "BellRing");
  };

  const detail = countingToStart
    ? `${relativeDay(upcoming.dateKey, now)} · ${arabicDate(upcoming.dateKey, { noYear: true })} · ${timeLabel(upcoming.start)} — ${timeLabel(upcoming.end)} (${formatHours(upcoming.hours)} ساعات)`
    : `${arabicDate(active.dateKey, { noYear: true })} · ${timeLabel(active.start)} — ${timeLabel(active.end)}`;

  let pushAction = null;
  if (cfg.enabled) {
    if (push && push.status === "checking") {
      pushAction = null;
    } else if (push && push.status === "active") {
      pushAction = (
        <span className="next-push-badge" title="تصلك التذكيرات من المتصفح حتى لو كان التطبيق مغلقاً">
          <Icon name="CheckCircle2" size={12} /> إشعارات مغلقة التطبيق مفعّلة
        </span>
      );
    } else if (push && push.status === "denied") {
      pushAction = <span className="text-[9.5px] muted">إشعارات المتصفح محظورة — التنبيهات تعمل داخل التطبيق.</span>;
    } else if (push && push.status === "ios-install") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={push.enable}>
          <Icon name="Bell" size={12} /> إشعارات مغلقة التطبيق (أضف للشاشة الرئيسية)
        </button>
      );
    } else if (push && push.status === "off") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={push.enable} disabled={push.busy}>
          <Icon name={push.busy ? "Loader2" : "Bell"} size={12} className={push.busy ? "animate-spin" : ""} /> تفعيل الإشعارات والتطبيق مغلق
        </button>
      );
    } else if (reminders.permission === "default") {
      pushAction = (
        <button type="button" className="next-perm-link" onClick={reminders.requestPermission}>
          <Icon name="Bell" size={12} /> تفعيل إشعارات المتصفح أيضاً
        </button>
      );
    } else if (reminders.permission === "denied") {
      pushAction = <span className="text-[9.5px] muted">إشعارات المتصفح محظورة — التنبيهات تعمل داخل التطبيق.</span>;
    }
  }

  return (
    <div className="panel next-strip anim" style={{ "--shift": meta.color }}>
      <div className="next-strip-main">
        <span className="next-strip-icon" style={{ background: meta.soft, color: meta.text }}>
          <TypeIcon type={type} size={19} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">{countingToStart ? "الشفت القادم" : "الشفت الحالي"}</span>
            <ShiftBadge type={type} code={target.code} size="sm" />
            {urgent ? <span className="next-soon"><span className="dot-live" /> قريب</span> : null}
          </div>
          <p className="text-[11.5px] muted mt-1 leading-relaxed">
            {detail}
            {target.code ? ` · ${ZONE_CODES[target.code]?.label || target.code}` : ""}
          </p>
        </div>
      </div>

      <div className="next-strip-count">
        <span className="text-[10px] muted leading-none">{countingToStart ? "يبدأ بعد" : "ينتهي بعد"}</span>
        <span className="countdown display-title next-strip-time">
          {left.days > 0 ? <span className="next-strip-days">{left.days} يوم </span> : null}
          {left.text}
        </span>
      </div>

      <div className="next-strip-remind">
        <button
          type="button"
          className={`btn btn-sm ${cfg.enabled ? "btn-primary" : "btn-secondary"}`}
          onClick={toggleReminders}
          aria-pressed={cfg.enabled}
        >
          <Icon name={cfg.enabled ? "BellRing" : "BellOff"} size={14} />
          {cfg.enabled ? "التنبيهات مفعّلة" : "تفعيل التنبيه"}
        </button>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] muted">ذكّرني قبل</span>
          <Segmented size="sm" value={cfg.leadMinutes} onChange={setLead} options={REMINDER_LEADS} />
        </div>
        {pushAction}
      </div>

      {countingToStart && span > 0 ? (
        <div className="next-strip-track" aria-hidden="true">
          <div className="next-strip-fill" style={{ width: `${progress}%`, background: meta.color }} />
        </div>
      ) : null}
    </div>
  );
}


/* ===== 76-webpush.jsx ===== */
/* ============================================================
   Background Web Push — works even when the app is closed
   ------------------------------------------------------------
   - Registers sw.js (must be served from the app root).
   - Subscribes to PushManager with our VAPID public key.
   - Syncs the upcoming-shifts plan to the Cloudflare Worker,
     which sends reminders on a per-minute cron.
   ============================================================ */
const PUSH_API_BASE = "https://shiftsync-push.rayan-em-board.workers.dev";
const PUSH_VAPID_PUBLIC_KEY = "BBm0urykhxfJZM3T0OzC4f-OiCQpbEP6y_3-yrtQv1BFdwlrlMEOJv2OCbGYcO3j6XynOh_FYXCEQH4z1qqvrHA";
const PUSH_KEY_STORAGE = "shiftsync-push-key-v1";
const PUSH_SCAN_DAYS = 60;

function pushRuntimeSupported() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  if (typeof Notification === "undefined") return false;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  return proto === "https:" || host === "localhost" || host === "127.0.0.1";
}

function isLikelyIOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return /Macintosh/.test(ua) && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1;
}

function isStandalonePWA() {
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
  } catch (e) {}
  return !!(navigator && navigator.standalone === true);
}

function urlBase64ToUint8Array(value) {
  const s = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pushBytesToBase64Url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function getPushKey() {
  try {
    const key = localStorage.getItem(PUSH_KEY_STORAGE);
    return key && /^[A-Za-z0-9_-]{24,96}$/.test(key) ? key : null;
  } catch (e) {
    return null;
  }
}

function getOrCreatePushKey() {
  const existing = getPushKey();
  if (existing) return existing;
  try {
    const key = pushBytesToBase64Url(crypto.getRandomValues(new Uint8Array(24)));
    localStorage.setItem(PUSH_KEY_STORAGE, key);
    return key;
  } catch (e) {
    return null;
  }
}

function clearPushKey() {
  try { localStorage.removeItem(PUSH_KEY_STORAGE); } catch (e) {}
}

function pushUnsupportedMessage() {
  if (typeof window !== "undefined") {
    if (window.location.protocol === "file:") {
      return "إشعارات التطبيق المغلق تحتاج فتح التطبيق من رابط https (مثل نسخة GitHub Pages) وليس من ملف محلي.";
    }
    const host = window.location.hostname;
    if (window.location.protocol === "http:" && host !== "localhost" && host !== "127.0.0.1") {
      return "إشعارات التطبيق المغلق تحتاج رابطاً آمناً https.";
    }
  }
  return "هذا المتصفح لا يدعم إشعارات التطبيق المغلق — التنبيهات داخل التطبيق تعمل.";
}

function pushUnsupportedHint() {
  return `${pushUnsupportedMessage()} يمكنك استخدام إشعارات المتصفح أثناء فتح التطبيق من الأسفل.`;
}

function pushErrorText(error) {
  const msg = String((error && error.message) || error || "");
  if (/no_local_storage/.test(msg)) return "تعذّر حفظ مفتاح الإشعارات في المتصفح (المساحة المحلية معطّلة؟).";
  if (/denied|NotAllowed|permission/i.test(msg)) return "المتصفح رفض الإذن بالإشعارات. فعّلها من إعدادات الموقع ثم أعد المحاولة.";
  if (/missing_vapid|push service|registration|no-sw|AbortError|not supported/i.test(msg)) {
    return "تعذّر تسجيل خدمة الإشعارات في هذا المتصفح. تأكد من فتح التطبيق عبر https ومن تحديث المتصفح.";
  }
  if (/Failed to fetch|NetworkError|abort|timeout|Load failed/i.test(msg)) return "تعذّر الاتصال بخادم الإشعارات. تحقق من الإنترنت ثم أعد المحاولة.";
  if (/invalid_subscription|invalid_key/.test(msg)) return "رفض الخادم اشتراك الإشعارات. أعد المحاولة أو حدّث التطبيق.";
  return "تعذّر تفعيل إشعارات التطبيق المغلق. حاول مرة أخرى.";
}

function requestPushPermission() {
  if (typeof Notification === "undefined") return Promise.resolve("unsupported");
  if (Notification.permission === "granted") return Promise.resolve("granted");
  if (Notification.permission === "denied") return Promise.resolve("denied");
  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (!settled) {
        settled = true;
        resolve(value || "default");
      }
    };
    try {
      const maybe = Notification.requestPermission(done);
      if (maybe && typeof maybe.then === "function") maybe.then(done).catch(() => done("default"));
    } catch (e) {
      done("default");
    }
  });
}

async function ensurePushRegistration() {
  if (!("serviceWorker" in navigator)) throw new Error("no-sw");
  const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  try {
    await navigator.serviceWorker.ready;
  } catch (e) {}
  return reg;
}

async function pushApiCall(path, payload, timeoutMs = 18000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`${PUSH_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { ok: res.ok, status: res.status, data: data || {} };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function pushSubscribeOnServer(subscription, key, schedule) {
  const res = await pushApiCall("/api/subscribe", {
    key,
    subscription: typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription,
    schedule,
    tz: schedule.tz
  });
  if (!res.ok) throw new Error((res.data && res.data.error) || `http_${res.status}`);
  return res.data || {};
}

function buildPushSchedule(state, now, override = {}) {
  const cfg = reminderSettings(state);
  const todayKey = keyOf(now);
  const nowMs = now.getTime();
  const shifts = [];
  for (let i = -2; i <= PUSH_SCAN_DAYS; i++) {
    const key = addDaysKey(todayKey, i);
    const a = getAssignment(state, key);
    if (!a || a.type === "OFF") continue;
    const win = shiftWindow(state, key, a.type);
    if (!win) continue;
    const start = win.start.getTime();
    const end = win.end.getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    if (end <= nowMs - 6 * 3600000) continue;
    shifts.push({
      id: `${key}:${a.type}`,
      dateKey: key,
      type: a.type,
      label: (SHIFT_TYPES[a.type] && SHIFT_TYPES[a.type].label) || a.type,
      start,
      end,
      startLabel: timeLabel(win.start),
      endLabel: timeLabel(win.end)
    });
  }
  let tz = "UTC";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) {}
  return {
    tz,
    enabled: override.enabled !== undefined ? !!override.enabled : cfg.enabled,
    leadMinutes: override.leadMinutes !== undefined ? override.leadMinutes : cfg.leadMinutes,
    doctorName: (state.doctor && state.doctor.name) || "",
    shifts
  };
}

function initialPushStatus() {
  if (!pushRuntimeSupported()) return "unsupported";
  if (isLikelyIOS() && !isStandalonePWA()) return "ios-install";
  if (typeof Notification !== "undefined" && Notification.permission === "denied") return "denied";
  return "checking";
}

function useBackgroundPush({ state, setState, showToast }) {
  const [status, setStatus] = useState(initialPushStatus);
  const [permission, setPermission] = useState(() => reminderPermission());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [lastTestAt, setLastTestAt] = useState(null);
  const [shiftsScheduled, setShiftsScheduled] = useState(0);
  const [syncNonce, setSyncNonce] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;
  const statusRef = useRef(status);
  statusRef.current = status;
  const busyRef = useRef(false);
  const lastSigRef = useRef("");

  const setStatusSafe = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const refresh = useCallback(async () => {
    const perm = reminderPermission();
    setPermission(perm);
    if (!pushRuntimeSupported()) {
      setStatusSafe("unsupported");
      return;
    }
    if (isLikelyIOS() && !isStandalonePWA()) {
      setStatusSafe("ios-install");
      return;
    }
    if (perm === "denied") {
      setStatusSafe("denied");
      return;
    }
    if (perm !== "granted") {
      setStatusSafe("off");
      return;
    }
    let hasSub = false;
    try {
      const reg = await navigator.serviceWorker.getRegistration("./");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      hasSub = !!sub && !!getPushKey();
    } catch (e) {
      hasSub = false;
    }
    setStatusSafe(hasSub ? "active" : "off");
  }, [setStatusSafe]);

  useEffect(() => {
    refresh();
    const onFocus = () => refresh();
    const onVisibility = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  const enable = useCallback(async () => {
    if (busyRef.current) return false;
    if (!pushRuntimeSupported()) {
      showToast(pushUnsupportedMessage(), "BellOff");
      return false;
    }
    if (isLikelyIOS() && !isStandalonePWA()) {
      setStatusSafe("ios-install");
      showToast("على iPhone: أضف التطبيق إلى الشاشة الرئيسية أولاً (مشاركة ← إضافة إلى الشاشة الرئيسية)، ثم افتحه من الأيقونة وفعّل الإشعارات.", "BellOff");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      let perm = reminderPermission();
      if (perm === "default") perm = await requestPushPermission();
      setPermission(perm);
      if (perm === "denied") {
        setStatusSafe("denied");
        showToast("إشعارات المتصفح محظورة لهذا الموقع. فعّلها من إعدادات الموقع (أيقونة القفل بجانب العنوان) ثم أعد المحاولة.", "BellOff");
        return false;
      }
      if (perm !== "granted") {
        showToast("لم يُسمح بالإشعارات — ستصلك التنبيهات داخل التطبيق فقط.", "BellOff");
        return false;
      }
      const reg = await ensurePushRegistration();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
        });
      }
      const key = getOrCreatePushKey();
      if (!key) throw new Error("no_local_storage");
      const freshState = stateRef.current;
      const schedule = buildPushSchedule(freshState, new Date(), { enabled: true });
      const data = await pushSubscribeOnServer(sub, key, schedule);
      lastSigRef.current = JSON.stringify(schedule);
      setShiftsScheduled(Number(data.shiftsCount) || 0);
      setLastSyncAt(Date.now());
      setSyncError(false);
      setError(null);
      setStatusSafe("active");
      if (freshState.settings && freshState.settings.remindersEnabled === false) {
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, remindersEnabled: true }
        }));
      }
      showToast(
        schedule.shifts.length
          ? "تم تفعيل إشعارات الشفتات — ستصلك من المتصفح حتى لو كان التطبيق مغلقاً."
          : "تم تفعيل إشعارات الشفتات. أضف وردياتك في الجدول لتبدأ التذكيرات.",
        "BellRing"
      );
      return true;
    } catch (e) {
      console.warn("Push enable failed", e);
      const msg = pushErrorText(e);
      setError(msg);
      const permNow = reminderPermission();
      setPermission(permNow);
      if (permNow === "denied") setStatusSafe("denied");
      else if (statusRef.current !== "active") setStatusSafe("off");
      showToast(msg, "AlertTriangle");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setState, setStatusSafe, showToast]);

  const disable = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const key = getPushKey();
      if (key) {
        try { await pushApiCall("/api/unsubscribe", { key }); } catch (e) {}
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration("./");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) await sub.unsubscribe();
      } catch (e) {}
      clearPushKey();
      lastSigRef.current = "";
      setShiftsScheduled(0);
      setLastSyncAt(null);
      setLastTestAt(null);
      setSyncError(false);
      setStatusSafe(reminderPermission() === "denied" ? "denied" : "off");
      showToast("تم إيقاف إشعارات التطبيق المغلق. التنبيهات داخل التطبيق ما زالت تعمل.", "BellOff");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setStatusSafe, showToast]);

  const sendTest = useCallback(async () => {
    if (busyRef.current) return false;
    const key = getPushKey();
    if (!key) {
      showToast("فعّل إشعارات التطبيق المغلق أولاً.", "BellOff");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      let res = await pushApiCall("/api/test", { key });
      if (res.status === 404 || (res.data && res.data.gone)) {
        // Server lost the subscription: re-register and retry once.
        const reg = await ensurePushRegistration();
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
          });
        }
        const schedule = buildPushSchedule(stateRef.current, new Date(), { enabled: true });
        await pushSubscribeOnServer(sub, key, schedule);
        lastSigRef.current = JSON.stringify(schedule);
        res = await pushApiCall("/api/test", { key });
      }
      if (res.ok && res.data && res.data.ok) {
        setLastTestAt(Date.now());
        showToast("أُرسل إشعار تجريبي إلى جهازك — يجب أن يظهر من المتصفح الآن.", "BellRing");
        return true;
      }
      console.warn("Push test failed", res.status, res.data);
      if (res.data && res.data.gone) {
        setStatusSafe("off");
        showToast("انتهت صلاحية اشتراك الإشعارات — أعد تفعيل إشعارات التطبيق المغلق.", "AlertTriangle");
      } else {
        showToast("تعذّر إرسال الإشعار التجريبي من الخادم. حاول مرة أخرى.", "AlertTriangle");
      }
      return false;
    } catch (e) {
      console.warn("Push test error", e);
      showToast(pushErrorText(e), "AlertTriangle");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [setStatusSafe, showToast]);

  const resync = useCallback(() => {
    lastSigRef.current = "";
    setSyncError(false);
    setSyncNonce((n) => n + 1);
  }, []);

  // Keep the worker's copy of the shifts plan up to date whenever the schedule,
  // lead time, or reminder toggle changes while background push is active.
  useEffect(() => {
    if (status !== "active") return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const schedule = buildPushSchedule(stateRef.current, new Date());
        const sig = JSON.stringify(schedule);
        if (sig === lastSigRef.current) return;
        if (statusRef.current !== "active") return;
        const reg = await navigator.serviceWorker.getRegistration("./");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        const key = getPushKey();
        if (!sub || !key) return;
        const data = await pushSubscribeOnServer(sub, key, schedule);
        if (cancelled) return;
        lastSigRef.current = sig;
        setShiftsScheduled(Number(data.shiftsCount) || 0);
        setLastSyncAt(Date.now());
        setSyncError(false);
        setError(null);
      } catch (e) {
        if (!cancelled) {
          console.warn("Push schedule sync failed", e);
          setSyncError(true);
        }
      }
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state, status, syncNonce]);

  // Handle subscription rotation requested by the service worker.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;
    const onMessage = (event) => {
      const data = event.data || {};
      if (data.type !== "shiftsync:resubscribe") return;
      if (reminderPermission() !== "granted") return;
      (async () => {
        try {
          const reg = await ensurePushRegistration();
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY)
            });
          }
          const key = getOrCreatePushKey();
          if (!key) return;
          const schedule = buildPushSchedule(stateRef.current, new Date(), { enabled: true });
          await pushSubscribeOnServer(sub, key, schedule);
          lastSigRef.current = JSON.stringify(schedule);
          setStatusSafe("active");
          setLastSyncAt(Date.now());
        } catch (e) {
          console.warn("Push resubscribe failed", e);
        }
      })();
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [setStatusSafe]);

  return {
    status,
    permission,
    busy,
    error,
    syncError,
    lastSyncAt,
    lastTestAt,
    shiftsScheduled,
    active: status === "active",
    supported: pushRuntimeSupported(),
    canEnable: pushRuntimeSupported() && !(isLikelyIOS() && !isStandalonePWA()),
    enable,
    disable,
    sendTest,
    resync,
    refresh
  };
}


/* ===== 85-cloud.jsx ===== */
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


/* ===== 90-app.jsx ===== */
/* ============================================================
   App shell
   ============================================================ */
const TABS = [
  { id: "today", label: "اليوم", icon: "LayoutDashboard" },
  { id: "calendar", label: "الجدول", icon: "CalendarDays" },
  { id: "import", label: "الاستيراد", icon: "FileSpreadsheet" },
  { id: "beds", label: "الأسرّة", icon: "BedDouble" },
  { id: "swap", label: "التبديل", icon: "ArrowLeftRight" },
  { id: "leaves", label: "الإجازات", icon: "Palmtree" },
  { id: "reports", label: "الحصاد", icon: "BarChart3" }
];

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

const THEMES = [
  { id: "auto", label: "تلقائي", icon: "Monitor" },
  { id: "light", label: "فاتح", icon: "Sun" },
  { id: "dark", label: "داكن", icon: "Moon" },
  { id: "hospital-night", label: "ليل المستشفى", icon: "MoonStar" },
  { id: "calm-morning", label: "صباح هادئ", icon: "Coffee" },
  { id: "clinical-blue", label: "أزرق سريري", icon: "Droplets" }
];

function useTheme(theme) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const mood = (theme && theme.startsWith && ["hospital-night","calm-morning","clinical-blue"].includes(theme)) ? theme : "";
      const isMood = !!mood;
      const dark = theme === "dark" || theme === "hospital-night" || (theme === "auto" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      if (mood) document.documentElement.setAttribute("data-mood", mood);
      else document.documentElement.removeAttribute("data-mood");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? (mood === "hospital-night" ? "#0b1020" : "#081214") : (mood === "calm-morning" ? "#f7f8f3" : mood === "clinical-blue" ? "#f3f7fb" : "#f2f6f6"));
    };
    apply();
    if (theme === "auto") {
      media.addEventListener ? media.addEventListener("change", apply) : media.addListener(apply);
      return () => {
        media.removeEventListener ? media.removeEventListener("change", apply) : media.removeListener(apply);
      };
    }
  }, [theme]);
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
        <Icon name={toast.icon || "CheckCircle2"} size={15} />
      </span>
      <span className="text-[11.5px] leading-relaxed flex-1">{toast.message}</span>
      {toast.undo ? (
        <button className="btn btn-ghost btn-sm shrink-0" onClick={() => { toast.undo(); onClose(); }}>
          <Icon name="Undo2" size={13} /> تراجع
        </button>
      ) : (
        <button className="btn btn-ghost btn-icon btn-sm shrink-0" onClick={onClose} aria-label="إغلاق التنبيه"><Icon name="X" size={14} /></button>
      )}
    </div>
  );
}

function WelcomeScreen({ onClose, name }) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" style={{ background: "rgba(8,18,20,.55)", backdropFilter: "blur(8px)" }}>
      <div className="w-full max-w-md rounded-[28px] p-6 sm:p-8 text-center animate-page" style={{ background: "var(--surface)", border: "1px solid var(--border)", boxShadow: "0 24px 80px rgba(0,0,0,.22)" }}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl mb-4" style={{ background: "linear-gradient(145deg, #0f766e, #14b8a6)", color: "#ecfeff", boxShadow: "0 10px 28px rgba(15,118,110,.28)" }}>
          <Icon name="Stethoscope" size={30} />
        </div>
        <p className="text-[11px] font-medium tracking-wide" style={{ color: "var(--accent)" }}>أهلاً بك في منسّق الورديات الذكي</p>
        <h2 className="display-title text-[28px] sm:text-[34px] leading-tight mt-2" style={{ color: "var(--text)" }}>
          مرحبًا، {name || "يا دكتور"}
        </h2>
        <p className="text-[12.5px] leading-relaxed mt-3 muted max-w-[30ch] mx-auto">
          يوم عمل أوضح، وتسليم أسهل، وتوازن أفضل — كل شيء جاهز لك.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-2 text-[10px]">
          {[
            { icon: "CalendarDays", label: "جدولك" },
            { icon: "BedDouble", label: "أسرّتك" },
            { icon: "ClipboardList", label: "تسليمك" }
          ].map((item) => (
            <div key={item.label} className="rounded-2xl px-2 py-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--border)" }}>
              <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
                <Icon name={item.icon} size={15} />
              </div>
              <span className="font-medium" style={{ color: "var(--text-soft)" }}>{item.label}</span>
            </div>
          ))}
        </div>
        <button className="btn btn-primary w-full justify-center mt-6 !py-3 !text-[13px]" onClick={onClose}>
          <Icon name="ArrowLeft" size={16} /> ابدأ يومك
        </button>
        <p className="text-[9px] muted mt-3">بياناتك محفوظة على جهازك ويمكنك تفعيل المزامنة السحابية من الإعدادات.</p>
      </div>
    </div>
  );
}

function App() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const now = useNow(1000);
  const [tab, setTab] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return TABS.some((t) => t.id === hash) ? hash : "today";
  });
  const [toast, setToast] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [shiftDate, setShiftDate] = useState(null);
  const [rotationEditing, setRotationEditing] = useState(null);
  const [handover, setHandover] = useState(null);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return true;
      const p = JSON.parse(raw);
      return !(p && p.meta && p.meta.welcomed);
    } catch (e) {
      return true;
    }
  });
  const toastTimer = useRef(null);

  const live = activeShiftFor(state, now);
  const themeMode = state.settings.theme || "auto";
  useTheme(themeMode);

  const showToast = useCallback((message, icon = "CheckCircle2", undo = null) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, icon, undo, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), undo ? 8000 : 4500);
  }, []);

  const cloud = useCloudSync(state, setState, showToast);
  const reminders = useShiftReminders({ state, live, now, showToast });
  const push = useBackgroundPush({ state, setState, showToast });

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
      catch (e) { console.warn("Local save failed", e); }
    }, 250);
    return () => clearTimeout(id);
  }, [state]);

  // Write the latest state immediately when the app is hidden or closed, so
  // a quick edit right before leaving the app is never lost.
  useEffect(() => {
    const flush = () => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(stateRef.current)); } catch (e) {}
    };
    const onHidden = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  // Keep the active tab visible in the horizontally scrollable nav (iPhone width).
  useEffect(() => {
    const el = document.querySelector(".tab-btn.active");
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [tab]);

  const saveNow = useCallback(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }, [state]);

  const navigate = useCallback((next) => {
    if (!TABS.some((t) => t.id === next)) return;
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openShiftModal = useCallback((key) => setShiftDate(key), []);
  const openRotationModal = useCallback((rot) => setRotationEditing(rot), []);

  const openHandover = useCallback(() => {
    const target = shiftForHandover(state, now, live);
    if (!target) {
      showToast("لا توجد وردية منتهية لتسليمها بعد.", "ClipboardList");
      return;
    }
    setHandover({ ...target, auto: false, snapshot: buildHandoverSnapshot(state, now, target) });
  }, [state, now, live, showToast]);

  const closeHandover = useCallback(() => {
    const current = handover;
    if (current && current.end && new Date(current.end).getTime() <= Date.now()) {
      setState((prev) => {
        const seen = prev.meta?.handoverSeen || [];
        if (seen.includes(current.dateKey)) return prev;
        return { ...prev, meta: { ...prev.meta, handoverSeen: [...seen, current.dateKey] } };
      });
    }
    setHandover(null);
  }, [handover]);

  const closeWelcome = useCallback(() => {
    setWelcomeOpen(false);
    setState((prev) => ({
      ...prev,
      meta: { ...prev.meta, welcomed: true }
    }));
  }, []);

  // Auto-discharge beds 30 minutes after the latest ended shift.
  useEffect(() => {
    if (!state.settings.autoDischarge) return;
    let cancelled = false;
    const check = () => {
      if (cancelled) return;
      const current = new Date();
      const today = keyOf(current);
      const activeNow = activeShiftFor(state, current);
      let ended = null;
      for (let i = 0; i <= 2; i++) {
        const key = addDaysKey(today, -i);
        const a = getAssignment(state, key);
        if (!a || a.type === "OFF") continue;
        const win = shiftWindow(state, key, a.type);
        if (!win) continue;
        const autoAt = new Date(win.end.getTime() + 30 * 60000);
        if (current >= autoAt && current < new Date(win.end.getTime() + 6 * 3600000)) {
          // Do not wipe the board in the middle of a newer, still-active shift.
          if (activeNow && activeNow.active && activeNow.start > win.end) continue;
          if (!ended || win.end > ended.end) ended = { key, end: win.end };
        }
      }
      if (!ended) return;
      if ((state.meta?.autoCleared || []).includes(ended.key)) return;
      const occupied = state.beds.some((b) => b.occupied);
      setState((prev) => {
        if ((prev.meta?.autoCleared || []).includes(ended.key)) return prev;
        return {
          ...prev,
          beds: prev.beds.map((b) => ({ ...b, occupied: false, code: null, note: "", since: null })),
          meta: { ...prev.meta, autoCleared: [...(prev.meta?.autoCleared || []), ended.key] }
        };
      });
      if (occupied) {
        showToast("تم تفريغ جميع الأسرّة تلقائياً بعد نهاية الشفت بنصف ساعة.", "TimerReset");
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, [state.settings.autoDischarge, state.shifts, state.beds, state.meta?.autoCleared, showToast]);

  // Handover popup is opened manually from the beds tab ("تسليم الشفت" button).

  const cycleTheme = () => {
    const order = THEMES.map((t) => t.id);
    const next = order[(order.indexOf(themeMode) + 1) % order.length] || "auto";
    setState((prev) => ({ ...prev, settings: { ...prev.settings, theme: next } }));
  };
  const themeInfo = THEMES.find((t) => t.id === themeMode) || THEMES[0];
  const notifications = notificationItems(state, now, live);
  const urgentCount = notifications.filter((n) => n.tone === "danger" || n.tone === "warn").length;
  const activeTab = TABS.find((t) => t.id === tab) || TABS[0];
  const headerUpcoming = upcomingShiftFor(state, now);
  const headerLeft = headerUpcoming ? formatDuration(headerUpcoming.start - now) : null;
  const headerCountdownText = headerLeft ? (headerLeft.days > 0 ? `${headerLeft.days} يوم ${headerLeft.text}` : headerLeft.text) : "";

  return (
    <div className="min-h-screen">
      <div className="nav-shell">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
          <header className="app-header flex items-center justify-between gap-3 py-3">
            <button className="flex items-center gap-3 text-right min-w-0" onClick={() => navigate("today")} aria-label="الرئيسية">
              <HeaderLogo />
              <div className="min-w-0">
                <h1 className="display-title text-[14.5px] sm:text-[16px] font-semibold leading-tight truncate">منسّق الورديات الذكي</h1>
                <p className="text-[9.5px] sm:text-[10.5px] muted mt-0.5 truncate">للطبيب · شفتات، أداء، وتوازن حياة</p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {headerUpcoming ? (
                <button
                  className="btn btn-secondary btn-sm !px-2.5 next-header-chip"
                  onClick={() => navigate("today")}
                  title={`الشفت القادم ${SHIFT_TYPES[headerUpcoming.type].label} — ${relativeDay(headerUpcoming.dateKey, now)} ${timeLabel(headerUpcoming.start)}`}
                  aria-label={`الشفت القادم بعد ${headerCountdownText}`}
                >
                  <TypeIcon type={headerUpcoming.type} size={14} />
                  <span className="countdown text-[11px] font-semibold">{headerCountdownText}</span>
                </button>
              ) : null}
              <CloudStatusChip cloud={cloud} onClick={() => setSettingsOpen(true)} />
              <button className="btn btn-secondary btn-sm !px-2.5" onClick={cycleTheme} title={`المظهر: ${themeInfo.label}`}>
                <Icon name={themeInfo.icon} size={15} />
                <span className="hidden sm:inline text-[10.5px]">{themeInfo.label}</span>
              </button>
              <button className="btn btn-secondary btn-icon btn-sm relative" onClick={() => setNotificationsOpen(true)} aria-label="التنبيهات">
                <Icon name="Bell" size={16} />
                {urgentCount > 0 ? <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-bold text-white" style={{ background: "var(--danger)" }}>{urgentCount}</span> : null}
              </button>
              <button className="flex items-center gap-2 rounded-xl pr-1 pl-2 py-1 transition hover:bg-[var(--surface-muted)]" onClick={() => setSettingsOpen(true)}>
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] text-[11px] font-semibold" style={{ background: "linear-gradient(140deg, var(--accent-soft), var(--surface-muted))", color: "var(--accent)", border: "1px solid var(--border)" }}>{initials(state.doctor.name)}</span>
                <span className="hidden lg:block text-right">
                  <span className="block text-[10.5px] font-medium leading-tight">{state.doctor.name}</span>
                  <span className="block text-[8.5px] muted mt-0.5">{state.doctor.specialty}</span>
                </span>
                <Icon name="ChevronDown" size={12} className="hidden lg:block muted" />
              </button>
            </div>
          </header>

          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-2 -mx-0.5 px-0.5" aria-label="التنقل الرئيسي">
            {TABS.map((t) => (
              <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => navigate(t.id)} aria-current={tab === t.id ? "page" : undefined}>
                <Icon name={t.icon} size={15} />
                <span>{t.label}</span>
              </button>
            ))}
            <div className="hidden sm:flex items-center gap-1.5 mr-auto text-[9px] muted pr-3">
              <Icon name={activeTab.icon} size={11} />
              {activeTab.label}
            </div>
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-3 sm:px-5 pb-16">
        {tab === "today" ? <TodayPage state={state} setState={setState} now={now} live={live} navigate={navigate} showToast={showToast} openShiftModal={openShiftModal} openRotationModal={openRotationModal} openHandover={openHandover} reminders={reminders} push={push} /> : null}
        {tab === "calendar" ? <CalendarPage state={state} setState={setState} now={now} showToast={showToast} openShiftModal={openShiftModal} openRotationModal={openRotationModal} navigate={navigate} /> : null}
        {tab === "import" ? <ImportPage state={state} setState={setState} now={now} showToast={showToast} navigate={navigate} /> : null}
        {tab === "beds" ? <BedsPage state={state} setState={setState} now={now} live={live} showToast={showToast} openHandover={openHandover} /> : null}
        {tab === "swap" ? <SwapPage state={state} setState={setState} now={now} live={live} showToast={showToast} navigate={navigate} /> : null}
        {tab === "leaves" ? <LeavesPage state={state} now={now} /> : null}
        {tab === "reports" ? <ReportsPage state={state} setState={setState} now={now} showToast={showToast} saveNow={saveNow} /> : null}
      </main>

      <footer className="app-footer mx-auto max-w-[1440px] px-4 sm:px-5 pb-8">
        <div className="border-t pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[9.5px] muted" style={{ borderColor: "var(--border)" }}>
          <span className="inline-flex items-center gap-1.5"><Icon name="HeartPulse" size={12} /> صُمّم بعناية لطبيب واحد · بياناتك محفوظة محليًا ومزامنة اختياريًا</span>
          <span className="inline-flex items-center gap-2"><span>أداة تنظيمية وليست سجلاً طبياً</span><span className="opacity-30">·</span><span className="num">v{APP_VERSION}</span></span>
        </div>
      </footer>

      <ShiftEditorModal state={state} setState={setState} dateKey={shiftDate} open={!!shiftDate} onClose={() => setShiftDate(null)} showToast={showToast} />
      <RotationEditorModal rotation={rotationEditing} open={!!rotationEditing} onClose={() => setRotationEditing(null)} setState={setState} state={state} now={now} showToast={showToast} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} state={state} setState={setState} showToast={showToast} now={now} cloud={cloud} reminders={reminders} push={push} />
      <NotificationsModal open={notificationsOpen} onClose={() => setNotificationsOpen(false)} state={state} now={now} live={live} navigate={navigate} reminders={reminders} push={push} />
      {welcomeOpen ? <WelcomeScreen onClose={closeWelcome} name={state.doctor?.name} /> : null}
      <HandoverModal handover={handover} onClose={closeHandover} showToast={showToast} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("App error", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="panel panel-pad max-w-md w-full text-center">
            <span className="icon-box icon-box-lg mx-auto" style={{ background: "var(--danger-soft)", color: "var(--danger)" }}><Icon name="AlertTriangle" size={22} /></span>
            <h1 className="font-display text-lg font-semibold mt-4">حدث خطأ غير متوقع</h1>
            <p className="text-[12px] muted mt-2 leading-relaxed">أعد تحميل الصفحة للمتابعة. بياناتك المحفوظة لن تُحذف.</p>
            <button className="btn btn-primary mt-5" onClick={() => window.location.reload()}><Icon name="RefreshCw" size={15} /> إعادة التحميل</button>
            <details className="mt-4 text-right">
              <summary className="text-[10px] muted cursor-pointer">تفاصيل الخطأ</summary>
              <pre className="text-[9px] mt-2 p-2 rounded-lg overflow-auto" style={{ background: "var(--surface-muted)", direction: "ltr" }}>{String(this.state.error?.stack || this.state.error)}</pre>
            </details>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
