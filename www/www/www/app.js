const P = 'daftar_';
const ROWS = 20;
const MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
let cur = new Date();

const $ = id => document.getElementById(id);
const fa = n => Number(n).toLocaleString('fa-IR');
const pad = n => String(n).padStart(2, '0');

function num(s) {
  s = String(s || '')
    .replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776)
    .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632)
    .replace(/[,٬،\s]/g, '');
  return parseFloat(s) || 0;
}

function jp(d) {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(d);
  const g = t => parseInt((parts.find(p => p.type === t) || {}).value, 10);
  return { y: g('year') || g('relatedYear'), m: g('month'), d: g('day') };
}
const dayKey = d => { const j = jp(d); return j.y + '-' + pad(j.m) + '-' + pad(j.d); };
const weekday = d => new Intl.DateTimeFormat('fa-IR', { weekday: 'long' }).format(d);
const dateFa = d => { const j = jp(d); return fa(j.d) + ' ' + MONTHS[j.m - 1] + ' ' + String(j.y).replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]); };

/* ذخیره و خواندن */
function loadDay(key) {
  try { return JSON.parse(localStorage.getItem(P + 'day_' + key)) || []; } catch (e) { return []; }
}
function saveDay(key, data) {
  localStorage.setItem(P + 'day_' + key, JSON.stringify(data));
}
function rowTotal(r) { return num(r.qty) * num(r.fee); }
function dayTotals(data) {
  let profit = 0, sales = 0;
  data.forEach(r => { if (r) { profit += num(r.profit); sales += rowTotal(r); } });
  return { profit, sales };
}

/* نمایش صفحه‌ها */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

/* رسم دفتر روز جاری */
function renderBook() {
  const key = dayKey(cur);
  const data = loadDay(key);
  $('dateText').textContent = dateFa(cur);
  $('dayText').textContent = weekday(cur);

  const tb = $('rows');
  tb.innerHTML = '';
  for (let i = 0; i < ROWS; i++) {
    const r = data[i] || {};
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="num">' + fa(i + 1) + '</td>' +
      '<td><input data-f="profit" inputmode="decimal" value="' + (r.profit || '') + '"></td>' +
      '<td><input data-f="desc" value="' + (r.desc || '') + '"></td>' +
      '<td><input data-f="cust" value="' + (r.cust || '') + '"></td>' +
      '<td><input data-f="qty" inputmode="decimal" value="' + (r.qty || '') + '"></td>' +
      '<td><input data-f="fee" inputmode="decimal" value="' + (r.fee || '') + '"></td>' +
      '<td class="tot">' + (rowTotal(r) ? fa(rowTotal(r)) : '') + '</td>';
    tb.appendChild(tr);
  }
  tb.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('input', () => {
      const tr = inp.closest('tr');
      const i = tr.rowIndex - 1;
      const d = loadDay(key);
      d[i] = d[i] || {};
      d[i][inp.dataset.f] = inp.value;
      saveDay(key, d);
      const t = rowTotal(d[i]);
      tr.querySelector('.tot').textContent = t ? fa(t) : '';
      updateSums(d);
    });
  });
  updateSums(data);
}
function updateSums(data) {
  const t = dayTotals(data);
  $('sumProfit').textContent = fa(t.profit);
  $('sumSales').textContent = fa(t.sales);
}

/* ورق زدن */
function flip(dir) {
  const p = $('page');
  p.classList.remove('flip-next', 'flip-prev');
  void p.offsetWidth;
  p.classList.add(dir > 0 ? 'flip-next' : 'flip-prev');
  setTimeout(() => {
    cur = new Date(cur.getTime() + dir * 86400000);
    renderBook();
  }, 250);
}

/* بایگانی ماهانه */
function monthOf(key) { return key.slice(0, 7); }

