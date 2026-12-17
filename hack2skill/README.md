# SkillSwap

A MERN skill-exchange MVP: members publish skills they can teach and want to learn, discover public profiles, create swap requests, manage their lifecycle, and leave feedback after a completed exchange.

## Stack

React + Vite, React Router, Axios, Node.js, Express, MongoDB/Mongoose, JWT, and bcryptjs.

## Setup

1. Copy `.env.example` to `server/.env` and set `MONGODB_URI` and a long `JWT_SECRET`.
2. Optionally copy `client/.env.example` to `client/.env`.
3. Install and run:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

The API runs at `http://localhost:5000`; the client runs at Vite's displayed URL (normally `http://localhost:5173`).

## Seed development data

With MongoDB running and `server/.env` configured:

```bash
npm run seed
```

Test accounts use password `SkillSwap123`: `bhargav@example.com`, `marc@example.com`, and `alex@example.com`.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/users` supports `search`, `availability`, `page`, and `limit`
- Profile, offered/required skills, and availability CRUD live under `/api/users/:id/...`
- `/api/swaps` creates and lists requests; transition endpoints are `/accept`, `/reject`, `/cancel`, and `/complete`
- `POST /api/swaps/:id/rating` records one participant review per completed request
- Admin foundation: `/api/admin/users`, `/api/admin/users/:id/ban`, `/api/admin/swaps`

## Data model

`User` relates to reusable `Skill` records through `UserSkillOffered` and `UserSkillRequired`; `Availability` is separate. `SwapRequest` links two users and two skills. `Rating` links the completed request, author, and recipient. Backend authorization enforces ownership, public visibility, valid request state transitions, and rating eligibility.

## Notes

The profile editor covers public visibility and skill management; the server also exposes full availability CRUD. Profile photos are URL fields, ready to connect to a storage provider later.

## Video sessions

Accepted swap participants can start a live session directly inside SkillSwap using the Jitsi Meet External API. The first authorized participant to join receives a securely generated room name that is saved against that swap; the other participant is returned to the same room. The room endpoint only permits the two swap participants while the request is `ACCEPTED`.

No audio, video, recordings, or external Jitsi accounts are stored by this application. The public Jitsi host defaults to `meet.jit.si`; set `VITE_JITSI_DOMAIN` (and optionally `JITSI_DOMAIN` on the server) to point to a future self-hosted/JaaS deployment.
