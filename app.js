// === Storage keys ===
const STORAGE_KEY = "mySalaryApp.shifts.v1";
const ALLOW_KEY   = "mySalaryApp.allowances.v1";
const SETTINGS_KEY= "mySalaryApp.settings.v1";

// === Shifts state ===
let shifts = loadShifts();
function loadShifts(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch(e){ return []; }
}
function saveShifts(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shifts));
}

// === Allowances state ===
let allowances = loadAllowances();
function loadAllowances(){
  try { return JSON.parse(localStorage.getItem(ALLOW_KEY)) || []; }
  catch(e){ return []; }
}
function saveAllowances(){
  localStorage.setItem(ALLOW_KEY, JSON.stringify(allowances));
}

// === Settings state ===
let settings = loadSettings();
function defaultSettings(){
  return {
    payMode: "hourly",
    baseHourly: 34.32,
    baseDaily: null,
    baseMonthly: null,
    defaultHoursEnabled: false,
    defaultHours: null,
    nightPercent: 150,
    satPercent: 250,
    overtime: {
      enabled: true,
      tier1Start: 8,    // hours
      tier1Pct: 125,    // percent
      tier2Start: 10,   // hours
      tier2Pct: 150     // percent
    }
  };
}
function loadSettings(){
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return { ...defaultSettings(), ...(raw || {}) };
  } catch(e){ return defaultSettings(); }
}
function saveSettings(){
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// === Date helpers ===
let viewYear, viewMonth;
const today = new Date();

function setViewToToday(){ viewYear=today.getFullYear(); viewMonth=today.getMonth(); }
function firstDayOfView(){ return new Date(viewYear, viewMonth, 1); }
function monthLabelText(){ return firstDayOfView().toLocaleDateString('he-IL',{year:'numeric',month:'long'}); }
function isoToLocalDateStr(iso){
  const d=new Date(iso+"T00:00:00");
  return d.toLocaleDateString('he-IL',{weekday:'short',day:'2-digit',month:'2-digit'});
}
function inCurrentView(isoDate){
  const d=new Date(isoDate+"T00:00:00");
  return d.getFullYear()===viewYear && d.getMonth()===viewMonth;
}

// === Unit/labels helpers ===
function unitLabel(u){
  switch(u){
    case "hour":  return "פר שעה";
    case "shift": return "פר משמרת";
    case "day":   return "פר יום";
    case "month": return "פר חודש";
    default:      return u;
  }
}

// === Monthly aggregation helpers ===
// Splits hours into buckets for a single shift according to settings (regular/OT tiers)
// Night/Saturday/custom are bucketed by shiftType, not OT.
function splitHoursBuckets(shift) {
    const hours = Number(shift.hours) || 0;
    const type  = shift.shiftType;
    const pct   = Number(shift.shiftPercent || 100);
  
    // Night / Saturday / Custom take all hours into their bucket
    if (type === "לילה")   return { regular: 0, ot1: 0, ot2: 0, night: hours, sat: 0, custom: 0 };
    if (type === "שבת")    return { regular: 0, ot1: 0, ot2: 0, night: 0, sat: hours, custom: 0 };
    if (type !== "יום")    return { regular: 0, ot1: 0, ot2: 0, night: 0, sat: 0, custom: hours };
  
    // Day shift: if not 100%, treat as custom (e.g., user entered 120%)
    if (pct !== 100)       return { regular: 0, ot1: 0, ot2: 0, night: 0, sat: 0, custom: hours };
  
    // Day + 100%: split by OT tiers
    const t1 = Number(settings.overtime?.tier1Start) || 8;
    const t2 = Number(settings.overtime?.tier2Start) || 10;
    const h0 = Math.min(hours, t1);
    const h1 = Math.max(0, Math.min(hours, t2) - t1);
    const h2 = Math.max(0, hours - t2);
  
    return { regular: h0, ot1: h1, ot2: h2, night: 0, sat: 0, custom: 0 };
  }

// === Chart rendering ===
let hoursChartInstance = null;

function renderHoursChart(buckets) {
  const ctx = document.getElementById('hoursChart');
  if (!ctx) return;

  const labels = ['Regular','OT1','OT2','Night','Saturday','Custom'];
  const data = [
    buckets.regular, buckets.ot1, buckets.ot2, buckets.night, buckets.sat, buckets.custom
  ];

  if (hoursChartInstance) {
    hoursChartInstance.destroy();
  }

  // Do not set explicit colors (per your chart rules)
  hoursChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Hours', data }]
    },
    options: {
      responsive: true,
      animation: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 } }
      }
    }
  });
}

