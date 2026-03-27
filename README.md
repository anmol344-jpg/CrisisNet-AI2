# CrisisNet-AI

Hackathon-ready disaster response app with:
- Leaflet-based live map and location marker
- AI crisis risk analysis panel
- Shelter lookup and evacuation routing
- Weather snapshot panel
- Regional/global chat over Socket.IO
- SOS alert broadcast and crowd incident reporting
- AI emergency assistant prompt

## Project Structure

```
CrisisNetAI/
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── assets/
├── backend/
│   ├── server.js
│   ├── routes/
│   │   ├── shelters.js
│   │   ├── crisis.js
│   │   └── chat.js
│   └── data/
├── package.json
└── README.md
```

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

## API Snapshot

- `POST /api/crisis`
- `POST /api/shelters`
- `POST /api/weather`
- `POST /api/report`
- `POST /api/sos`
- `POST /api/chat-assistant`

> Note: AI/Gemini and OpenWeather are currently mocked with demo responses for fast hackathon setup.
