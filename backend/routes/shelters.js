const express = require('express');

const router = express.Router();

router.post('/', (req, res) => {
  const { lat, lon } = req.body;
  const shelters = [
    { name: 'City General Hospital', type: 'Hospital', lat: lat + 0.014, lon: lon + 0.009 },
    { name: 'Central Police Station', type: 'Police', lat: lat - 0.011, lon: lon + 0.015 },
    { name: 'Lifeline Medical Store', type: 'Medical Store', lat: lat + 0.01, lon: lon - 0.013 },
  ];

  res.json({ shelters });
});

module.exports = router;
