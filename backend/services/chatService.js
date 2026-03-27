const storage = require('./storageService');

async function saveMessage(message) {
  return storage.addChat(message);
}

async function getHistory() {
  return storage.getChats();
}

module.exports = { saveMessage, getHistory };
