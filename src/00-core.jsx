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
