// ============================================================
// db.js — capa de almacenamiento local (IndexedDB)
// Todo el historial vive en el dispositivo. Nada se envía
// a ningún servidor excepto el texto de feedback a la API
// de Anthropic (ver ai.js), y solo cuando el usuario lo pide.
// ============================================================

const DB_NAME = 'mi-progreso-db';
const DB_VERSION = 1;
const STORES = ['config', 'days', 'measurements', 'appointments', 'photos', 'inbody', 'weights'];

let _db = null;

function openDB() {
  return new Promise((resolve, reject) => {
    if (_db) return resolve(_db);
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('config')) db.createObjectStore('config', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('days')) db.createObjectStore('days', { keyPath: 'date' }); // date = 'YYYY-MM-DD'
      if (!db.objectStoreNames.contains('measurements')) db.createObjectStore('measurements', { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains('appointments')) db.createObjectStore('appointments', { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains('inbody')) db.createObjectStore('inbody', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
    req.onerror = (e) => reject(e.target.error);
  });
}

function tx(storeName, mode = 'readonly') {
  return openDB().then(db => db.transaction(storeName, mode).objectStore(storeName));
}

const DB = {
  async get(store, key) {
    const s = await tx(store);
    return new Promise((res, rej) => {
      const r = s.get(key);
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => rej(r.error);
    });
  },
  async put(store, value) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.put(value);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async delete(store, key) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.delete(key);
      r.onsuccess = () => res(true);
      r.onerror = () => rej(r.error);
    });
  },
  async getAll(store) {
    const s = await tx(store);
    return new Promise((res, rej) => {
      const r = s.getAll();
      r.onsuccess = () => res(r.result || []);
      r.onerror = () => rej(r.error);
    });
  },
  async clear(store) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.clear();
      r.onsuccess = () => res(true);
      r.onerror = () => rej(r.error);
    });
  },

  // ---------- Helpers de dominio ----------
  async getConfig() {
    const c = await DB.get('config', 'main');
    return c ? c.value : null;
  },
  async setConfig(value) {
    return DB.put('config', { key: 'main', value });
  },

  async getDay(dateStr) {
    return DB.get('days', dateStr);
  },
  async saveDay(dateStr, data) {
    return DB.put('days', { date: dateStr, ...data });
  },
  async getAllDays() {
    return DB.getAll('days');
  },
  async getDaysInRange(startStr, endStr) {
    const all = await DB.getAll('days');
    return all.filter(d => d.date >= startStr && d.date <= endStr).sort((a,b)=>a.date.localeCompare(b.date));
  },

  async addMeasurement(m) { return DB.put('measurements', m); },
  async getAllMeasurements() {
    const all = await DB.getAll('measurements');
    return all.sort((a,b)=>a.date.localeCompare(b.date));
  },
  async deleteMeasurement(id) { return DB.delete('measurements', id); },

  async addAppointment(a) { return DB.put('appointments', a); },
  async getAllAppointments() {
    const all = await DB.getAll('appointments');
    return all.sort((a,b)=>a.date.localeCompare(b.date));
  },
  async deleteAppointment(id) { return DB.delete('appointments', id); },

  async addPhoto(p) { return DB.put('photos', p); },
  async getAllPhotos() {
    const all = await DB.getAll('photos');
    return all.sort((a,b)=>a.date.localeCompare(b.date));
  },
  async deletePhoto(id) { return DB.delete('photos', id); },

  async addInbody(r) { return DB.put('inbody', r); },
  async getAllInbody() {
    const all = await DB.getAll('inbody');
    return all.sort((a,b)=>a.date.localeCompare(b.date));
  },
  async deleteInbody(id) { return DB.delete('inbody', id); },

  // ---------- Backup completo ----------
  async exportAll() {
    const [config, days, measurements, appointments, photos, inbody] = await Promise.all([
      DB.get('config', 'main'),
      DB.getAll('days'),
      DB.getAll('measurements'),
      DB.getAll('appointments'),
      DB.getAll('photos'),
      DB.getAll('inbody'),
    ]);
    return { version: DB_VERSION, exportedAt: new Date().toISOString(), config, days, measurements, appointments, photos, inbody };
  },
  async importAll(data) {
    if (data.config) await DB.put('config', data.config);
    for (const d of (data.days || [])) await DB.put('days', d);
    for (const m of (data.measurements || [])) await DB.put('measurements', m);
    for (const a of (data.appointments || [])) await DB.put('appointments', a);
    for (const p of (data.photos || [])) await DB.put('photos', p);
    for (const i of (data.inbody || [])) await DB.put('inbody', i);
    return true;
  },
  async wipeAll() {
    for (const s of STORES) { if (s !== 'config') await DB.clear(s); }
    await DB.clear('config');
  }
};

window.DB = DB;
