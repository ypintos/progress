// ============================================================
// main.js — orquesta toda la interfaz de la app
// ============================================================

const { todayISO, parseISO, toISODate, addDays, formatLong, formatShort,
        daysBetween, weekIndexOf, monthMatrix, uid, toast, num, fmt1, MESES, DIAS_CORTOS } = Utils;

const state = {
  view: 'hoy',
  hoyDate: todayISO(),
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  progresoMetric: 'peso',
  config: null,
};

// ---------------------------------------------------------------
// INIT
// ---------------------------------------------------------------
async function init() {
  state.config = await DB.getConfig();
  if (!state.config) {
    showOnboarding();
  } else {
    showApp();
  }
  document.getElementById('sheet-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'sheet-overlay') closeSheet();
  });
}

// ---------------------------------------------------------------
// ONBOARDING
// ---------------------------------------------------------------
function showOnboarding() {
  document.getElementById('app').style.display = 'none';
  const ob = document.getElementById('onboarding');
  ob.style.display = 'block';
  ob.innerHTML = `
    <div class="onboard-wrap">
      <h1>Mi Progreso <span style="color:var(--rose)">♡</span></h1>
      <p class="ob-sub">"Disciplina hoy, resultados mañana"</p>
      <div class="card">
        <div class="field">
          <label>¿Cuál es tu objetivo?</label>
          <input type="text" id="ob-objetivo" placeholder="Ej: Bajar 4kg de grasa manteniendo masa muscular" />
        </div>
        <div class="field-row">
          <div class="field">
            <label>Fecha de inicio</label>
            <input type="date" id="ob-start" value="${todayISO()}" />
          </div>
          <div class="field">
            <label>Duración (semanas)</label>
            <input type="number" id="ob-weeks" value="12" min="1" max="52" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>Peso inicial (kg)</label>
            <input type="number" step="0.1" id="ob-peso" placeholder="70.0" />
          </div>
          <div class="field">
            <label>Meta (kg a bajar)</label>
            <input type="number" step="0.1" id="ob-meta" placeholder="4" />
          </div>
        </div>
        <button class="btn btn-primary" id="ob-save">Comenzar mi reto ♡</button>
      </div>
    </div>
  `;
  document.getElementById('ob-save').addEventListener('click', async () => {
    const objetivo = document.getElementById('ob-objetivo').value.trim() || 'Mejorar mi composición corporal';
    const startDate = document.getElementById('ob-start').value || todayISO();
    const weeks = parseInt(document.getElementById('ob-weeks').value) || 12;
    const pesoInicial = num(document.getElementById('ob-peso').value);
    const metaKg = num(document.getElementById('ob-meta').value);
    const endDate = addDays(startDate, weeks * 7);
    const config = { objetivo, startDate, endDate, durationWeeks: weeks, pesoInicial, metaKg };
    await DB.setConfig(config);
    state.config = config;
    toast('¡Reto creado! Vamos con todo ♡');
    document.getElementById('onboarding').style.display = 'none';
    showApp();
  });
}

function showApp() {
  document.getElementById('onboarding').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  bindNav();
  renderTopbar();
  goToView('hoy');
}

// ---------------------------------------------------------------
// NAV / SHELL
// ---------------------------------------------------------------
function bindNav() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => goToView(btn.dataset.view));
  });
  document.getElementById('settings-icon-btn').addEventListener('click', () => goToView('ajustes'));
}

function goToView(view) {
  state.view = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === view));
  document.getElementById(`view-${view}`).classList.add('active');
  if (view === 'hoy') renderHoy();
  if (view === 'calendario') renderCalendario();
  if (view === 'progreso') renderProgreso();
  if (view === 'fotos') renderFotos();
  if (view === 'ajustes') renderAjustes();
}

async function renderTopbar() {
  const c = state.config;
  document.getElementById('topbar-quote').textContent = '"Disciplina hoy, resultados mañana" ♡';
  const today = todayISO();
  const totalDays = Math.max(1, daysBetween(c.startDate, c.endDate));
  const elapsed = Math.min(totalDays, Math.max(0, daysBetween(c.startDate, today)));
  const timePct = Math.min(1, elapsed / totalDays);

  const allDays = await DB.getAllDays();
  const weighed = allDays.filter(d => d.peso).sort((a,b)=>a.date.localeCompare(b.date));
  const currentWeight = weighed.length ? weighed[weighed.length-1].peso : c.pesoInicial;
  let goalPct = 0;
  let lostKg = 0;
  if (c.pesoInicial && c.metaKg) {
    lostKg = Math.max(0, c.pesoInicial - (currentWeight || c.pesoInicial));
    goalPct = Math.min(1, lostKg / c.metaKg);
  }

  const R = 34, C = 2 * Math.PI * R;
  const ringTime = document.getElementById('ring-time');
  const ringGoal = document.getElementById('ring-goal');
  ringTime.setAttribute('stroke-dasharray', C);
  ringTime.setAttribute('stroke-dashoffset', C * (1 - timePct));
  ringGoal.setAttribute('stroke-dasharray', C);
  ringGoal.setAttribute('stroke-dashoffset', C * (1 - goalPct));

  document.getElementById('ring-num').textContent = `${Math.round(timePct*100)}%`;
  document.getElementById('ring-goal-text').innerHTML = `<span class="goal-strong">${c.objetivo}</span>`;
  document.getElementById('ring-days').textContent = `Día ${elapsed} de ${totalDays} · ${lostKg?fmt1(lostKg):'0'}${c.metaKg?`/${c.metaKg}`:''} kg`;
}

