const express = require('express');

const router = express.Router();

router.post('/', (req, res) => {
  const {
    lat,
    lon,
    conflictProximityKm = 20,
    civilianDensity = 800,
    infrastructureDamage = 0.3,
    shelterCount = 3,
  } = req.body;

  // Derive a normalized threat score from 0..100, weighted for civilian protection
  const conflictFactor = Math.max(0, Math.min(1, (30 - conflictProximityKm) / 30));
  const densityFactor = Math.max(0, Math.min(1, civilianDensity / 5000));
  const damageFactor = Math.max(0, Math.min(1, infrastructureDamage));
  const shelterFactor = Math.max(0, Math.min(1, 1 - shelterCount / 10));

  const score = Math.round(
    100 * (0.35 * conflictFactor + 0.30 * densityFactor + 0.25 * damageFactor + 0.10 * shelterFactor)
  );

  let riskLevel;
  if (score >= 75) riskLevel = 'Severe';
  else if (score >= 50) riskLevel = 'High';
  else if (score >= 30) riskLevel = 'Moderate';
  else riskLevel = 'Elevated';

  const advice = [];
  if (riskLevel === 'Severe' || riskLevel === 'High') {
    advice.push('Move to the nearest verified shelter or safe zone immediately.');
    advice.push('Avoid travel near conflict lines and stay indoors unless evacuation is ordered.');
  }
  if (conflictFactor > 0.5) {
    advice.push('Conflict proximity is high; do not approach active combat areas.');
  }
  if (densityFactor > 0.6) {
    advice.push('High civilian density area, minimize exposure and follow authorities instructions.');
  }
  if (damageFactor > 0.5) {
    advice.push('Infrastructure damage is significant. Expect power/water disruptions.');
  }
  if (shelterCount < 2) {
    advice.push('Shelter options are limited. Coordinate with community aid groups for safe assembly points.');
  }
  if (advice.length === 0) {
    advice.push('Maintain situational awareness, monitor official emergency broadcasts, and prepare evacuation pack.');
  }

  const zoneRadius = Math.round(900 + score * 30);
  const color = score >= 75 ? 'darkred' : score >= 50 ? 'red' : score >= 30 ? 'orange' : 'gold';

  res.json({
    lat,
    lon,
    score,
    riskLevel,
    advice,
    zoneRadius,
    color,
  });
});

module.exports = router;
