# Mini Signage

A small cloud-managed digital signage system: upload images and videos, build playlists, schedule them by time of day, and push changes to screens in real time.

- **Portal** (`/`): React + TypeScript. Upload media, build playlists, set time windows such as "Lunch menu, 11:00–14:00".
- **API**: Node.js + Express + MongoDB (Mongoose), with file uploads handled by multer.
- **Player** (`/player`): a fullscreen page for any browser or a Raspberry Pi. Socket.IO tells it to reload when content changes or when the active schedule changes.

## How scheduling works

- A playlist with a **From/To** window plays only inside it. Windows can cross midnight (`22:00–06:00`).
- A playlist with **no times** is an always-on fallback.
- Scheduled playlists win over fallbacks. If several match, the oldest one wins.
- The server checks the schedule every 15 s and pushes `content-updated` when the active playlist changes. Screens switch at 11:00 with no reload.
- Times use the **server's** clock and time zone.

## Run it locally

Requires Node 20+ and MongoDB (or Docker).

```bash
docker compose up -d                  # MongoDB on :27017

cd server && npm install && npm run dev   # API on :4000
cd client && npm install && npm run dev   # portal on :5173 (proxies to the API)
```

Open http://localhost:5173 for the portal and http://localhost:5173/player for a screen.

Production (one port): `cd client && npm run build`, then `cd server && npm start`. The API serves the built app at http://localhost:4000 and http://localhost:4000/player.

Env vars (server): `PORT` (default `4000`), `MONGO_URL` (default `mongodb://127.0.0.1:27017/signage`).

## Raspberry Pi kiosk

```bash
chromium-browser --kiosk --autoplay-policy=no-user-gesture-required http://<server>:4000/player
```

## Tests

```bash
cd server && npm test        # schedule logic
cd server && npm run typecheck
cd client && npm run build   # typecheck + build
```

## API

| Method | Path | |
|---|---|---|
| GET/POST | `/api/media` | list / upload (`multipart`, field `file`, image or video, 200 MB max) |
| DELETE | `/api/media/:id` | also removes the item from playlists |
| GET/POST | `/api/playlists` | `{ name, items: [{ media, duration }], start?, end? }` |
| DELETE | `/api/playlists/:id` | |
| GET | `/api/current` | the playlist a screen should show now |

## Not included (yet)

Authentication, multiple screens or groups, editing a playlist in place (delete it and create it again), day-of-week schedules, and cloud storage for uploads (files are saved to `server/uploads/`).
