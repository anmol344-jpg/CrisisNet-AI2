const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const crisisRoutes = require('./routes/crisis');
const shelterRoutes = require('./routes/shelters');
const chatRoutes = require('./routes/chat');
const storageService = require('./services/storageService');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const incidents = [];

app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.use('/api/crisis', crisisRoutes);
app.use('/api/shelters', shelterRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/incidents', require('./routes/incidents'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/sos', require('./routes/sos'));

app.post('/api/chat-assistant', (req, res) => {
  const { question } = req.body;
  res.json({ response: `AI assistant demo response: ${question}. Head to the nearest verified shelter and avoid low-lying zones.` });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.post('/api/weather', (req, res) => {
  res.json({
    condition: 'Cloudy with intermittent rain',
    rainfall: '12 mm/hr',
    wind: '34 km/h',
    alert: 'Orange advisory: possible flooding in low zones',
  });
});

app.post('/api/sos/call', (req, res) => {
  // Backend performs call dispatch in a real system (placeholder)
  const internalPhone = '8381871487';
  const callRequest = {
    to: internalPhone,
    at: Date.now(),
    note: 'SOS call triggered',
    source: req.body.source || 'app',
  };

  // Here add real telephony integration, e.g., Twilio API call.
  console.log('Triggering external call to', callRequest.to);

  res.json({ ok: true, message: 'SOS call trigger recorded, phone number is not exposed.' });
});

io.on('connection', (socket) => {
  socket.on('joinRegional', (location) => {
    if (!location) return;
    const key = `${location.lat.toFixed(1)}:${location.lon.toFixed(1)}`;
    socket.join(`region:${key}`);
    socket.data.region = `region:${key}`;
  });

  socket.on('chatMessage', ({ kind, text }) => {
    const message = {
      user: `user-${socket.id.slice(0, 5)}`,
      text,
      time: Date.now(),
      kind: kind || 'global',
    };

    storageService.addChat(message);

    if (kind === 'regional' && socket.data.region) {
      io.to(socket.data.region).emit('chatMessage', { kind, message });
      return;
    }

    io.emit('chatMessage', { kind: 'global', message });
  });

  incidents.forEach((incident) => socket.emit('incidentReported', incident));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`CrisisNet AI server running on http://localhost:${PORT}`);
});