// === Reports UI rendering ===
function renderMonthlyReport(monthShifts){
    const repMonthLabel = document.getElementById('reportMonthLabel');
    if (repMonthLabel) repMonthLabel.textContent = monthLabelText();
  
    const agg = aggregateMonth(monthShifts);
  
    setText('repTotalHours',   agg.totalHours.toFixed(2));
    setText('repBasePay',      `${agg.basePayTotal.toFixed(2)} ₪`);
    setText('repAllowTotal',   `${agg.allowances.total.toFixed(2)} ₪`);
    setText('repAllowPerDay',  `${agg.allowances.perDay.toFixed(2)} ₪`);
    setText('repAllowPerMonth',`${agg.allowances.perMonth.toFixed(2)} ₪`);
    setText('repGross',        `${agg.gross.toFixed(2)} ₪`);
  
    setText('repHRegular', agg.buckets.regular.toFixed(2));
    setText('repHOT1',     agg.buckets.ot1.toFixed(2));
    setText('repHOT2',     agg.buckets.ot2.toFixed(2));
    setText('repHNight',   agg.buckets.night.toFixed(2));
    setText('repHSat',     agg.buckets.sat.toFixed(2));
    setText('repHCustom',  agg.buckets.custom.toFixed(2));
  
    renderHoursChart(agg.buckets);
  }
  
  function setText(id, text){
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
  
  // === CSV export ===
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', ()=>{
      // Build a simple CSV of current month shifts (date, type, hours, base/hour, %, base pay, allow row, total)
      const monthShifts = shifts.filter(s => inCurrentView(s.date)).sort((a,b)=>a.date.localeCompare(b.date));
      const rows = [];
      rows.push(['Date','Type','Hours','Hourly (₪)','Percent (%)','Base pay (₪)','Allow (row) (₪)','Row total (₪)']);
      for (const s of monthShifts) {
        const base = calcShiftPay(s);
        const allowRow = calcShiftAllowances(s);
        const total = base + allowRow;
        rows.push([
          s.date, s.shiftType||'', Number(s.hours||0).toFixed(2),
          Number(s.baseWage||0).toFixed(2), Number(s.shiftPercent||100),
          base.toFixed(2), allowRow.toFixed(2), total.toFixed(2)
        ]);
      }
      // Add a last line for per-day/per-month allowances
      const fixed = calcMonthFixedExtras(monthShifts);
      rows.push([]);
      rows.push(['Per-day allowances (₪)', fixed.perDay.toFixed(2)]);
      rows.push(['Per-month allowances (₪)', fixed.perMonth.toFixed(2)]);
      rows.push(['TOTAL gross (₪)', (aggregateMonth(monthShifts).gross).toFixed(2)]);
  
      const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
      downloadBlob(csv, `report_${viewYear}-${String(viewMonth+1).padStart(2,'0')}.csv`, 'text/csv;charset=utf-8;');
    });
  }
  
  function downloadBlob(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
  }
  

// === Calculation (OT-aware) ===
function calcShiftPay(shift){
  const h = Number(shift.hours)||0;
  const w = Number(shift.baseWage)||0;
  const p = Number(shift.shiftPercent||100);

  const isRegularDay = (shift.shiftType === "יום") && (p === 100);

  if (settings.overtime?.enabled && isRegularDay){
    const t1 = Number(settings.overtime.tier1Start)||8;
    const t2 = Number(settings.overtime.tier2Start)||10;
    const r1 = (Number(settings.overtime.tier1Pct)||125)/100;
    const r2 = (Number(settings.overtime.tier2Pct)||150)/100;

    const h0 = Math.min(h, t1);
    const h1 = Math.max(0, Math.min(h, t2) - t1);
    const h2 = Math.max(0, h - t2);

    return (h0*w*1) + (h1*w*r1) + (h2*w*r2);
  }

  return h * w * (p/100);
}