// ---------------------------------------------------------------
// SHEET (modal deslizable)
// ---------------------------------------------------------------
function openSheet(title, html) {
  document.getElementById('sheet-title').textContent = title;
  document.getElementById('sheet-body').innerHTML = html;
  document.getElementById('sheet-overlay').classList.add('open');
}
function closeSheet() {
  document.getElementById('sheet-overlay').classList.remove('open');
  document.getElementById('sheet-body').innerHTML = '';
}
window.closeSheet = closeSheet;

// ---------------------------------------------------------------
// VISTA: HOY
// ---------------------------------------------------------------
async function renderHoy() {
  const el = document.getElementById('view-hoy');
  const d = state.hoyDate;
  const isToday = d === todayISO();
  const dayData = await DB.getDay(d) || {};

  el.innerHTML = `
    <div class="date-picker-row">
      <div class="date-nav">
        <button id="hoy-prev">‹</button>
        <span class="date-label">${formatLong(d)}</span>
        <button id="hoy-next">›</button>
      </div>
      ${isToday ? '<span class="today-chip">HOY</span>' : `<button class="link-btn" id="hoy-goto-today">ir a hoy</button>`}
    </div>

    <button class="btn btn-ai" id="btn-ai-feedback" style="margin-top:10px;">✨ Pedir feedback crítico a la IA</button>

    <div class="section-title"><span class="sw">●</span> Peso y energía</div>
    <div class="card">
      <div class="field-row">
        <div class="field unit-suffix">
          <label>Peso</label>
          <input type="number" step="0.1" id="f-peso" value="${dayData.peso ?? ''}" placeholder="70.0" /><span>kg</span>
        </div>
        <div class="field unit-suffix">
          <label>Calorías gastadas</label>
          <input type="number" id="f-gastadas" value="${dayData.caloriasGastadas ?? ''}" placeholder="2200" /><span>kcal</span>
        </div>
      </div>
      <div class="field unit-suffix">
        <label>Ingesta diaria</label>
        <input type="number" id="f-ingesta" value="${dayData.caloriasIngesta ?? ''}" placeholder="1800" /><span>kcal</span>
      </div>
      <div class="field-row">
        <div class="field unit-suffix"><label>Proteína</label><input type="number" id="f-prot" value="${dayData.proteina ?? ''}" /><span>g</span></div>
        <div class="field unit-suffix"><label>Carbohidratos</label><input type="number" id="f-carbs" value="${dayData.carbos ?? ''}" /><span>g</span></div>
        <div class="field unit-suffix"><label>Grasas</label><input type="number" id="f-grasas" value="${dayData.grasas ?? ''}" /><span>g</span></div>
      </div>
    </div>

    <div class="section-title"><span class="sw">●</span> Entrenamiento</div>
    <div class="card">
      <div class="field">
        <label>Tipo</label>
        <div class="toggle-group" id="f-entreno-tipo">
          ${['Fuerza','Cardio','Descanso','Movilidad'].map(t=>`<div class="toggle-chip ${dayData.entrenoTipo===t?'active':''}" data-val="${t}">${t}</div>`).join('')}
        </div>
      </div>
      <div class="field-row">
        <div class="field unit-suffix"><label>Duración</label><input type="number" id="f-entreno-dur" value="${dayData.entrenoDuracion ?? ''}" placeholder="45" /><span>min</span></div>
        <div class="field">
          <label>Intensidad</label>
          <div class="toggle-group" id="f-entreno-int">
            ${['Baja','Media','Alta'].map(t=>`<div class="toggle-chip sage-opt ${dayData.entrenoIntensidad===t?'sage-active':''}" data-val="${t}">${t}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="section-title"><span class="sw">●</span> Hábitos del día</div>
    <div class="card">
      <div class="field-row">
        <div class="field unit-suffix"><label>Pasos</label><input type="number" id="f-pasos" value="${dayData.pasos ?? ''}" placeholder="8000" /><span>pasos</span></div>
        <div class="field unit-suffix"><label>Sueño</label><input type="number" step="0.5" id="f-sueno" value="${dayData.sueno ?? ''}" placeholder="7.5" /><span>hs</span></div>
      </div>
      <div class="field unit-suffix"><label>Agua</label><input type="number" step="0.1" id="f-agua" value="${dayData.agua ?? ''}" placeholder="2.5" /><span>L</span></div>
      <div class="period-toggle">
        <span class="p-label">🩸 Estoy con el período</span>
        <div class="switch ${dayData.periodo?'on':''}" id="f-periodo"><div class="knob"></div></div>
      </div>
    </div>

    <div class="section-title"><span class="sw">●</span> Estado de ánimo y notas</div>
    <div class="card">
      <div class="mood-row" id="f-animo">
        ${['😞','😕','😐','🙂','😄'].map((e,i)=>`<button class="mood-btn ${dayData.animo===i+1?'active':''}" data-val="${i+1}">${e}</button>`).join('')}
      </div>
      <div class="field" style="margin-top:12px;">
        <label>Notas</label>
        <textarea id="f-notas" placeholder="¿Cómo te sentiste hoy?">${dayData.notas ?? ''}</textarea>
      </div>
    </div>

    <button class="btn btn-primary" id="btn-save-day">Guardar registro del día</button>
  `;

  document.getElementById('hoy-prev').addEventListener('click', () => { state.hoyDate = addDays(state.hoyDate, -1); renderHoy(); });
  document.getElementById('hoy-next').addEventListener('click', () => { state.hoyDate = addDays(state.hoyDate, 1); renderHoy(); });
  const gotoBtn = document.getElementById('hoy-goto-today');
  if (gotoBtn) gotoBtn.addEventListener('click', () => { state.hoyDate = todayISO(); renderHoy(); });

  bindToggleGroup('f-entreno-tipo', 'active');
  bindToggleGroup('f-entreno-int', 'sage-active');
  document.querySelectorAll('#f-animo .mood-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('#f-animo .mood-btn').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
    });
  });
  const periodoSwitch = document.getElementById('f-periodo');
  periodoSwitch.addEventListener('click', () => periodoSwitch.classList.toggle('on'));

  document.getElementById('btn-save-day').addEventListener('click', () => saveHoy(d));
  document.getElementById('btn-ai-feedback').addEventListener('click', () => openFeedbackSheet());
}

function bindToggleGroup(containerId, activeClass) {
  const container = document.getElementById(containerId);
  container.querySelectorAll('.toggle-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const already = chip.classList.contains(activeClass);
      container.querySelectorAll('.toggle-chip').forEach(c => c.classList.remove(activeClass));
      if (!already) chip.classList.add(activeClass);
    });
  });
}

function getToggleValue(containerId, activeClass) {
  const active = document.querySelector(`#${containerId} .toggle-chip.${activeClass}`);
  return active ? active.dataset.val : null;
}

