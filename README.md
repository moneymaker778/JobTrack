# JobTrack

JobTrack is a full-stack project for organizing job applications and following their progress from submission to interview and offer.

**Current status** — The React interface and Express API run independently. The landing page previews the tracker with sample counts. Login and signup are interface prototypes. Users cannot yet authenticate or save applications.

## What works

| Route | Experience |
| --- | --- |
| `/` | Landing page with a dashboard preview and links to the features and about sections |
| `/login` | Login form with navigation to signup and home |
| `/signup` | Account creation form with navigation back to login |

## Architecture

React 19 and React Router handle client-side navigation. Vite serves and bundles the UI. The Node.js server uses Express 5, CORS and JSON middleware. It loads configuration through dotenv and connects to MongoDB Atlas through Mongoose before accepting requests. The browser does not call the API yet.

```text
backend/
  .env.example     Local configuration template
  server.js        Database connection, middleware and HTTP routes
  package.json     Server scripts and dependencies
frontend/
  public/          Static files
  src/
    main.jsx       React entry point
    App.jsx        Route definitions
    pages/         Landing, login and signup screens
  vite.config.js   React build configuration
```

## Run locally

Use Node.js 22.18 or a compatible newer LTS release and npm. The backend also requires an Atlas cluster, a database user and network access from your development machine. You can run the UI on its own.

### Frontend

From the repository root in PowerShell, run

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). Run `npm run lint` for static checks and `npm run build` to create the production bundle in `dist/`.

### Backend

In a second terminal, start at the repository root.

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend/.env` locally. Keep the real values out of Git.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | Required Atlas connection URI. Replace the template with your cluster's driver URI, including a database name and URL-encoded credentials. |
| `PORT` | HTTP port, defaults to `5000` |

Run `npm run dev` for automatic restarts or `npm start` for a single server process. If Atlas cannot connect, the server exits before opening the port.

## API

The only endpoint is `GET /`. With the default port, test it from PowerShell using `Invoke-RestMethod http://localhost:5000/`. A successful request returns HTTP 200 with the following JSON.

```json
{
  "success": true,
  "message": "Welcome to JobTrack Backend API!"
}
```

## Next steps

- Implement registration, login and password recovery.
- Add per-user application records with create, read, update and delete operations.
- Connect dashboard totals to saved application statuses.
- Add automated tests for API responses, access controls and form submissions.