// === Allowances calculation ===
function calcShiftAllowances(shift){
  let sum = 0;
  for(const a of allowances){
    if(a.unit === "hour"){
      sum += (Number(a.amount)||0) * (Number(shift.hours)||0);
    } else if(a.unit === "shift"){
      sum += (Number(a.amount)||0);
    }
  }
  return sum;
}
function calcMonthFixedExtras(monthShifts){
  const uniqueDates = new Set(monthShifts.map(s => s.date));
  let perDay = 0, perMonth = 0;
  for(const a of allowances){
    const amt = Number(a.amount)||0;
    if(a.unit === "day")   perDay   += amt * uniqueDates.size;
    if(a.unit === "month") perMonth += amt;
  }
  return { perDay, perMonth, total: perDay + perMonth };
}

// Aggregates one month worth of shifts into totals and buckets
function aggregateMonth(monthShifts) {
    let totalHours = 0;
    let basePayTotal = 0;       // includes OT if applicable
    let allowPerHourShift = 0;  // allowances that apply per-hour/per-shift
    let buckets = { regular:0, ot1:0, ot2:0, night:0, sat:0, custom:0 };
  
    for (const s of monthShifts) {
      const rowBase = calcShiftPay(s);            // base pay (day/OT or night/sat multiplier)
      const rowAllow = calcShiftAllowances(s);    // per-hour + per-shift
      basePayTotal += rowBase;
      allowPerHourShift += rowAllow;
      totalHours += Number(s.hours) || 0;
  
      const split = splitHoursBuckets(s);
      buckets.regular += split.regular;
      buckets.ot1     += split.ot1;
      buckets.ot2     += split.ot2;
      buckets.night   += split.night;
      buckets.sat     += split.sat;
      buckets.custom  += split.custom;
    }
  
    // Add per-day and per-month allowances
    const fixed = calcMonthFixedExtras(monthShifts);
    const allowancesTotal = allowPerHourShift + fixed.total;
    const gross = basePayTotal + allowancesTotal;
  
    return {
      totalHours: round2(totalHours),
      basePayTotal: round2(basePayTotal),
      allowances: {
        perHourShift: round2(allowPerHourShift),
        perDay: round2(fixed.perDay),
        perMonth: round2(fixed.perMonth),
        total: round2(allowancesTotal)
      },
      gross: round2(gross),
      buckets: {
        regular: round2(buckets.regular),
        ot1:     round2(buckets.ot1),
        ot2:     round2(buckets.ot2),
        night:   round2(buckets.night),
        sat:     round2(buckets.sat),
        custom:  round2(buckets.custom)
      }
    };
  }
  
  function round2(n){ return Math.round((Number(n)||0) * 100) / 100; }

// === Render (table + totals) ===
const monthLabel=document.getElementById("monthLabel");
const todayTag=document.getElementById("todayTag");
const tbody=document.querySelector("#shiftsTable tbody");
const totalHoursEl=document.getElementById("totalHours");
const totalPayEl=document.getElementById("totalPay");

