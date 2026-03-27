const map = L.map('map').setView([20.5937, 78.9629], 5);
const socket = window.io ? io() : { emit: () => {}, on: () => {} };

window.addEventListener('resize', () => map.invalidateSize());
map.whenReady(() => {
  setTimeout(() => map.invalidateSize(), 150);
});

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors',
}).addTo(map);

let userLocation = null;
let userMarker = null;
let selectedShelter = null;
let routeControl = null;
let riskZone = null;
let isAdminMode = false;

const incidentLayer = L.layerGroup().addTo(map);
const alertLayer = L.layerGroup().addTo(map);
const shelterLayer = L.layerGroup().addTo(map);
const reportLayer = L.layerGroup().addTo(map);
const sosLayer = L.layerGroup().addTo(map);

async function refreshLiveData() {
  try {
    const [incidentsRes, alertsRes, sheltersRes] = await Promise.all([
      fetch('/api/incidents').then((r) => r.json()),
      fetch('/api/alerts').then((r) => r.json()),
      fetch(`/api/shelters`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userLocation || { lat: 20.5937, lon: 78.9629 }) }).then((r) => r.json()),
    ]);

    incidentLayer.clearLayers();
    (incidentsRes.incidents || []).forEach((inc) => {
      L.marker([inc.lat, inc.lon], { icon: L.divIcon({ className: 'incident-dot', html: '⚠️' }) })
        .addTo(incidentLayer)
        .bindPopup(`<strong>${inc.type}</strong><br>${inc.description || ''}<br>Severity: ${inc.severity}`);
    });

    alertLayer.clearLayers();
    (alertsRes.alerts || []).forEach((alert) => {
      L.circle([alert.lat || userLocation?.lat || 0, alert.lon || userLocation?.lon || 0], {
        radius: 5000,
        color: '#ff6600',
        fillOpacity: 0.3,
      }).addTo(alertLayer).bindPopup(`<strong>${alert.title || 'Alert'}</strong><br>${alert.description || ''}`);
    });

    shelterLayer.clearLayers();
    (sheltersRes.shelters || []).forEach((shelter) => {
      L.marker([shelter.lat, shelter.lon], { icon: L.divIcon({ className: 'shelter-dot', html: '🏥' }) })
        .addTo(shelterLayer)
        .bindPopup(`<strong>${shelter.name}</strong><br>${shelter.type}`);
    });

    updateDashboard({
      risk: document.getElementById('riskResult').textContent.split('\n')[0] || 'N/A',
      shelters: (sheltersRes.shelters || []).length,
      status: 'Online',
    });
  } catch (e) {
    console.error('refreshLiveData failed', e);
    setStatus('Live data fetch failed', true);
    updateDashboard({ status: 'Degraded' });
  }
}

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function updateDashboard({ risk = 'Unknown', shelters = 0, status = 'Offline' } = {}) {
  document.getElementById('widgetRisk').textContent = risk;
  document.getElementById('widgetShelters').textContent = shelters;
  document.getElementById('widgetStatus').textContent = status;
  document.getElementById('lastUpdate').textContent = `Updated: ${new Date().toLocaleTimeString()}`;
}

function updateSeverity(percent) {
  const severityEl = document.getElementById('severityRing');
  const normalized = Math.max(0, Math.min(100, Math.round(percent)));
  severityEl.textContent = `${normalized}%`;
  const red = Math.min(255, Math.round((normalized / 100) * 255));
  const green = Math.min(255, Math.round(((100 - normalized) / 100) * 255));
  severityEl.style.backgroundImage = `conic-gradient(rgb(${red}, 71, 71) 0deg, rgb(${red}, 71, 71) ${normalized * 3.6}deg, rgb(${green}, 153, 119) ${normalized * 3.6}deg, rgb(${green}, 153, 119) 360deg)`;
}

function updateClock() {
  const now = new Date();
  const utc = new Date(now.getTime() + now.getTimezoneOffset() * 60000);
  const timeString = utc.toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' });
  document.getElementById('widgetClock').textContent = `${timeString} UTC`;
}

function setStatus(text, isError = false) {
  const statusEl = document.getElementById('appStatus');
  statusEl.textContent = text;
  statusEl.style.color = isError ? '#991b1b' : '#0b3f79';
  statusEl.style.background = isError ? '#ffe8e8' : '#e8f1ff';
  showToast(text, isError ? 'error' : 'success');
  updateDashboard({ status: isError ? 'Degraded' : 'Online' });
}

function setAdminMode(enabled) {
  isAdminMode = enabled;
  const label = document.getElementById('adminModeLabel');
  label.textContent = `Admin mode: ${enabled ? 'ON' : 'OFF'}`;
  showToast(`Admin mode ${enabled ? 'enabled' : 'disabled'}`);
}

function showToast(message, variant = 'success', duration = 3800) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.classList.add('toast', variant);
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastOut 0.25s ease forwards';
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

