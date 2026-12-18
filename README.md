# WEBSTUDIO AI

WEBSTUDIO AI is a full-stack web application for generating and managing website project drafts with AI assistance. It includes a secure custom backend, a PostgreSQL database, and a premium Next.js dashboard.

## Features
- Secure authentication (register/login with JWT, hashed passwords)
- Project workspace (create, list, update, delete website projects)
- AI generation endpoint with pluggable provider system
- Built-in free local template AI provider (no API key required)
- Optional external AI providers (OpenAI-compatible) via server-side env config
- Rate limiting, validation, and centralized error handling
- Ready for Vercel (frontend) and Node hosting platforms (backend)

## Stack
- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript, PostgreSQL
- Database access: `pg` driver with SQL migrations (Prisma schema is included for tooling/compatibility)

## Project structure
```
webstudio-ai/
  backend/    # Express API
  frontend/   # Next.js dashboard
```

## Quick start (local)
### 1) Database
Start PostgreSQL and create a database named `webstudio_ai`.

### 2) Backend
```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```
Backend runs on `http://localhost:4000`.

### 3) Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Frontend runs on `http://localhost:3000`.

## Environment variables
See `backend/.env.example` and `frontend/.env.example`.

## AI providers
- `local` (default): free built-in generator, no API key needed.
- `openai` (optional): set `AI_PROVIDER=openai` and `OPENAI_API_KEY` on the server.

When a selected provider is not configured, the API returns a clear configuration error.

## Deployment
- Frontend: deploy `frontend/` to Vercel. Set `NEXT_PUBLIC_API_URL` to your backend URL.
- Backend: deploy `backend/` to a Node-compatible host (Render/Railway/Fly). Set all backend env vars and run `npm run build` + `npm run start`.

## License
MIT