function render(){
  monthLabel.textContent=monthLabelText();
  todayTag.textContent=today.toLocaleDateString('he-IL');

  const monthShifts=shifts.filter(s=>inCurrentView(s.date)).sort((a,b)=>a.date.localeCompare(b.date));
  tbody.innerHTML="";
  let sumHours=0, sumPay=0;

  for(const s of monthShifts){
    const basePay = calcShiftPay(s);
    const shiftExtras = calcShiftAllowances(s);
    const totalForRow = basePay + shiftExtras;

    sumHours += Number(s.hours)||0;
    sumPay   += totalForRow;

    const tr=document.createElement("tr");
    tr.innerHTML=`
      <td>${isoToLocalDateStr(s.date)}</td>
      <td>${s.shiftType||""}</td>
      <td>${Number(s.hours||0).toFixed(2)}</td>
      <td>${Number(s.baseWage||0).toFixed(2)}</td>
      <td>${Number(s.shiftPercent||100)}</td>
      <td title="Base ${basePay.toFixed(2)} + Allow ${shiftExtras.toFixed(2)}">
        ${totalForRow.toFixed(2)}
      </td>
      <td>${s.note? s.note.replace(/</g,"&lt;") : ""}</td>
      <td>
        <button data-id="${s.id}" class="editBtn">ערוך</button>
        <button data-id="${s.id}" class="delBtn">מחק</button>
      </td>`;
    tbody.appendChild(tr);
  }

  totalHoursEl.textContent = sumHours.toFixed(2);

  const monthFixed = calcMonthFixedExtras(monthShifts);
  const finalMonthlyTotal = sumPay + monthFixed.total;
  totalPayEl.textContent = `${finalMonthlyTotal.toFixed(2)} ₪`;

  const breakdownEl = document.getElementById("monthBreakdown");
  if(breakdownEl){
    const parts = [];
    if(monthFixed.perDay)   parts.push(`תוספות פר-יום: ${monthFixed.perDay.toFixed(2)} ₪`);
    if(monthFixed.perMonth) parts.push(`תוספות פר-חודש: ${monthFixed.perMonth.toFixed(2)} ₪`);
    breakdownEl.textContent = parts.length
      ? `כולל בחישוב: ${parts.join(" · ")}`
      : `אין תוספות פר-יום/פר-חודש מוגדרות`;
  }

  // Row actions
  tbody.querySelectorAll(".delBtn").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const id=btn.getAttribute("data-id");
      shifts=shifts.filter(s=>s.id!==id); saveShifts(); render();
    });
  });
  tbody.querySelectorAll(".editBtn").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const id=btn.getAttribute("data-id");
      const s=shifts.find(x=>x.id===id); if(!s) return;
      dateEl.value=s.date; hoursEl.value=s.hours;
      baseWageEl.value=s.baseWage; shiftTypeEl.value=s.shiftType||"אחר";
      shiftPercentEl.value=s.shiftPercent||100; noteEl.value=s.note||"";
      shifts=shifts.filter(x=>x.id!==id); saveShifts(); render();
    });
  });

  // After updating totals/table, refresh the Monthly Reports card
    renderMonthlyReport(monthShifts);
}

// === Allowances CRUD UI ===
const allowNameEl   = document.getElementById("allowName");
const allowAmountEl = document.getElementById("allowAmount");
const allowUnitEl   = document.getElementById("allowUnit");
const allowAddBtn   = document.getElementById("allowAddBtn");