async function saveHoy(dateStr) {
  const animoBtn = document.querySelector('#f-animo .mood-btn.active');
  const data = {
    peso: num(document.getElementById('f-peso').value),
    caloriasGastadas: num(document.getElementById('f-gastadas').value),
    caloriasIngesta: num(document.getElementById('f-ingesta').value),
    proteina: num(document.getElementById('f-prot').value),
    carbos: num(document.getElementById('f-carbs').value),
    grasas: num(document.getElementById('f-grasas').value),
    entrenoTipo: getToggleValue('f-entreno-tipo', 'active'),
    entrenoDuracion: num(document.getElementById('f-entreno-dur').value),
    entrenoIntensidad: getToggleValue('f-entreno-int', 'sage-active'),
    pasos: num(document.getElementById('f-pasos').value),
    sueno: num(document.getElementById('f-sueno').value),
    agua: num(document.getElementById('f-agua').value),
    periodo: document.getElementById('f-periodo').classList.contains('on'),
    animo: animoBtn ? parseInt(animoBtn.dataset.val) : null,
    notas: document.getElementById('f-notas').value.trim(),
  };
  await DB.saveDay(dateStr, data);
  toast('Registro guardado ♡');
  renderTopbar();
}

// ---------------------------------------------------------------
// VISTA: CALENDARIO
// ---------------------------------------------------------------
async function renderCalendario() {
  const el = document.getElementById('view-calendario');
  const { calYear, calMonth } = state;
  const weeks = monthMatrix(calYear, calMonth);
  const allDays = await DB.getAllDays();
  const dayMap = {}; allDays.forEach(d => dayMap[d.date] = d);
  const appts = await DB.getAllAppointments();
  const apptMap = {}; appts.forEach(a => apptMap[a.date] = true);
  const today = todayISO();

  el.innerHTML = `
    <div class="cal-header">
      <button class="icon-btn" id="cal-prev" style="width:32px;height:32px;">‹</button>
      <h3>${MESES[calMonth]} ${calYear}</h3>
      <button class="icon-btn" id="cal-next" style="width:32px;height:32px;">›</button>
    </div>
    <div class="card">
      <div class="cal-weekdays">${DIAS_CORTOS.map(d=>`<div>${d}</div>`).join('')}</div>
      <div class="cal-grid" id="cal-grid"></div>
      <div class="legend-row">
        <span><span class="legend-sq" style="background:var(--sage-soft)"></span> con registro</span>
        <span><span class="dot rose"></span> período</span>
        <span><span class="legend-sq" style="box-shadow:inset 0 0 0 1.5px var(--gold)"></span> cita</span>
      </div>
    </div>

    <div class="section-title"><span class="sw">●</span> Citas importantes</div>
    <div class="card" id="appt-card"></div>
    <button class="btn btn-secondary" id="btn-add-appt">+ Agregar cita</button>
  `;

  const grid = document.getElementById('cal-grid');
  weeks.flat().forEach(dateStr => {
    const cell = document.createElement('div');
    if (!dateStr) { cell.className = 'cal-day empty'; grid.appendChild(cell); return; }
    const dnum = parseISO(dateStr).getDate();
    const dd = dayMap[dateStr];
    let cls = 'cal-day';
    if (dateStr === today) cls += ' today';
    if (dd) cls += ' has-data';
    if (dd && dd.periodo) cls += ' has-period';
    if (apptMap[dateStr]) cls += ' has-appt';
    cell.className = cls;
    cell.innerHTML = `<span class="dnum">${dnum}</span>`;
    cell.addEventListener('click', () => { state.hoyDate = dateStr; goToView('hoy'); });
    grid.appendChild(cell);
  });

  document.getElementById('cal-prev').addEventListener('click', () => {
    state.calMonth--; if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
    renderCalendario();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    state.calMonth++; if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
    renderCalendario();
  });

  renderAppointmentsList(appts);
  document.getElementById('btn-add-appt').addEventListener('click', () => openAppointmentSheet());
}

