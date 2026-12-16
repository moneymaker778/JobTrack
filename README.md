# JobTrack — Job Application Tracker

**[Live Demo ↗](https://jobtrack-z9u8.onrender.com)** · [Screenshots](#screenshots) · [Local setup](#local-installation) · [Tests](#testing)

JobTrack is a full-stack MERN application for managing a job search. Each user has a private workspace to save postings, track applications from assessment to offer, and see which interviews are coming up.

> **First visit taking a while?** [Render’s free tier](https://render.com/docs/free) puts the service to sleep after 15 minutes of inactivity. The first request can take about a minute while the service starts again.

## Features

- **Application tracking** — Create, review, edit and delete records across six stages, from Saved to Offer Received or Rejected.
- **Search and filtering** — Find a company or role, filter by stage and sort by application date, company or role.
- **Interview planning** — Keep upcoming dates, job descriptions, posting links, salary expectations and personal notes together.
- **Dashboard** — Review recent applications, status distribution, six months of activity and the percentage of submitted applications that received offers.
- **Private accounts** — Register, sign in, restore a session after refresh and sign out across devices.

## Technology stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, responsive CSS |
| API | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Security | bcryptjs, JSON Web Tokens, Helmet, CORS, express-rate-limit |
| Testing | Node.js test runner, mongodb-memory-server-core, Playwright |
| Hosting | Render |

## Screenshots

These screenshots come from a Chrome test with temporary data.

![Dashboard with status distribution, activity and interview schedule](docs/dashboard.png)

[Mobile applications list](docs/mobile.png)

## System architecture

On Render, Express serves the React build and REST API from the same origin. During development, Vite forwards requests under `/api` to Express.

~~~text
React client  →  Express API  →  Mongoose  →  MongoDB Atlas
~~~

React 19 and React Router load the current profile from Express 5. The browser sends an HttpOnly session cookie with API calls. Express checks identity and scopes every job query to its owner. Mongoose connects to MongoDB Atlas and initializes the unique email and owner/date indexes before accepting traffic. The dashboard computes metrics from the signed-in user's complete list, independently of search and pagination.

| Path | Responsibility |
| --- | --- |
| backend/server.js | Environment loading, security headers, throttling, startup, health and shutdown |
| backend/auth.js | Validation, registration, login, session verification and logout |
| backend/models.js and jobs.js | Schemas, field allowlist and owner-scoped operations |
| backend/test | Isolated MongoDB runner, API tests and Playwright workflow |
| backend/demo.js | Loopback preview with an ephemeral database |
| frontend/src/App.jsx and api.js | Protected routing, session restoration and Fetch client |
| frontend/src/pages | Landing, account forms and private workspace |
| frontend/src/tracking.js and Summary.jsx | Status normalization, calculations and charts |

## Local installation

Install Git, Node.js 22.18 or a compatible newer LTS, and npm. In PowerShell, clone the project or skip the first two commands if you already have the repository open at its root.

~~~powershell
git clone https://github.com/moneymaker778/JobTrack.git
cd JobTrack
npm run setup
npm run build
~~~

### Temporary demo

~~~powershell
npm --prefix backend run demo
~~~

Open [the local preview](http://127.0.0.1:5120) and create a test account. This command uses the compiled frontend and a separate temporary MongoDB process. It ignores Atlas credentials. The first run downloads a MongoDB binary (about 882 MB on the tested Windows machine). Stop with Ctrl+C. Demo data is discarded. Rebuild after frontend changes.

### Persistent development with Atlas

Use an Atlas database user scoped to the application database. Allow the outbound IP for your machine in the Atlas project. Avoid opening access to the internet. Temporary entries expire and networks can use different outgoing addresses for different connections.

~~~powershell
if (!(Test-Path backend/.env)) {
  Copy-Item backend/.env.example backend/.env
  node -e "const fs=require('node:fs');const key=require('node:crypto').randomBytes(48).toString('hex');const p='backend/.env';fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('JWT_SECRET=','JWT_SECRET='+key))"
}
~~~

Edit backend/.env locally. Keep secrets out of Git and out of the frontend build.

| Variable | Configuration |
| --- | --- |
| MONGO_URI | Atlas driver URI with percent-encoded credentials and optional database name. The fallback database is jobtrack. |
| JWT_SECRET | Random private signing key of at least 32 characters. Use a separate production value. |
| PORT | Defaults to 5000. Match the Vite proxy target if changed. |
| NODE_ENV | development locally, production for HTTPS deployment |
| CLIENT_URL | One exact client origin without trailing slash. Defaults to http://localhost:5173 in development. Leave unset for same-origin production. |
| TRUST_PROXY | Set to 1 only behind exactly one trusted proxy that replaces forwarded headers. Otherwise leave at 0. |
| VITE_API_URL | Optional frontend/.env value. Defaults to /api. Use a same-site API and include /api if specifying an absolute URL. |

Start the two processes in separate terminals.

~~~powershell
npm --prefix backend run dev
~~~

~~~powershell
npm --prefix frontend run dev
~~~

Open [JobTrack](http://localhost:5173) and check [database health](http://localhost:5000/api/health). Health returns 200 after a successful database ping or 503 when unavailable. The API does not listen if initial connection attempts fail. Check the cluster status, DNS, individual host connectivity on TCP 27017 and outbound IP before retrying. Keep TLS verification enabled.

## Data and reporting

A user has a name, normalized unique email, bcrypt hash, session version and timestamps. A job has an immutable owner, company, role, applicationDate, status, location, employmentType, description, postingUrl, salary, interviewDate, notes and timestamps. Only company, role and application date are required for creation. Dates use YYYY-MM-DD. Salary is text to retain currency and ranges.

Stages are Saved, Applied, Assessment, Interview, Offer Received and Rejected. The client displays legacy Interviewing and Offered records as Interview and Offer Received. No migration is required.

- Total applications excludes Saved. Applied counts records currently at that stage.
- Offer rate divides current offers by all submitted applications. An empty denominator displays a dash.
- Status bars include saved jobs. Activity counts submissions by application date in the current and previous five calendar months.
- Upcoming interviews count active submissions dated today or later. The first three are shown in date order.
- The dashboard shows five records per page and Applications shows ten. Search includes company, role, notes and location. Filtering and pagination run in the browser.

## Authentication and security

New passwords require letters and numbers, at least ten characters and at most 72 UTF-8 bytes. bcrypt uses cost 12. Existing users retain their login compatibility. HS256 tokens expire after eight hours or seven days with Remember me. The server verifies issuer, algorithm, expiry, subject and account session version. Logout clears the cookie and invalidates all sessions for that account.

Use JSON and the **X-JobTrack** header with value **1** for writes. The custom header, restricted CORS and SameSite=Strict cookie protect browser writes. Production adds Secure. The cookie is HttpOnly and scoped to /api. Login and registration share a per-IP limit of 20 failed attempts per 15 minutes per process. JSON bodies are limited to 32 KB.

Helmet sets security headers. The API accepts only approved job fields and derives ownership from the authenticated session. Reads, updates and deletes for individual applications match both the record ID and the owner ID.

## REST API

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/health | Database readiness |
| POST | /api/auth/register | Name, email and password → profile and cookie (201) |
| POST | /api/auth/login | Email, password and optional remember boolean → profile and cookie |
| GET | /api/auth/me | Current profile |
| POST | /api/auth/logout | Revoke sessions (204) |
| GET | /api/jobs | Personal list ordered by application date |
| POST | /api/jobs | Create an application (201) |
| GET | /api/jobs/:id | Fetch one owned record |
| PUT or PATCH | /api/jobs/:id | Update supplied editable fields and return the record |
| DELETE | /api/jobs/:id | Delete one owned record (204) |

Errors include a message. Invalid input returns 400, missing authentication 401, missing write header 403, missing or inaccessible jobs 404, duplicate email 409 and throttled attempts 429.

## Testing

~~~powershell
npm run lint
npm run build
npm test
npm --prefix backend run test:browser
npm --prefix backend audit
npm --prefix frontend audit
~~~

Run suites sequentially. Each starts a fresh MongoDB instance and a separate API on port 5119. Browser tests use installed Google Chrome and the production build. Set CAPTURE=1 to refresh screenshots. The API suite checks validation, password storage, token expiry, logout, throttling, isolation and CRUD. Playwright checks navigation, page reload, charts, filters, pagination, error recovery and layout at multiple widths.

For an optional live test against a **development** database, start the matching API first, then run `npm --prefix backend run test:live`. The suite creates two random accounts and removes only their jobs and accounts in teardown. Ensure the connection is stable before using it.

## Deployment

Use a single Node web service with HTTPS and a stable outbound address for Atlas. The production Express server serves frontend/dist and falls back to index.html for React routes. Keep the API and browser under one origin for strict cookies.

1. Set the repository root as the service directory. Use Node 22.18 or compatible newer LTS.
2. Build with `npm --prefix backend ci --omit=dev && npm --prefix frontend ci --include=dev && npm run build`.
3. Store production MONGO_URI and JWT_SECRET in the host's secret manager. Set NODE_ENV=production, use the assigned PORT and configure proxy trust for your network topology. Leave VITE_API_URL at /api.
4. Allow the service's specific outbound IP addresses in Atlas. Start with `npm start`. Configure /api/health as the health path and allow time for database startup.
5. Verify HTTPS, Secure cookies, direct navigation to /dashboard, sign-in, one application edit and logout before sharing a public link.

## Future improvements

Add account recovery, server-side aggregation and pagination for large histories, and shared rate-limit storage before scaling to multiple instances.
