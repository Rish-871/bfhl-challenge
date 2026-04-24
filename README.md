# SRM Full Stack Challenge — BFHL

## Project Structure
```
bfhl/
├── api/          # Express.js REST API
│   ├── index.js
│   ├── package.json
│   └── render.yaml
└── frontend/     # Static HTML frontend
    ├── index.html
    └── vercel.json
```

## Running Locally

### API
```bash
cd api
npm install
npm start
# Runs on http://localhost:3000
# Test: POST http://localhost:3000/bfhl
```

### Frontend
Open `frontend/index.html` in a browser directly, or serve it:
```bash
cd frontend
npx serve .
```

## Deploying

### API → Render (free)
1. Push to GitHub
2. Go to https://render.com → New Web Service
3. Connect your repo, select `api/` as root
4. Build: `npm install` | Start: `node index.js`

### Frontend → Vercel (free)
1. Go to https://vercel.com → New Project
2. Connect your repo, select `frontend/` as root
3. Deploy — no build command needed

## Testing the API
```bash
curl -X POST https://your-api.onrender.com/bfhl \
  -H "Content-Type: application/json" \
  -d '{"data": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X", "hello"]}'
```
