const express = require('express');
const router = express.Router();
const sosService = require('../services/sosService');

router.post('/', async (req, res) => {
  const sos = await sosService.recordSOS(req.body);
  res.status(201).json({ ok: true, sos: { ...sos, internal_phone: undefined } });
});

router.post('/call', async (req, res) => {
  const result = await sosService.triggerCall(req.body.id, req.body.source || 'app');
  res.json({ ok: true, message: 'SOS call triggered server-side.', data: result });
});

module.exports = router;
