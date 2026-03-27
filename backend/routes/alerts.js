const express = require('express');
const router = express.Router();
const alertService = require('../services/alertService');

router.get('/', async (req, res) => {
  const alerts = await alertService.getAlerts();
  res.json({ alerts });
});

router.post('/', async (req, res) => {
  const alert = await alertService.addAlert(req.body);
  res.status(201).json({ ok: true, alert });
});

module.exports = router;