function appendChat(kind, message) {
  const container = document.getElementById(`${kind}Chat`);
  const row = document.createElement('div');
  row.textContent = `[${new Date(message.time).toLocaleTimeString()}] ${message.user}: ${message.text}`;
  container.appendChild(row);
  container.scrollTop = container.scrollHeight;
}

navigator.geolocation.getCurrentPosition(
  (position) => {
    userLocation = {
      lat: position.coords.latitude,
      lon: position.coords.longitude,
    };

    map.setView([userLocation.lat, userLocation.lon], 13);
    map.invalidateSize();
    userMarker = L.marker([userLocation.lat, userLocation.lon])
      .addTo(map)
      .bindPopup('You are here')
      .openPopup();

    socket.emit('joinRegional', userLocation);
    fetchWeather();
    refreshLiveData();
    setInterval(refreshLiveData, 15000);
    setStatus('Location found. You are connected to regional network.');
  },
  () => {
    setText('weatherResult', 'Location access denied. Weather unavailable.');
    setStatus('Geolocation blocked. Some features may not work.', true);
  }
);

async function fetchJSON(path, body) {
  setStatus(`Calling ${path} ...`);
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errText = await response.text();
    setStatus(`${path} failed: ${response.status}`, true);
    throw new Error(`Request failed (${response.status}): ${errText}`);
  }
  setStatus(`Success: ${path}`);
  return response.json();
}

async function fetchWeather() {
  if (!userLocation) return;
  try {
    const data = await fetchJSON('/api/weather', userLocation);
    setText('weatherResult', `Condition: ${data.condition}\nRainfall: ${data.rainfall}\nWind: ${data.wind}\nAlert: ${data.alert}`);
  } catch (err) {
    setText('weatherResult', 'Unable to load weather.');
    setStatus('Weather fetch failed', true);
    console.error(err);
  }
}

async function analyzeRisk() {
  if (!userLocation) return alert('Waiting for your location.');
  setText('riskResult', 'Analyzing risk...');

  const conflictProximityKm = parseFloat(document.getElementById('conflictProximity').value || '20');
  const civilianDensity = parseFloat(document.getElementById('civilianDensity').value || '800');
  const infrastructureDamage = parseFloat(document.getElementById('infraDamage').value || '0.3');
  const shelterCount = parseInt(document.getElementById('shelterCount').value || '3', 10);

  const reqBody = {
    lat: userLocation.lat,
    lon: userLocation.lon,
    conflictProximityKm,
    civilianDensity,
    infrastructureDamage,
    shelterCount,
  };

  try {
    const data = await fetchJSON('/api/crisis', reqBody);
    setText('riskResult', `Risk: ${data.riskLevel} (${data.score})\nAdvice:\n- ${data.advice.join('\n- ')}`);

    if (riskZone) map.removeLayer(riskZone);
    riskZone = L.circle([userLocation.lat, userLocation.lon], {
      radius: data.zoneRadius,
      color: data.color,
      fillColor: data.color,
      fillOpacity: 0.28,
    }).addTo(map);
    map.fitBounds(riskZone.getBounds(), { padding: [50, 50], maxZoom: 13 });

    const severityScore = Math.round(Math.min(100, Math.max(0, data.score * 10)));
    updateSeverity(severityScore);
    updateDashboard({ risk: `${data.riskLevel} (${data.score})` });

    setStatus(`Risk ${data.riskLevel} (${data.score}). Check shaded zone.`);
  } catch (err) {
    setStatus('Risk analysis failed', true);
    console.error(err);
  }
}

async function findShelters() {
  if (!userLocation) return alert('Waiting for your location.');
  try {
    const data = await fetchJSON('/api/shelters', userLocation);
    shelterLayer.clearLayers();

    data.shelters.forEach((shelter) => {
      const marker = L.marker([shelter.lat, shelter.lon]).addTo(shelterLayer);
      marker.bindPopup(`<b>${shelter.name}</b><br>${shelter.type}<br><button onclick="selectShelter(${shelter.lat}, ${shelter.lon}, '${shelter.name}')" type='button'>Select</button>`);
    });

    setStatus(`${data.shelters.length} shelter(s) found`);
  } catch (err) {
    setStatus('Shelter lookup failed', true);
    console.error(err);
  }
}

window.selectShelter = (lat, lon, name) => {
  selectedShelter = { lat, lon, name };
  alert(`Selected shelter: ${name}`);
};

function findRoute() {
  if (!userLocation || !selectedShelter) return alert('Select a shelter first.');
  if (routeControl) map.removeControl(routeControl);

  routeControl = L.Routing.control({
    waypoints: [L.latLng(userLocation.lat, userLocation.lon), L.latLng(selectedShelter.lat, selectedShelter.lon)],
    routeWhileDragging: false,
  }).addTo(map);
  setStatus(`Route set to ${selectedShelter.name}`);}

async function sendSOS() {
  if (!userLocation) return;
  try {
    await fetchJSON('/api/sos', { ...userLocation, admin: isAdminMode });
    setStatus('SOS alert sent. Help is on the way.');
  } catch (err) {
    setStatus('Failed to send SOS', true);
    console.error(err);
  }
}

