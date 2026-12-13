# JobTrack

JobTrack is a personal job application tracker built with React, Express and MongoDB Atlas. Sign up, record an application and follow its progress from the first submission to an interview, offer or rejection.

## Features

- Register, sign in, stay signed in across refreshes and log out.
- Add, view, edit and delete applications on a private dashboard.
- Save a company, job role, application date, salary, location, status and notes. Salary accepts text so ranges and currencies are preserved.
- See totals for all applications, interviews, offers and rejections. Each counter reflects the current status of saved records.
- Search company names, roles, locations and notes. Filter by status or sort by date, company or role. Summary counts stay global while the list is filtered.
- Get feedback for invalid input, loading, empty results and service errors.

## Architecture

React Router guards the dashboard and restores the session through `GET /api/auth/me`. During development Vite forwards `/api` requests to Express on port 5000. Express uses Mongoose to access Atlas and starts listening only after a successful database ping and model initialization.

| Area | Implementation |
| --- | --- |
| Frontend | React 19, React Router, Vite and CSS |
| Backend | Node.js, Express 5 and Mongoose |
| Identity | bcryptjs with cost 12, signed HS256 JWTs and an HttpOnly, SameSite=Strict cookie |
| Data | MongoDB Atlas with a unique email index and a compound owner/date index |

The server derives ownership from the verified token. Reads, updates and deletes match both the job ID and the user ID, returning 404 for inaccessible records. The client cannot supply an owner. Dates use YYYY-MM-DD so a time-zone conversion cannot shift the application day.

Standard sessions expire within eight hours. Remember me sets a persistent seven-day cookie. Logout clears the cookie and increments the account's session version, invalidating outstanding tokens on all devices.

## Project structure

```text
backend/
  server.js          Express startup, request checks and database connection
  auth.js            Registration, login, session verification and logout
  jobs.js            Job validation and owner-scoped REST handlers
  models.js          User and Job schemas
  test/api.test.js   Live integration test
  .env.example       Local configuration template
frontend/
  src/
    App.jsx          Routes and session bootstrap
    api.js           Same-origin API client
    useAuthForm.js   Shared form submission logic
    Summary.jsx      Dashboard totals
    pages/           Landing, login, signup and dashboard views
  vite.config.js     React build and API proxy
```

## Run locally

Use Node.js 22.18 or a compatible newer LTS version, npm and an Atlas database user with read/write access to the application database. Allow your outbound IP in the Atlas project's IP access list. Temporary entries expire, and the address your network uses can change.

### 1. Configure the API

From the repository root in PowerShell, run

```powershell
cd backend
npm ci
if (!(Test-Path .env)) {
  Copy-Item .env.example .env
  node -e "const fs=require('node:fs');const key=require('node:crypto').randomBytes(48).toString('hex');fs.writeFileSync('.env',fs.readFileSync('.env','utf8').replace('JWT_SECRET=','JWT_SECRET='+key))"
}
```

Edit `backend/.env` locally. Keep credentials out of version control.

| Variable | Value |
| --- | --- |
| `MONGO_URI` | Atlas driver URI with percent-encoded credentials. If the URI omits the database name, the app uses `jobtrack`. |
| `JWT_SECRET` | Private random signing key of at least 32 characters. The command above creates one for a new environment. |
| `PORT` | Defaults to 5000. Update the Vite proxy target if you change it. |

Run `npm run dev` for automatic restarts or `npm start` for a single process. Check [the API root](http://localhost:5000/) for the welcome response.

### 2. Start the frontend

In another terminal at the repository root, run

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). Create an account and select **Add application**. Company, role and date are required. The supported statuses are Applied, Interviewing, Offered and Rejected.

## API

Use JSON bodies and include the `X-JobTrack: 1` header for writes. Keep the session cookie returned by registration or login. The API does not enable cross-origin access.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Welcome response |
| POST | `/api/auth/register` | Create an account with name, email and password |
| POST | `/api/auth/login` | Sign in with email, password and optional boolean remember |
| GET | `/api/auth/me` | Return the signed-in profile |
| POST | `/api/auth/logout` | Revoke all sessions for the account |
| GET | `/api/jobs` | List the signed-in user's applications |
| POST | `/api/jobs` | Create a job with company, role, applicationDate and optional salary, location, status and notes |
| GET | `/api/jobs/:id` | Read one application |
| PATCH | `/api/jobs/:id` | Update selected fields |
| DELETE | `/api/jobs/:id` | Delete an application |

## Verification

With the API running, execute these commands from the repository root.

```powershell
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The integration test writes to the configured database. Use a development cluster or database. It creates two random accounts, checks validation, password hashing, token rejection, logout, cross-user isolation and CRUD, reads records directly through Mongoose and removes its own data during teardown.

## Deployment and future improvements

For deployment, serve the Vite build and proxy `/api` under the same HTTPS origin. Set `NODE_ENV=production` for Secure cookies and configure SPA fallback routing. Keep secrets on the server.

Future improvements include login rate limiting, password recovery, automated browser tests and server-side pagination for larger histories.