function renderAllowancesTable(){
  const tBody = document.querySelector("#allowTable tbody");
  if(!tBody) return;
  tBody.innerHTML = "";
  for(const a of allowances){
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${a.name ? a.name.replace(/</g,"&lt;") : ""}</td>
      <td>${unitLabel(a.unit)}</td>
      <td>${Number(a.amount||0).toFixed(2)}</td>
      <td><button class="delAllowBtn" data-id="${a.id}">מחק</button></td>`;
    tBody.appendChild(tr);
  }
  tBody.querySelectorAll(".delAllowBtn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-id");
      allowances = allowances.filter(x => x.id !== id);
      saveAllowances();
      renderAllowancesTable();
      render();
    });
  });
}
if(allowAddBtn){
  allowAddBtn.addEventListener("click", ()=>{
    const name = (allowNameEl.value||"").trim();
    const amount = parseFloat(allowAmountEl.value);
    const unit = allowUnitEl.value;
    if(!name || isNaN(amount) || amount === 0){
      alert("Please enter a name and a non-zero amount.");
      return;
    }
    allowances.push({ id: crypto.randomUUID(), name, amount, unit });
    saveAllowances();
    renderAllowancesTable();
    allowNameEl.value = "";
    allowAmountEl.value = "";
    render();
  });
}

// === Add-shift form ===
const dateEl=document.getElementById("date");
const hoursEl=document.getElementById("hours");
const baseWageEl=document.getElementById("baseWage");
const shiftTypeEl=document.getElementById("shiftType");
const shiftPercentEl=document.getElementById("shiftPercent");
const noteEl=document.getElementById("note");
const instantResult=document.getElementById("instantResult");

function validateForm(){
  const d=dateEl.value?.trim();
  const h=parseFloat(hoursEl.value), w=parseFloat(baseWageEl.value), p=parseFloat(shiftPercentEl.value);
  if(!d || isNaN(h) || isNaN(w) || isNaN(p)){ return "Please fill all fields."; }
  return null;
}
function previewInstant(){
  const err=validateForm();
  if(err){ instantResult.textContent=err; return; }

  const base=calcShiftPay({
    hours: hoursEl.value,
    baseWage: baseWageEl.value,
    shiftPercent: shiftPercentEl.value,
    shiftType: shiftTypeEl.value
  });

  const mockShift={
    hours: parseFloat(hoursEl.value),
    baseWage: parseFloat(baseWageEl.value),
    shiftPercent: parseFloat(shiftPercentEl.value),
    shiftType: shiftTypeEl.value
  };
  const extras = calcShiftAllowances(mockShift);
  const total = base + extras;

  instantResult.textContent = `Preview: base ${base.toFixed(2)} ₪ + allowances ${extras.toFixed(2)} ₪ = total ${total.toFixed(2)} ₪`;
}
[hoursEl, baseWageEl, shiftPercentEl].forEach(el=>el.addEventListener("input",previewInstant));

// Prefill add-shift form based on settings
function maybePrefillShiftForm(){
  if(!baseWageEl || !shiftPercentEl || !shiftTypeEl) return;
  if(settings.baseHourly && !baseWageEl.value){
    baseWageEl.value = settings.baseHourly;
  }
  const type = shiftTypeEl.value;
  if(type === "לילה"){
    shiftPercentEl.value = settings.nightPercent ?? 150;
  } else if(type === "שבת"){
    shiftPercentEl.value = settings.satPercent ?? 250;
  } else if(type === "יום"){
    shiftPercentEl.value = 100;
  }

  // Default hours (optional)
  if (settings.defaultHoursEnabled && settings.defaultHours && !hoursEl.value) {
    hoursEl.value = settings.defaultHours; // e.g., 12
  }
}
if(shiftTypeEl){
  shiftTypeEl.addEventListener("change", ()=>{
    maybePrefillShiftForm();
    previewInstant();
  });
}

document.getElementById("addBtn").addEventListener("click",()=>{
  const err=validateForm(); if(err){ instantResult.textContent=err; return; }
  const entry={
    id:crypto.randomUUID(),
    date:dateEl.value,
    hours:parseFloat(hoursEl.value),
    baseWage:parseFloat(baseWageEl.value),
    shiftType:shiftTypeEl.value,
    shiftPercent:parseFloat(shiftPercentEl.value),
    note:noteEl.value?.trim()||""
  };
  shifts.push(entry); saveShifts();
  const d=new Date(entry.date+"T00:00:00"); viewYear=d.getFullYear(); viewMonth=d.getMonth();
  render();
  instantResult.textContent=`Saved! ${ (calcShiftPay(entry) + calcShiftAllowances(entry)).toFixed(2) } ₪`;
  hoursEl.value=""; shiftPercentEl.value=""; noteEl.value="";
});

// === Month navigation ===
document.getElementById("prevMonthBtn").addEventListener("click",()=>{
  if(viewMonth===0){ viewMonth=11; viewYear--; } else { viewMonth--; } render();
});
document.getElementById("nextMonthBtn").addEventListener("click",()=>{
  if(viewMonth===11){ viewMonth=0; viewYear++; } else { viewMonth++; } render();
});

// === Clear buttons ===
document.getElementById("clearMonthBtn").addEventListener("click",()=>{
  if(!confirm("Delete this month?")) return;
  shifts=shifts.filter(s=>!inCurrentView(s.date)); saveShifts(); render();
});
document.getElementById("clearAllBtn").addEventListener("click",()=>{
  if(!confirm("Delete ALL data?")) return;
  shifts=[]; saveShifts(); render();
});

// === Settings form DOM + populate/save ===
const payModeEl     = document.getElementById("payMode");
const baseHourlyEl  = document.getElementById("baseHourly");
const baseDailyEl   = document.getElementById("baseDaily");
const baseMonthlyEl = document.getElementById("baseMonthly");
const nightPercentEl= document.getElementById("nightPercent");
const satPercentEl  = document.getElementById("satPercent");

const otEnabledEl   = document.getElementById("otEnabled");
const otT1StartEl   = document.getElementById("otTier1Start");
const otT1PctEl     = document.getElementById("otTier1Pct");
const otT2StartEl   = document.getElementById("otTier2Start");
const otT2PctEl     = document.getElementById("otTier2Pct");

const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const defaultHoursEnabledEl = document.getElementById("defaultHoursEnabled");
const defaultHoursEl        = document.getElementById("defaultHours");

function populateSettingsForm(){
  if(!payModeEl) return;
  payModeEl.value     = settings.payMode;
  baseHourlyEl.value  = settings.baseHourly ?? "";
  baseDailyEl.value   = settings.baseDaily ?? "";
  baseMonthlyEl.value = settings.baseMonthly ?? "";
  nightPercentEl.value= settings.nightPercent ?? "";
  satPercentEl.value  = settings.satPercent ?? "";

  otEnabledEl.checked = !!settings.overtime.enabled;
  otT1StartEl.value   = settings.overtime.tier1Start ?? "";
  otT1PctEl.value     = settings.overtime.tier1Pct ?? "";
  otT2StartEl.value   = settings.overtime.tier2Start ?? "";
  otT2PctEl.value     = settings.overtime.tier2Pct ?? "";

  if (defaultHoursEnabledEl) defaultHoursEnabledEl.checked = !!settings.defaultHoursEnabled;
  if (defaultHoursEl)        defaultHoursEl.value = settings.defaultHours ?? "";
}
function readSettingsFromForm(){
  settings.payMode     = payModeEl.value;
  settings.baseHourly  = toNumOrNull(baseHourlyEl.value);
  settings.baseDaily   = toNumOrNull(baseDailyEl.value);
  settings.baseMonthly = toNumOrNull(baseMonthlyEl.value);
  settings.nightPercent= toNumOrNull(nightPercentEl.value) ?? 150;
  settings.satPercent  = toNumOrNull(satPercentEl.value)   ?? 250;

  settings.overtime.enabled    = !!otEnabledEl.checked;
  settings.overtime.tier1Start = toNumOrNull(otT1StartEl.value) ?? 8;
  settings.overtime.tier1Pct   = toNumOrNull(otT1PctEl.value)   ?? 125;
  settings.overtime.tier2Start = toNumOrNull(otT2StartEl.value) ?? 10;
  settings.overtime.tier2Pct   = toNumOrNull(otT2PctEl.value)   ?? 150;

  settings.defaultHoursEnabled = !!defaultHoursEnabledEl?.checked;
  settings.defaultHours        = toNumOrNull(defaultHoursEl?.value);
}
function toNumOrNull(v){
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}
if(saveSettingsBtn){
  saveSettingsBtn.addEventListener("click", ()=>{
    readSettingsFromForm();
    saveSettings();
    maybePrefillShiftForm();
    render();
    if (typeof previewInstant === "function") previewInstant();
    alert("Settings saved");
  });
}

// === Init ===
setViewToToday();
document.getElementById("date").valueAsDate = today;

populateSettingsForm();
maybePrefillShiftForm();
renderAllowancesTable();
render();
