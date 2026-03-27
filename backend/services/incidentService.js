const storage = require('./storageService');

async function reportIncident(payload) {
  const incident = {
    type: payload.type || 'unknown',
    lat: payload.lat,
    lon: payload.lon,
    description: payload.description || '',
    severity: payload.severity || 3,
    status: 'active',
    report_count: payload.report_count || 1,
    location: { type: 'Point', coordinates: [payload.lon, payload.lat] },
    created_at: Date.now(),
  };

  return storage.addIncident(incident);
}

async function listIncidents() {
  return storage.getIncidents();
}

module.exports = { reportIncident, listIncidents };