function buildMonth(ym) {
  const days = [];
  let profit = 0, sales = 0;
  Object.keys(localStorage).forEach(k => {
    if (k.indexOf(P + 'day_' + ym) === 0) {
      const dk = k.slice((P + 'day_').length);
      const t = dayTotals(loadDay(dk));
      if (t.profit || t.sales) {
        days.push({ date: dk, profit: t.profit, sales: t.sales });
        profit += t.profit; sales += t.sales;
      }
    }
  });
  days.sort((a, b) => a.date.localeCompare(b.date));
  return { ym, days, profit, sales };
}

function autoArchive() {
  const j = jp(new Date());
  const nowYm = j.y + '-' + pad(j.m);
  const months = {};
  Object.keys(localStorage).forEach(k => {
    if (k.indexOf(P + 'day_') === 0) months[monthOf(k.slice((P + 'day_').length))] = 1;
  });
  Object.keys(months).forEach(ym => {
    if (ym < nowYm && !localStorage.getItem(P + 'arch_' + ym)) {
      localStorage.setItem(P + 'arch_' + ym, JSON.stringify(buildMonth(ym)));
    }
  });
}

function renderArchive() {
  autoArchive();
  const list = $('archiveList');
  $('archiveDetail').innerHTML = '';
  const j = jp(new Date());
  const nowYm = j.y + '-' + pad(j.m);
  const yms = {};
  yms[nowYm] = 1;
  Object.keys(localStorage).forEach(k => {
    if (k.indexOf(P + 'arch_') === 0) yms[k.slice((P + 'arch_').length)] = 1;
  });
  const sorted = Object.keys(yms).sort().reverse();
  list.innerHTML = '';
  sorted.forEach(ym => {
    const m = ym === nowYm ? buildMonth(ym)
      : (JSON.parse(localStorage.getItem(P + 'arch_' + ym)) || buildMonth(ym));
    const [y, mo] = ym.split('-');
    const div = document.createElement('div');
    div.className = 'archive-item';
    div.innerHTML =
      '<div><b>' + MONTHS[parseInt(mo, 10) - 1] + ' ' + y.replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]) + '</b>' +
      '<small>جمع فروش: ' + fa(m.sales) + '</small>' +
      '<small>جمع سود: ' + fa(m.profit) + '</small></div><span>‹</span>';
    div.onclick = () => showMonth(m);
    list.appendChild(div);
  });
}

function showMonth(m) {
  const box = $('archiveDetail');
  if (!m.days.length) { box.innerHTML = '<div class="empty">فروشی ثبت نشده</div>'; return; }
  let h = '<table><thead><tr><th>تاریخ</th><th>سود</th><th>فروش</th></tr></thead><tbody>';
  m.days.forEach(d => {
    h += '<tr><td style="text-align:center;padding:8px">' + d.date.replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]) +
      '</td><td style="text-align:center">' + fa(d.profit) +
      '</td><td style="text-align:center">' + fa(d.sales) + '</td></tr>';
  });
  h += '<tr><td style="text-align:center;padding:8px"><b>جمع ماه</b></td><td style="text-align:center"><b>' +
    fa(m.profit) + '</b></td><td style="text-align:center"><b>' + fa(m.sales) + '</b></td></tr></tbody></table>';
  box.innerHTML = h;
  box.scrollIntoView({ behavior: 'smooth' });
}

/* روشنایی (خورشید) */
function applyTheme() {
  document.body.classList.toggle('dark', localStorage.getItem(P + 'dark') === '1');
}
document.querySelectorAll('.sun-btn').forEach(b => b.addEventListener('click', () => {
  localStorage.setItem(P + 'dark', document.body.classList.contains('dark') ? '0' : '1');
  applyTheme();
}));

/* دکمه‌ها */
$('openBook').onclick = () => { cur = new Date(); renderBook(); show('book'); };
$('openArchive').onclick = () => { renderArchive(); show('archive'); };
$('bookBack').onclick = () => show('menu');
$('archiveBack').onclick = () => show('menu');
$('nextDay').onclick = () => flip(1);
$('prevDay').onclick = () => flip(-1);
$('todayBtn').onclick = () => { cur = new Date(); renderBook(); };

/* شروع */
applyTheme();
autoArchive();
$('menuDate').textContent = weekday(new Date()) + '، ' + dateFa(new Date());
