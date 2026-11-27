# Installation & Deployment Guide

## Prerequisites
- **Python 3.11+** (tested on Python 3.15)
- **Node.js 20+** and **npm 10+**
- **Git**

## 1. Local Development Setup

```bash
git clone https://github.com/SHUBHAM13-BIT/Cyber-Sentinal-X.git
cd Cyber-Sentinal-X
cp .env.example .env
```

### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## 2. Running Automated Tests
```bash
# Backend tests
backend/.venv/Scripts/pytest backend/tests -v

# Frontend tests & production build
cd frontend
npm test
npm run build
```

## 3. Deploying to Render
This repository includes a `render.yaml` Blueprint:
1. Push the repository to GitHub.
2. In Render Dashboard, select **New -> Blueprint** and connect `SHUBHAM13-BIT/Cyber-Sentinal-X`.
3. Render provisions:
   - `cyber-sentinel-x-db` (PostgreSQL)
   - `cyber-sentinel-x-api` (FastAPI Web Service)
   - `cyber-sentinel-x-web` (Static React/Vite Site)
4. Set `CORS_ORIGINS` on `cyber-sentinel-x-api` to your Render static site URL and optional AI/Threat Intel keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, etc.) in Render's Environment tab.
