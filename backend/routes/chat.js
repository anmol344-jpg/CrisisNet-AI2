const express = require('express');
const chatService = require('../services/chatService');

const router = express.Router();

router.get('/', async (req, res) => {
  const messages = await chatService.getHistory();
  res.json({ messages });
});

router.post('/', async (req, res) => {
  const { user, text, kind } = req.body;
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Chat text is required.' });
  }

  const message = await chatService.saveMessage({ user: user || 'anonymous', text: text.trim(), kind: kind || 'global', time: Date.now() });
  res.status(201).json({ ok: true, message });
});

router.post('/assistant', async (req, res) => {
  const { question } = req.body;
  const responseText = `Emergency guidance (demo): ${question}. Prioritize safety, call local authorities, share your live location, and stay with trusted groups.`;

  await chatService.saveMessage({ user: 'assistant', text: responseText, kind: 'assistant', time: Date.now() });

  res.json({ response: responseText });
});

module.exports = router;
