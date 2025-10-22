# mobile-de-monitor — Deploy on Render / Railway

This project contains two services: backend (FastAPI) and frontend (React/Vite). A docker-compose is provided to run both locally or as separate services on Render / Railway.

## Quick overview
- Backend: listens on port 8000 and exposes `/check?url=...`
- Frontend: static app served on port 3000 (calls backend)

## Deploy to Render (example)
1. Push this repository to GitHub.
2. Create two services on Render:
   - Backend: Connect repo, build using Dockerfile in `backend/` and publish port 8000.
   - Frontend: Connect repo, build using Dockerfile in `frontend/` and publish port 3000.
3. Set a CORS-friendly policy (the backend already allows all origins).

## docker-compose (local)
Run `docker-compose up --build`

The docker-compose ships both services; frontend will be available on http://localhost:3000 and backend on http://localhost:8000
