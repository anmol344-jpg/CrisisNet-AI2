const storage = require('./storageService');

async function addAlert(alert) {
  const entry = {
    ...alert,
    time: Date.now(),
    source: alert.source || 'government',
    severity: alert.severity || 'medium',
  };
  // in true implementation put in Postgres alerts table
  const db = storage.loadDatabase();
  db.alerts = db.alerts || [];
  db.alerts.push(entry);
  storage.saveDatabase(db);
  return entry;
}

async function getAlerts() {
  const d = storage.loadDatabase();
  return d.alerts || [];
}

module.exports = { addAlert, getAlerts };