map.on('click', async (event) => {
  const payload = { lat: event.latlng.lat, lon: event.latlng.lng, note: 'Crowd incident reported' };
  await fetchJSON('/api/report', payload);
});

async function askAssistant() {
  const question = document.getElementById('assistantInput').value.trim();
  if (!question) {
    setStatus('Please enter a question.', true);
    return;
  }
  try {
    const data = await fetchJSON('/api/chat-assistant', { question, location: userLocation });
    setText('assistantResult', data.response);
    setStatus('AI assistant answered.');
  } catch (err) {
    setStatus('AI assistant failed.', true);
    console.error(err);
  }
}

document.getElementById('analyzeRiskBtn').addEventListener('click', analyzeRisk);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    setStatus('Dashboard visible. Syncing data...');
    refreshLiveData();
  }
});

window.addEventListener('online', () => {
  setStatus('Online connection restored.');
  updateDashboard({ status: 'Online' });
  refreshLiveData();
});

window.addEventListener('offline', () => {
  setStatus('Offline mode. Some services unavailable.', true);
  updateDashboard({ status: 'Offline' });
});

const connectivityCheck = setInterval(async () => {
  if (!navigator.onLine) return;
  try {
    await fetch('/api/health');
    updateDashboard({ status: 'Online' });
  } catch {
    updateDashboard({ status: 'Degraded' });
  }
}, 11000);

updateDashboard({ status: navigator.onLine ? 'Online' : 'Offline' });
updateClock();
setInterval(updateClock, 60000);

function shortcutAction(name, message, highlight) {
  setStatus(message);
  showToast(message, highlight ? 'success' : 'success');
  if (highlight) document.getElementById('appStatus').style.background = '#e7f7ec';
}

document.getElementById('shortcutEvac').addEventListener('click', () => {
  shortcutAction('evac', 'Evacuation protocol initiated.', true);
});

document.getElementById('shortcutNotify').addEventListener('click', () => {
  shortcutAction('notify', 'Issuing mass notification to all users.', true);
});

document.getElementById('shortcutLockdown').addEventListener('click', () => {
  shortcutAction('lockdown', 'Lockdown engaged. All entries locked.', true);
});
document.getElementById('findSheltersBtn').addEventListener('click', findShelters);
document.getElementById('findRouteBtn').addEventListener('click', findRoute);
document.getElementById('sosBtn').addEventListener('click', sendSOS);
document.getElementById('assistantAskBtn').addEventListener('click', askAssistant);

document.getElementById('darkModeBtn').addEventListener('click', () => {
  document.documentElement.classList.toggle('dark-mode');
  if (document.documentElement.classList.contains('dark-mode')) {
    document.body.style.background = '#121a2a';
    showToast('Dark mode enabled');
  } else {
    document.body.style.background = '';
    showToast('Dark mode disabled');
  }
});

document.getElementById('panicModeBtn').addEventListener('click', () => {
  document.documentElement.classList.toggle('panic-mode');
  const active = document.documentElement.classList.contains('panic-mode');
  showToast(active ? 'Panic mode enabled' : 'Panic mode disabled', active ? 'error' : 'success');
});

document.getElementById('adminModeBtn').addEventListener('click', () => {
  setAdminMode(!isAdminMode);
});

document.querySelectorAll('[data-chat]').forEach((button) => {
  button.addEventListener('click', () => {
    const kind = button.dataset.chat;
    const input = document.getElementById(`${kind}Input`);
    const text = input.value.trim();
    if (!text) return;
    socket.emit('chatMessage', { kind, text, location: userLocation });
    input.value = '';
  });
});

socket.on('chatMessage', ({ kind, message }) => appendChat(kind, message));

socket.on('incidentReported', (incident) => {
  L.marker([incident.lat, incident.lon]).addTo(reportLayer).bindPopup(`Incident: ${incident.note}`);
});

socket.on('sosAlert', (alertInfo) => {
  let popupText = `SOS alert @ ${new Date(alertInfo.time).toLocaleTimeString()}`;
  popupText += `<br><small>${alertInfo.callStatus || 'call state unknown'}</small>`;

  if (isAdminMode) {
    popupText += `<br><button class='call-trigger-btn'>Trigger safeguard call</button>`;
  }

  const marker = L.circleMarker([alertInfo.lat, alertInfo.lon], { color: 'red', radius: 9 })
    .addTo(sosLayer)
    .bindPopup(popupText);

  marker.on('popupopen', () => {
    const btn = document.querySelector('.call-trigger-btn');
    if (btn) {
      btn.addEventListener('click', async () => {
        try {
          const response = await fetch('/api/sos/call', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'mapPopup' }) });
          const json = await response.json();
          setStatus(json.message || 'Call triggered internally.');
        } catch (e) {
          setStatus('Failed to trigger internal call.', true);
        }
      });
    }
  });
});
