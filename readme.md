# Arcade API

The Hono HTTP and WebSocket API for my Project 4 arcade (Diamant / Incan Gold). It stores users, sessions and games in MongoDB, owns the live state of every room, and enforces the game rules using `@avertjanova/arcade-core`.

- Live API: `TODO: your Render API URL`
- Frontend: `arcade` SvelteKit repo
- Game rules package: `@avertjanova/arcade-core`

## Run it locally

1. Install dependencies: `npm install`
2. Create a `.env` file in the project root (gitignored):

   ```
   MONGODB_URI=<your MongoDB connection string>
   TICKET_SECRET=<any long random string>
   PORT=3000
   ```

3. Start it: `npm run dev` (restarts on changes) or `npm start`.
4. The API listens on http://localhost:3000, with WebSockets at `ws://localhost:3000/ws`.

Then start the frontend from its own repo (see its README).

## Deployment (Render)

- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `MONGODB_URI` and `TICKET_SECRET`. Render sets `PORT`.
- In MongoDB Atlas, allow Render's connections under Network Access.

No secrets are committed. Render's free tier sleeps after inactivity.

## Authentication

- Password login creates a session in the `sessions` collection and returns a `sessionId`. The frontend stores it in an `httpOnly` cookie.
- **GitHub login:** the frontend server completes the OAuth flow (state check and code exchange) and sends the resulting access token to `POST /api/user/github-login`. The API asks GitHub for the user's emails with that token, picks the primary verified email, finds or creates the user with that email as the username, and creates a session exactly as password login does. See the frontend README for the full flow and the same-email decision.
- **Socket tickets:** `POST /api/user/ticket` checks the session cookie and returns a signed ticket that expires after 30 seconds. The browser sends it as the first WebSocket message, so a socket knows which user it belongs to.

## User endpoints

| Method | Path                     | What it does                                          |
| ------ | ------------------------ | ----------------------------------------------------- |
| POST   | `/api/user`              | Create a password user                                |
| POST   | `/api/user/login`        | Password login, returns `sessionId`                   |
| POST   | `/api/user/github-login` | Login with a GitHub access token, returns `sessionId` |
| POST   | `/api/user/logout`       | Ends the session                                      |
| GET    | `/api/user/me`           | Returns the logged-in username                        |
| POST   | `/api/user/ticket`       | Returns a short-lived socket ticket                   |

A user created through GitHub has no password, and password login rejects them with the normal invalid username or password response.
