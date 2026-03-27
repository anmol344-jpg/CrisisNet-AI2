const express = require('express');
const router = express.Router();
const incidentService = require('../services/incidentService');

router.post('/', async (req, res) => {
  const incident = await incidentService.reportIncident(req.body);
  res.status(201).json({ ok: true, incident });
});

router.get('/', async (req, res) => {
  const incidents = await incidentService.listIncidents();
  res.json({ incidents });
});

module.exports = router;
