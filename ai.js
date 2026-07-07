// ============================================================
// ai.js — arma el resumen del progreso y llama a la API de
// Claude (Anthropic) directamente desde el navegador con la
// API key propia del usuario. La key se guarda solo en
// localStorage de este dispositivo, nunca sale de acá excepto
// en la llamada directa a api.anthropic.com.
// ============================================================

const AI_KEY_STORAGE = 'mi-progreso-anthropic-key';
const AI_MODEL_STORAGE = 'mi-progreso-anthropic-model';
const DEFAULT_MODEL = 'claude-sonnet-5';

const AI = {
  getKey() { return localStorage.getItem(AI_KEY_STORAGE) || ''; },
  setKey(k) { localStorage.setItem(AI_KEY_STORAGE, k.trim()); },
  clearKey() { localStorage.removeItem(AI_KEY_STORAGE); },
  getModel() { return localStorage.getItem(AI_MODEL_STORAGE) || DEFAULT_MODEL; },
  setModel(m) { localStorage.setItem(AI_MODEL_STORAGE, m.trim() || DEFAULT_MODEL); },

  async buildSummary(scope = 'week') {
    const config = await DB.getConfig();
    const allDays = await DB.getAllDays();
    const measurements = await DB.getAllMeasurements();
    const inbody = await DB.getAllInbody();
    const today = Utils.todayISO();

    let days = allDays;
    if (scope === 'week') {
      const weekAgo = Utils.addDays(today, -7);
      days = allDays.filter(d => d.date >= weekAgo && d.date <= today);
    }
    days = days.sort((a,b)=>a.date.localeCompare(b.date));

    const lines = [];
    lines.push(`OBJETIVO DEL RETO: ${config?.objetivo || 'no definido'}`);
    lines.push(`Duración del reto: ${config?.startDate || '?'} a ${config?.endDate || '?'} (${config?.durationWeeks || '?'} semanas)`);
    if (config?.pesoInicial) lines.push(`Peso inicial: ${config.pesoInicial} kg`);
    lines.push(`Hoy es: ${today}`);
    lines.push('');
    lines.push(`--- REGISTROS DIARIOS (${scope === 'week' ? 'última semana' : 'reto completo'}) ---`);
    if (days.length === 0) lines.push('(sin registros en este período)');
    for (const d of days) {
      const parts = [`${d.date}:`];
      if (d.peso) parts.push(`peso ${d.peso}kg`);
      if (d.caloriasIngesta) parts.push(`ingesta ${d.caloriasIngesta}kcal`);
      if (d.caloriasGastadas) parts.push(`gasto ${d.caloriasGastadas}kcal`);
      if (d.proteina) parts.push(`prot ${d.proteina}g`);
      if (d.carbos) parts.push(`carbs ${d.carbos}g`);
      if (d.grasas) parts.push(`grasas ${d.grasas}g`);
      if (d.entrenoTipo) parts.push(`entreno: ${d.entrenoTipo}${d.entrenoDuracion?` ${d.entrenoDuracion}min`:''}${d.entrenoIntensidad?` (${d.entrenoIntensidad})`:''}`);
      if (d.pasos) parts.push(`${d.pasos} pasos`);
      if (d.sueno) parts.push(`${d.sueno}h sueño`);
      if (d.agua) parts.push(`${d.agua}L agua`);
      if (d.animo) parts.push(`ánimo: ${d.animo}/5`);
      if (d.periodo) parts.push('período: sí');
      if (d.notas) parts.push(`notas: "${d.notas}"`);
      lines.push(parts.join(' | '));
    }

    if (measurements.length) {
      lines.push('');
      lines.push('--- MEDICIONES CORPORALES (histórico) ---');
      measurements.slice(-8).forEach(m => {
        lines.push(`${m.date}: cintura ${m.cintura??'-'}cm, cadera ${m.cadera??'-'}cm, muslo ${m.muslo??'-'}cm, brazo ${m.brazo??'-'}cm, pecho ${m.pecho??'-'}cm, %grasa ${m.grasaPorc??'-'}, masa muscular ${m.masaMuscular??'-'}kg`);
      });
    }

    if (inbody.length) {
      lines.push('');
      lines.push('--- INBODY (histórico) ---');
      inbody.slice(-5).forEach(r => {
        lines.push(`${r.date}: peso ${r.peso??'-'}kg, %grasa ${r.grasaPorc??'-'}, masa muscular ${r.masaMuscular??'-'}kg, agua corporal ${r.aguaCorporal??'-'}`);
      });
    }

    return lines.join('\n');
  },

  buildPrompt(summary, scope) {
    return `Sos un coach de fitness y nutrición experto, cercano pero directo. Te paso el registro de seguimiento de un reto de cambio físico. Dame un feedback CRÍTICO y honesto — no solo elogios — sobre:
1. Si el progreso va en línea con el objetivo declarado (adherencia a calorías/macros, entrenamiento, pasos, sueño, agua).
2. Patrones de riesgo o inconsistencias (por ejemplo: muy poco sueño, déficit calórico muy agresivo o insuficiente, falta de registro, entrenamiento irregular).
3. 2-3 recomendaciones concretas y accionables para ${scope === 'week' ? 'la próxima semana' : 'lo que resta del reto'}.
4. Un cierre breve motivador, pero sin inflar logros que no están respaldados por los datos.

Respondé en español, en tono cercano pero profesional, en no más de 250 palabras, usando subtítulos cortos.

DATOS:
${summary}`;
  },

  async requestFeedback(scope = 'week') {
    const key = AI.getKey();
    if (!key) throw new Error('NO_KEY');
    const summary = await AI.buildSummary(scope);
    const prompt = AI.buildPrompt(summary, scope);

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: AI.getModel(),
        max_tokens: 900,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      let msg = `Error ${res.status}`;
      try { const j = await res.json(); msg = j?.error?.message || msg; } catch(e){}
      throw new Error(msg);
    }
    const data = await res.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    return text || '(La API no devolvió texto)';
  },
};

window.AI = AI;