function renderAppointmentsList(appts) {
  const card = document.getElementById('appt-card');
  if (!appts.length) {
    card.innerHTML = `<div class="empty-state"><span class="es-icon">📅</span><div class="es-title">Sin citas registradas</div><div class="es-sub">Agregá tu próxima cita con la nutricionista o entrenador</div></div>`;
    return;
  }
  card.innerHTML = appts.map(a => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${a.titulo}</div>
        <div class="li-sub">${formatLong(a.date)}${a.hora ? ' · ' + a.hora : ''}</div>
      </div>
      <div class="li-actions">
        <button data-id="${a.id}" class="del-appt">✕</button>
      </div>
    </div>
  `).join('');
  card.querySelectorAll('.del-appt').forEach(b => b.addEventListener('click', async () => {
    await DB.deleteAppointment(Number(b.dataset.id));
    renderCalendario();
  }));
}

function openAppointmentSheet() {
  openSheet('Nueva cita', `
    <div class="field">
      <label>Motivo</label>
      <input type="text" id="ap-titulo" placeholder="Nutricionista, control InBody, entrenador..." />
    </div>
    <div class="field-row">
      <div class="field"><label>Fecha</label><input type="date" id="ap-fecha" value="${todayISO()}" /></div>
      <div class="field"><label>Hora (opcional)</label><input type="time" id="ap-hora" /></div>
    </div>
    <button class="btn btn-primary" id="ap-save">Guardar cita</button>
  `);
  document.getElementById('ap-save').addEventListener('click', async () => {
    const titulo = document.getElementById('ap-titulo').value.trim();
    const date = document.getElementById('ap-fecha').value;
    const hora = document.getElementById('ap-hora').value;
    if (!titulo || !date) { toast('Completá el motivo y la fecha'); return; }
    await DB.addAppointment({ titulo, date, hora });
    closeSheet();
    toast('Cita guardada ♡');
    renderCalendario();
  });
}

// ---------------------------------------------------------------
// VISTA: PROGRESO
// ---------------------------------------------------------------
const METRICS = [
  { key: 'peso', label: 'Peso', unit: 'kg', color: '#C77B88', source: 'days' },
  { key: 'cintura', label: 'Cintura', unit: 'cm', color: '#7C9473', source: 'measurements' },
  { key: 'cadera', label: 'Cadera', unit: 'cm', color: '#C9A15A', source: 'measurements' },
  { key: 'muslo', label: 'Muslo', unit: 'cm', color: '#8B4A5C', source: 'measurements' },
  { key: 'brazo', label: 'Brazo', unit: 'cm', color: '#7C9473', source: 'measurements' },
  { key: 'pecho', label: 'Pecho', unit: 'cm', color: '#C9A15A', source: 'measurements' },
  { key: 'grasaPorc', label: '% Grasa', unit: '%', color: '#C77B88', source: 'measurements' },
  { key: 'masaMuscular', label: 'M. Muscular', unit: 'kg', color: '#7C9473', source: 'measurements' },
];

async function renderProgreso() {
  const el = document.getElementById('view-progreso');
  el.innerHTML = `
    <div class="section-title"><span class="sw">●</span> Evolución</div>
    <div class="card">
      <div class="chart-tabs" id="metric-tabs">
        ${METRICS.map(m => `<div class="toggle-chip ${state.progresoMetric===m.key?'active':''}" data-key="${m.key}">${m.label}</div>`).join('')}
      </div>
      <canvas class="chart-canvas" id="progreso-canvas"></canvas>
      <div class="metric-summary" id="metric-summary"></div>
    </div>

    <button class="btn btn-secondary" id="btn-add-medicion">+ Agregar medición corporal</button>

    <div class="section-title"><span class="sw">●</span> InBody</div>
    <div class="card">
      <button class="btn btn-outline" id="btn-upload-inbody">📄 Cargar PDF de InBody</button>
      <input type="file" accept="application/pdf" id="inbody-file" style="display:none" />
      <div id="inbody-list" style="margin-top:8px;"></div>
    </div>

    <div class="section-title"><span class="sw">●</span> Historial de mediciones</div>
    <div class="card" id="measurements-list"></div>
  `;

  document.querySelectorAll('#metric-tabs .toggle-chip').forEach(tab => {
    tab.addEventListener('click', () => { state.progresoMetric = tab.dataset.key; renderProgreso(); });
  });

  await drawProgresoChart();
  await renderMeasurementsList();
  await renderInbodyList();

  document.getElementById('btn-add-medicion').addEventListener('click', () => openMeasurementSheet());
  document.getElementById('btn-upload-inbody').addEventListener('click', () => document.getElementById('inbody-file').click());
  document.getElementById('inbody-file').addEventListener('change', handleInbodyUpload);
}

async function drawProgresoChart() {
  const metric = METRICS.find(m => m.key === state.progresoMetric);
  let points = [];
  if (metric.source === 'days') {
    const days = (await DB.getAllDays()).filter(d => d.peso !== null && d.peso !== undefined).sort((a,b)=>a.date.localeCompare(b.date));
    points = days.map(d => ({ x: formatShort(d.date), y: d.peso }));
  } else {
    const ms = await DB.getAllMeasurements();
    points = ms.filter(m => m[metric.key] !== null && m[metric.key] !== undefined)
               .map(m => ({ x: formatShort(m.date), y: m[metric.key] }));
  }
  Charts.drawLineChart(document.getElementById('progreso-canvas'), points, { color: metric.color, height: 160 });

  const summary = document.getElementById('metric-summary');
  if (points.length >= 1) {
    const first = points[0].y, last = points[points.length-1].y;
    const diff = last - first;
    summary.innerHTML = `
      <div class="ms-item"><div class="ms-val">${fmt1(first)}</div><div class="ms-lbl">Inicial</div></div>
      <div class="ms-item"><div class="ms-val">${fmt1(last)}</div><div class="ms-lbl">Actual</div></div>
      <div class="ms-item"><div class="ms-val" style="color:${diff<=0?'var(--sage)':'var(--rose)'}">${diff>0?'+':''}${fmt1(diff)}</div><div class="ms-lbl">Cambio</div></div>
    `;
  } else {
    summary.innerHTML = '';
  }
}

function openMeasurementSheet() {
  openSheet('Nueva medición corporal', `
    <div class="field"><label>Fecha</label><input type="date" id="me-fecha" value="${todayISO()}" /></div>
    <div class="field-row">
      <div class="field unit-suffix"><label>Cintura</label><input type="number" step="0.1" id="me-cintura" /><span>cm</span></div>
      <div class="field unit-suffix"><label>Cadera</label><input type="number" step="0.1" id="me-cadera" /><span>cm</span></div>
    </div>
    <div class="field-row">
      <div class="field unit-suffix"><label>Muslo</label><input type="number" step="0.1" id="me-muslo" /><span>cm</span></div>
      <div class="field unit-suffix"><label>Brazo</label><input type="number" step="0.1" id="me-brazo" /><span>cm</span></div>
    </div>
    <div class="field-row">
      <div class="field unit-suffix"><label>Pecho</label><input type="number" step="0.1" id="me-pecho" /><span>cm</span></div>
      <div class="field unit-suffix"><label>% Grasa</label><input type="number" step="0.1" id="me-grasa" /><span>%</span></div>
    </div>
    <div class="field unit-suffix"><label>Masa muscular</label><input type="number" step="0.1" id="me-masamuscular" /><span>kg</span></div>
    <button class="btn btn-primary" id="me-save">Guardar medición</button>
  `);
  document.getElementById('me-save').addEventListener('click', async () => {
    const date = document.getElementById('me-fecha').value || todayISO();
    await DB.addMeasurement({
      date,
      cintura: num(document.getElementById('me-cintura').value),
      cadera: num(document.getElementById('me-cadera').value),
      muslo: num(document.getElementById('me-muslo').value),
      brazo: num(document.getElementById('me-brazo').value),
      pecho: num(document.getElementById('me-pecho').value),
      grasaPorc: num(document.getElementById('me-grasa').value),
      masaMuscular: num(document.getElementById('me-masamuscular').value),
    });
    closeSheet();
    toast('Medición guardada ♡');
    renderProgreso();
  });
}

async function renderMeasurementsList() {
  const list = await DB.getAllMeasurements();
  const el = document.getElementById('measurements-list');
  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><span class="es-icon">📏</span><div class="es-title">Sin mediciones</div><div class="es-sub">Registrá tu primera medición corporal</div></div>`;
    return;
  }
  el.innerHTML = list.slice().reverse().map(m => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${formatLong(m.date)}</div>
        <div class="li-sub">Cintura ${m.cintura??'—'} · Cadera ${m.cadera??'—'} · Muslo ${m.muslo??'—'} · Brazo ${m.brazo??'—'} · %Grasa ${m.grasaPorc??'—'}</div>
      </div>
      <div class="li-actions"><button data-id="${m.id}" class="del-med">✕</button></div>
    </div>
  `).join('');
  el.querySelectorAll('.del-med').forEach(b => b.addEventListener('click', async () => {
    await DB.deleteMeasurement(Number(b.dataset.id));
    renderProgreso();
  }));
}

async function handleInbodyUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  toast('Leyendo PDF...');
  const result = await PdfParse.parseInbodyPdf(file);
  openSheet('Datos leídos del InBody', `
    ${result.error ? `<p style="color:var(--danger);font-size:13px;">${result.error}</p>` : ''}
    <div class="field"><label>Fecha</label><input type="date" id="ib-fecha" value="${todayISO()}" /></div>
    <div class="field-row">
      <div class="field unit-suffix"><label>Peso</label><input type="number" step="0.1" id="ib-peso" value="${result.peso ?? ''}" /><span>kg</span></div>
      <div class="field unit-suffix"><label>% Grasa</label><input type="number" step="0.1" id="ib-grasa" value="${result.grasaPorc ?? ''}" /><span>%</span></div>
    </div>
    <div class="field-row">
      <div class="field unit-suffix"><label>Masa muscular</label><input type="number" step="0.1" id="ib-masamuscular" value="${result.masaMuscular ?? ''}" /><span>kg</span></div>
      <div class="field unit-suffix"><label>Agua corporal</label><input type="number" step="0.1" id="ib-agua" value="${result.aguaCorporal ?? ''}" /><span>%/L</span></div>
    </div>
    <button class="btn btn-primary" id="ib-save">Guardar en mi historial</button>
  `);
  document.getElementById('ib-save').addEventListener('click', async () => {
    const date = document.getElementById('ib-fecha').value || todayISO();
    const fileBuf = await file.arrayBuffer();
    await DB.addInbody({
      date,
      peso: num(document.getElementById('ib-peso').value),
      grasaPorc: num(document.getElementById('ib-grasa').value),
      masaMuscular: num(document.getElementById('ib-masamuscular').value),
      aguaCorporal: num(document.getElementById('ib-agua').value),
      fileName: file.name,
      fileBlob: new Blob([fileBuf], { type: 'application/pdf' }),
    });
    closeSheet();
    toast('InBody guardado ♡');
    renderProgreso();
  });
  e.target.value = '';
}

async function renderInbodyList() {
  const list = await DB.getAllInbody();
  const el = document.getElementById('inbody-list');
  if (!list.length) { el.innerHTML = ''; return; }
  el.innerHTML = list.slice().reverse().map(r => `
    <div class="list-item">
      <div class="li-main">
        <div class="li-title">${formatLong(r.date)}</div>
        <div class="li-sub">Peso ${r.peso??'—'}kg · %Grasa ${r.grasaPorc??'—'} · M.Musc ${r.masaMuscular??'—'}kg</div>
      </div>
      <div class="li-actions"><button data-id="${r.id}" class="del-ib">✕</button></div>
    </div>
  `).join('');
  el.querySelectorAll('.del-ib').forEach(b => b.addEventListener('click', async () => {
    await DB.deleteInbody(Number(b.dataset.id));
    renderProgreso();
  }));
}

// ---------------------------------------------------------------
// VISTA: FOTOS
// ---------------------------------------------------------------
async function renderFotos() {
  const photos = await DB.getAllPhotos();
  const c = state.config;
  for (const p of photos) { if (p.fileBlob) p.url = URL.createObjectURL(p.fileBlob); }

  const byWeek = {};
  photos.forEach(p => {
    const wk = weekIndexOf(p.date, c.startDate);
    byWeek[wk] = byWeek[wk] || {};
    byWeek[wk][p.angulo] = p;
  });

  const currentWeek = Math.max(1, weekIndexOf(todayISO(), c.startDate));
  const totalWeeks = Math.max(currentWeek, c.durationWeeks);

  const el = document.getElementById('view-fotos');
  let html = '';
  for (let w = 1; w <= totalWeeks; w++) {
    const wk = byWeek[w] || {};
    html += `<div class="photo-week-title">Semana ${w}</div><div class="photo-grid">`;
    ['Frente','Perfil','Espalda'].forEach(ang => {
      const p = wk[ang];
      html += `
        <div class="photo-slot" data-week="${w}" data-ang="${ang}" data-id="${p?p.id:''}">
          ${p ? `<img src="${p.url}" /><div class="p-label">${ang}</div>` : `<span class="p-plus">+</span>`}
        </div>`;
    });
    html += `</div>`;
  }
  el.innerHTML = html || `<div class="empty-state"><span class="es-icon">📷</span><div class="es-title">Sin fotos aún</div><div class="es-sub">Documentá tu progreso semana a semana</div></div>`;

  el.querySelectorAll('.photo-slot').forEach(slot => {
    slot.addEventListener('click', () => {
      const week = Number(slot.dataset.week);
      const ang = slot.dataset.ang;
      const id = slot.dataset.id;
      if (id) { openPhotoViewSheet(photos.find(p=>String(p.id)===id)); }
      else { triggerPhotoUpload(week, ang); }
    });
  });
}

function triggerPhotoUpload(week, ang) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.capture = 'environment';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const c = state.config;
    const dateForWeek = addDays(c.startDate, (week-1)*7);
    await DB.addPhoto({ date: dateForWeek, angulo: ang, semana: week, fileBlob: file });
    toast('Foto guardada ♡');
    renderFotos();
  };
  input.click();
}

function openPhotoViewSheet(photo) {
  openSheet(`${photo.angulo} · Semana ${photo.semana}`, `
    <img src="${photo.url}" style="width:100%;border-radius:14px;margin-bottom:14px;" />
    <button class="btn btn-danger-outline" id="del-photo">Eliminar foto</button>
  `);
  document.getElementById('del-photo').addEventListener('click', async () => {
    await DB.deletePhoto(photo.id);
    closeSheet();
    toast('Foto eliminada');
    renderFotos();
  });
}

// ---------------------------------------------------------------
// VISTA: AJUSTES
// ---------------------------------------------------------------
async function renderAjustes() {
  const el = document.getElementById('view-ajustes');
  const c = state.config;
  const key = AI.getKey();
  el.innerHTML = `
    <div class="section-title"><span class="sw">●</span> Mi reto</div>
    <div class="card">
      <div class="field"><label>Objetivo</label><input type="text" id="cfg-objetivo" value="${c.objetivo}" /></div>
      <div class="field-row">
        <div class="field"><label>Inicio</label><input type="date" id="cfg-start" value="${c.startDate}" /></div>
        <div class="field"><label>Semanas</label><input type="number" id="cfg-weeks" value="${c.durationWeeks}" /></div>
      </div>
      <div class="field-row">
        <div class="field unit-suffix"><label>Peso inicial</label><input type="number" step="0.1" id="cfg-peso" value="${c.pesoInicial ?? ''}" /><span>kg</span></div>
        <div class="field unit-suffix"><label>Meta</label><input type="number" step="0.1" id="cfg-meta" value="${c.metaKg ?? ''}" /><span>kg</span></div>
      </div>
      <button class="btn btn-primary" id="cfg-save">Guardar cambios</button>
    </div>

    <div class="section-title"><span class="sw">●</span> Feedback con IA</div>
    <div class="card">
      <p style="font-size:12.5px;color:var(--ink-soft);margin-top:0;">
        Tu clave de API de Anthropic se guarda solo en este dispositivo (localStorage del navegador). No se envía a ningún servidor excepto directamente a api.anthropic.com cuando pedís feedback.
      </p>
      <div class="field">
        <label>API Key de Anthropic</label>
        <input type="text" id="cfg-apikey" value="${key}" placeholder="sk-ant-..." />
      </div>
      <div class="field">
        <label>Modelo</label>
        <input type="text" id="cfg-model" value="${AI.getModel()}" placeholder="claude-sonnet-5" />
      </div>
      <span class="badge-key ${key?'':'off'}">${key ? '✓ Clave configurada' : 'Sin clave configurada'}</span>
      <button class="btn btn-secondary" id="cfg-key-save" style="margin-top:12px;">Guardar clave</button>
    </div>

    <div class="section-title"><span class="sw">●</span> Datos y backup</div>
    <div class="card">
      <button class="btn btn-outline" id="btn-export">⬇ Exportar backup (.json)</button>
      <button class="btn btn-outline" id="btn-import" style="margin-top:10px;">⬆ Importar backup</button>
      <input type="file" id="import-file" accept="application/json" style="display:none" />
      <button class="btn btn-danger-outline" id="btn-wipe" style="margin-top:10px;">Borrar todos mis datos</button>
    </div>

    <div class="section-title"><span class="sw">●</span> Instalar como app</div>
    <div class="card">
      <p style="font-size:13px;line-height:1.6;margin:0;">
        En iPhone: abrí esta página en <b>Safari</b> → botón compartir <b>⬆</b> → <b>"Agregar a pantalla de inicio"</b>. Quedará como una app, con ícono y pantalla completa.
      </p>
    </div>
  `;

  document.getElementById('cfg-save').addEventListener('click', async () => {
    const startDate = document.getElementById('cfg-start').value;
    const weeks = parseInt(document.getElementById('cfg-weeks').value) || 12;
    const newConfig = {
      objetivo: document.getElementById('cfg-objetivo').value.trim(),
      startDate,
      durationWeeks: weeks,
      endDate: addDays(startDate, weeks*7),
      pesoInicial: num(document.getElementById('cfg-peso').value),
      metaKg: num(document.getElementById('cfg-meta').value),
    };
    await DB.setConfig(newConfig);
    state.config = newConfig;
    toast('Reto actualizado ♡');
    renderTopbar();
  });

  document.getElementById('cfg-key-save').addEventListener('click', () => {
    AI.setKey(document.getElementById('cfg-apikey').value);
    AI.setModel(document.getElementById('cfg-model').value);
    toast('Clave guardada');
    renderAjustes();
  });

  document.getElementById('btn-export').addEventListener('click', exportBackup);
  document.getElementById('btn-import').addEventListener('click', () => document.getElementById('import-file').click());
  document.getElementById('import-file').addEventListener('change', importBackup);
  document.getElementById('btn-wipe').addEventListener('click', async () => {
    if (confirm('¿Seguro que querés borrar todo tu historial? Esta acción no se puede deshacer.')) {
      await DB.wipeAll();
      location.reload();
    }
  });
}

async function exportBackup() {
  const data = await DB.exportAll();
  for (const p of data.photos) { if (p.fileBlob) { p.fileBlobB64 = await Utils.blobToDataURL(p.fileBlob); delete p.fileBlob; } }
  for (const r of data.inbody) { if (r.fileBlob) { r.fileBlobB64 = await Utils.blobToDataURL(r.fileBlob); delete r.fileBlob; } }
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `mi-progreso-backup-${todayISO()}.json`;
  a.click();
  toast('Backup descargado ♡');
}

async function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  const data = JSON.parse(text);
  for (const p of (data.photos||[])) { if (p.fileBlobB64) { p.fileBlob = await (await fetch(p.fileBlobB64)).blob(); delete p.fileBlobB64; } }
  for (const r of (data.inbody||[])) { if (r.fileBlobB64) { r.fileBlob = await (await fetch(r.fileBlobB64)).blob(); delete r.fileBlobB64; } }
  await DB.importAll(data);
  toast('Backup importado ♡');
  location.reload();
}

// ---------------------------------------------------------------
// FEEDBACK IA — sheet
// ---------------------------------------------------------------
function openFeedbackSheet() {
  const key = AI.getKey();
  if (!key) {
    openSheet('Falta tu clave de API', `
      <p style="font-size:13.5px;color:var(--ink-soft);">Para pedir feedback con IA necesitás cargar tu clave de API de Anthropic en Ajustes.</p>
      <button class="btn btn-primary" id="go-settings">Ir a Ajustes</button>
    `);
    document.getElementById('go-settings').addEventListener('click', () => { closeSheet(); goToView('ajustes'); });
    return;
  }
  openSheet('Feedback crítico ✨', `
    <div class="toggle-group" style="margin-bottom:14px;">
      <div class="toggle-chip active" data-scope="week">Última semana</div>
      <div class="toggle-chip" data-scope="full">Todo el reto</div>
    </div>
    <div id="feedback-result"></div>
  `);
  const chips = document.querySelectorAll('#sheet-body .toggle-chip');
  chips.forEach(c => c.addEventListener('click', () => {
    chips.forEach(x=>x.classList.remove('active'));
    c.classList.add('active');
    runFeedback(c.dataset.scope);
  }));
  runFeedback('week');
}

async function runFeedback(scope) {
  const result = document.getElementById('feedback-result');
  result.innerHTML = `<div class="ai-loading"><div class="spinner"></div> Analizando tu progreso...</div>`;
  try {
    const text = await AI.requestFeedback(scope);
    result.innerHTML = `<div class="ai-response">${escapeHtml(text)}</div>`;
  } catch (err) {
    let msg = err.message === 'NO_KEY' ? 'Falta configurar tu clave de API.' : `Ocurrió un error al consultar la IA: ${err.message}`;
    result.innerHTML = `<div class="ai-response" style="background:var(--rose-soft);color:var(--rose-dark);">${escapeHtml(msg)}</div>`;
  }
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

document.addEventListener('DOMContentLoaded', init);
