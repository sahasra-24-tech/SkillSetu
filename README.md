# SkillSetu

SkillSetu is an Academia-Industry Collaboration Portal for Smart India Hackathon 2026, Problem Statement SIH26044 (Smart Automation). It connects student skill evidence, learning gaps, recruiter matching, and college placement intelligence in one workflow.

## Stack

- **Client:** React + Vite, React Router, Framer Motion, Recharts, Axios, lucide-react
- **Server:** Node.js, Express, Mongoose, JWT, bcryptjs, express-validator, Multer, Socket.io, compromise
- **Database:** MongoDB

## Run locally

Prerequisites: Node.js 20+, npm, and MongoDB running locally or a MongoDB Atlas connection.

```bash
cp .env.example .env
npm install
npm --prefix server install
npm --prefix client install
npm run seed
npm run dev
```

On Windows PowerShell, copy the env file with `Copy-Item .env.example .env`.

The web app runs at `http://localhost:5173`; the API health check is `http://localhost:5000/api/health`.

Demo accounts after seeding all use password `demo123`:

- Student: `student@skillsetu.demo`
- College/TPO: `tpo@skillsetu.demo`
- Recruiter: `recruiter@skillsetu.demo`

## Core flows

- Role-based signup/login with JWT and bcrypt password hashing.
- Student profile extraction from pasted resume/certificate text using keyword NLP, proficiency scoring, XP, badges, skill signal, opportunity matching, and applications.
- Recruiter opportunity publishing and candidate ranking using weighted skill proficiency, location, and domain scoring.
- College analytics with placement funnel data and curriculum gap aggregation from recruiter feedback.
- Socket.io notification events for application and feedback updates.
- Credential verification hash endpoint for tamper-evident certificate codes.
- Responsive, dark-mode SaaS interface with landing page, animated transitions, charts, skill progress, pipeline, and empty/loading-safe states.

## API overview

All protected endpoints use `Authorization: Bearer <jwt>`.

- `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/PUT /api/profile`, `POST /api/profile/extract`
- `GET/POST /api/opportunities`, `GET /api/opportunities/:id/candidates`
- `GET/POST /api/applications`, `PATCH /api/applications/:id`
- `GET /api/analytics`, `GET /api/notifications`, `POST /api/feedback`
- `POST /api/credentials/hash`

## Structure

`client/` contains the Vite UI, contexts, API service, responsive component/page shell, role dashboards, and visual system. `server/` contains Mongoose models, middleware, auth, matching/extraction utilities, seed data, REST routes/controllers in the runnable API entry point, and Socket.io setup.

## Environment

The root `.env.example` contains `MONGO_URI`, `JWT_SECRET`, `PORT`, and `CLIENT_URL`. The client can optionally use `client/.env` with `VITE_API_URL` when the API is hosted elsewhere.

## Production notes

Set a strong `JWT_SECRET`, use MongoDB Atlas or a secured MongoDB deployment, place uploads on object storage, configure an allowlisted `CLIENT_URL`, and add a reverse proxy/TLS layer before deployment. Run `npm --prefix client run build` for the static client bundle and `npm --prefix server start` for the API.
