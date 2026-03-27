const storage = require('./storageService');

const INTERNAL_PHONE = process.env.SOS_PHONE || '8381871487';

async function recordSOS(payload) {
  const sos = {
    lat: payload.lat,
    lon: payload.lon,
    message: payload.message || 'SOS signal',
    time: Date.now(),
    status: 'pending',
    internal_phone: INTERNAL_PHONE,
  };
  return storage.addSosAlert(sos);
}

async function triggerCall(id, source) {
  // Placeholder: integrate with Twilio / Plivo in prod
  console.log('SOS call trigger:', id, 'to', INTERNAL_PHONE, 'source', source);
  return { ok: true, phone: INTERNAL_PHONE };
}

module.exports = { recordSOS, triggerCall, INTERNAL_PHONE };
