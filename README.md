# SafeRoute AI

**Predict the Risk. Navigate Safer. Protect Every Journey.**  
*IIT Madras Road Safety Hackathon — Theme: Safer Speeds on Rural Roads and Highways*

SafeRoute AI is a multi-vehicle, risk-aware navigation and road-safety intelligence platform. It combines a conditional ML accident-severity prior, OpenStreetMap road geometry, live Open-Meteo weather, verified community hazard reports, and vehicle-specific compatibility rules across a shared FastAPI backend, an Expo React Native mobile app, and a Next.js web & authority dashboard.

---

## 1. Repository Structure

```text
Rural Road Safety/
├── ml/          # Dataset validation, preprocessing, XGBoost/RF/DT training, SHAP, artifacts
├── backend/     # FastAPI, SQLAlchemy/PostGIS, Alembic migrations, Risk Engine, OSRM/Open-Meteo
├── mobile/      # React Native + Expo + TypeScript + Expo Router (Android-first)
└── web/         # Next.js App Router + TypeScript + Tailwind + MapLibre GL JS + Recharts
```

---

## 2. Prerequisites
- **Python 3.13+**
- **Node.js 20+** (`npm`)
- **Docker** (optional, for PostgreSQL + PostGIS 16-3.4; SQLite fallback is included for local dev)
- **Android Studio / Expo Go** (for physical-device or emulator mobile testing)

---

## 3. Setup & Startup Sequence

### A. Database (PostgreSQL + PostGIS via Docker)
```bash
cd backend
docker compose up -d
```
Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL=postgresql://saferoute:saferoute@localhost:5432/saferoute` (or keep SQLite for local dev).

### B. Backend & ML Inference Service
```bash
cd backend
..\ml\.venv\Scripts\python.exe -m alembic upgrade head
..\ml\.venv\Scripts\python.exe scripts\ingest_osm_corridor.py
..\ml\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```
API docs available at `http://localhost:8000/docs`.

### C. Web Application (Next.js)
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:3000`.

### D. Mobile Application (Expo)
```bash
cd mobile
npm install
npx expo start --android
```

---

## 4. Testing Commands
- **Backend (`pytest`):**
  ```bash
  cd backend
  ..\ml\.venv\Scripts\pytest.exe -v
  ```
- **Web (`next build`):**
  ```bash
  cd web
  npm run build
  ```
- **Mobile (`tsc`):**
  ```bash
  cd mobile
  npx tsc --noEmit
  ```
