const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'db.json');

function ensureDatabase() {
  const folder = path.dirname(dbPath);
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ chats: [], incidents: [], sosAlerts: [] }, null, 2));
  }
}

function loadDatabase() {
  ensureDatabase();
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    fs.writeFileSync(dbPath, JSON.stringify({ chats: [], incidents: [], sosAlerts: [] }, null, 2));
    return { chats: [], incidents: [], sosAlerts: [] };
  }
}

function saveDatabase(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function addChat(chat) {
  const db = loadDatabase();
  const entry = {
    user: chat.user || 'anonymous',
    text: chat.text || '',
    kind: chat.kind || 'global',
    time: chat.time || Date.now(),
    metadata: chat.metadata || {},
  };
  db.chats.push(entry);
  saveDatabase(db);
  return entry;
}

function getChats() {
  return loadDatabase().chats;
}

function addIncident(incident) {
  const db = loadDatabase();
  const entry = {
    lat: incident.lat,
    lon: incident.lon,
    note: incident.note || '',
    time: incident.time || Date.now(),
  };
  db.incidents.push(entry);
  saveDatabase(db);
  return entry;
}

function getIncidents() {
  return loadDatabase().incidents;
}

function addSosAlert(alert) {
  const db = loadDatabase();
  const entry = {
    lat: alert.lat,
    lon: alert.lon,
    message: alert.message || 'SOS reported',
    time: alert.time || Date.now(),
  };
  db.sosAlerts.push(entry);
  saveDatabase(db);
  return entry;
}

function getSosAlerts() {
  return loadDatabase().sosAlerts;
}

module.exports = {
  addChat,
  getChats,
  addIncident,
  getIncidents,
  addSosAlert,
  getSosAlerts,
};
