/* ============================================================
   Base de données locale (IndexedDB)
   Stores : clients, reservations, essayages, photos, kv
   ============================================================ */

const DB_NAME = 'caftans-db';
const DB_VERSION = 1;
let _db = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      for (const s of ['clients', 'reservations', 'essayages', 'photos', 'kv']) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function _store(name, mode = 'readonly') {
  return _db.transaction(name, mode).objectStore(name);
}

function dbAll(store) {
  return new Promise((res, rej) => {
    const r = _store(store).getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  });
}

function dbGet(store, id) {
  return new Promise((res, rej) => {
    const r = _store(store).get(id);
    r.onsuccess = () => res(r.result || null);
    r.onerror = () => rej(r.error);
  });
}

function dbPut(store, obj) {
  return new Promise((res, rej) => {
    const r = _store(store, 'readwrite').put(obj);
    r.onsuccess = () => res(obj);
    r.onerror = () => rej(r.error);
  });
}

function dbDel(store, id) {
  return new Promise((res, rej) => {
    const r = _store(store, 'readwrite').delete(id);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
  });
}

/* ---------- Réglages par défaut ---------- */

const DEFAULT_SETTINGS = {
  boutique: {
    nom: 'Ma boutique de caftans',
    email: ''
  },
  comptes: ['Compte principal'],
  devises: ['EUR', 'CHF', 'MAD'],
  rappelsJours: [1, 5, 10],   // rappels dans l'application / alarmes calendrier
  recap: {
    actif: true,
    jour: 1,                  // 1 = lundi
    destinataire: '',
    sujet: 'Récapitulatif de la semaine — {semaine}'
  },
  emails: {
    confirmation: {
      actif: true,
      sujet: 'Confirmation de votre réservation — {boutique}',
      corps:
"Bonjour {prenom},\n\nNous vous confirmons votre réservation :\n\n• Caftan : {caftan}\n• Date de récupération : {date_recuperation}\n• Date de retour : {date_retour}\n• Montant de la location : {montant_total}\n• Acompte : {acompte}\n• Reste à payer : {reste_a_payer}\n• Caution : {caution}\n\nMerci de votre confiance et à très bientôt !\n\n{boutique}"
    },
    rappel: {
      actif: true,
      offsets: [7, 1],
      sujet: 'Rappel — récupération de votre caftan le {date_recuperation}',
      corps:
"Bonjour {prenom},\n\nPetit rappel : la récupération de votre caftan « {caftan} » est prévue le {date_recuperation}.\n\nReste à payer : {reste_a_payer}\n\nÀ très bientôt !\n\n{boutique}"
    }
  },
  emailjs: { publicKey: '', serviceId: '', templateId: '' },
  sauvegarde: {
    lastLocal: '',                    // date de la dernière sauvegarde fichier
    lastCloud: '',                    // date de la dernière sauvegarde cloud
    github: { token: '', repo: '' }   // sauvegarde cloud (dépôt GitHub privé)
  },
  lastRecapWeek: ''
};

function deepMerge(base, extra) {
  if (extra === null || extra === undefined) return base;
  if (Array.isArray(base) || typeof base !== 'object') return extra;
  const out = { ...base };
  for (const k of Object.keys(extra)) {
    out[k] = (k in base) ? deepMerge(base[k], extra[k]) : extra[k];
  }
  return out;
}

async function getSettings() {
  const row = await dbGet('kv', 'settings');
  return deepMerge(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), row ? row.value : {});
}

async function saveSettings(s) {
  await dbPut('kv', { id: 'settings', value: s });
}

/* ---------- Photos ---------- */

const _photoURLs = {};

async function savePhotoBlob(blob) {
  const id = uid();
  await dbPut('photos', { id, blob });
  return id;
}

async function photoURL(id) {
  if (!id) return null;
  if (_photoURLs[id]) return _photoURLs[id];
  const row = await dbGet('photos', id);
  if (!row || !row.blob) return null;
  _photoURLs[id] = URL.createObjectURL(row.blob);
  return _photoURLs[id];
}

async function deletePhoto(id) {
  if (!id) return;
  if (_photoURLs[id]) { URL.revokeObjectURL(_photoURLs[id]); delete _photoURLs[id]; }
  await dbDel('photos', id);
}
