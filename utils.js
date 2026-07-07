// ============================================================
// utils.js — helpers de fecha, formato y misceláneos
// ============================================================

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS_CORTOS = ['L','M','X','J','V','S','D'];

function pad2(n) { return String(n).padStart(2, '0'); }

function toISODate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}

function todayISO() { return toISODate(new Date()); }

function parseISO(dateStr) {
  const [y,m,d] = dateStr.split('-').map(Number);
  return new Date(y, m-1, d);
}

function addDays(dateStr, n) {
  const d = parseISO(dateStr);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

function formatLong(dateStr) {
  const d = parseISO(dateStr);
  return `${d.getDate()} de ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

function formatShort(dateStr) {
  const d = parseISO(dateStr);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0,3)}`;
}

function daysBetween(startStr, endStr) {
  const a = parseISO(startStr), b = parseISO(endStr);
  return Math.round((b - a) / 86400000);
}

function weekIndexOf(dateStr, startStr) {
  const diff = daysBetween(startStr, dateStr);
  return Math.floor(diff / 7) + 1; // semana 1-indexada
}

function monthMatrix(year, monthIdx) {
  // monthIdx 0-11. Devuelve array de semanas, cada una con 7 celdas (fecha ISO o null)
  const first = new Date(year, monthIdx, 1);
  const startOffset = (first.getDay() + 6) % 7; // lunes=0
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cells = [];
  for (let i=0;i<startOffset;i++) cells.push(null);
  for (let d=1; d<=daysInMonth; d++) cells.push(toISODate(new Date(year, monthIdx, d)));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i=0;i<cells.length;i+=7) weeks.push(cells.slice(i,i+7));
  return weeks;
}

function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2,8)}`; }

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=> el.classList.remove('show'), 2400);
}

function blobToDataURL(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

function num(v) { const n = parseFloat(v); return isNaN(n) ? null : n; }

function fmt1(v) { return (v===null||v===undefined||isNaN(v)) ? '—' : (Math.round(v*10)/10).toString(); }

window.Utils = { MESES, DIAS_CORTOS, pad2, toISODate, todayISO, parseISO, addDays, formatLong, formatShort, daysBetween, weekIndexOf, monthMatrix, uid, toast, blobToDataURL, num, fmt1 };
