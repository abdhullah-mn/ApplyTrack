# ApplyTrack

ApplyTrack is a job application tracking project with a Spring Boot API and a React/Vite frontend. Signed-in users can manage private job applications.

## Prerequisites

- JDK 21 (the project targets Java 21)
- Maven 3.9 or the included Maven Wrapper
- Node.js 22 and npm
- PostgreSQL 18

## Backend

Create a PostgreSQL database named `applytrack_db`. Backend settings are read from process environment variables and from an ignored `.env` file in the backend folder (or project root). Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to your local PostgreSQL values. Generate a private JWT signing key (for example, `openssl rand -base64 32`) and add it as `JWT_SECRET` in `backend/.env`; it must be base64 encoded and contain at least 32 random bytes. `JWT_EXPIRATION_MS` defaults to `900000` (15 minutes). Keep the real key out of Git.

Flyway creates the `users` and `applications` tables on startup. Hibernate validates the resulting schema. Existing databases keep their data; new schema changes are added as versioned migrations.

From the repository root, start the API:

```powershell
mvn -f backend/pom.xml spring-boot:run
```

The health check is available at `http://localhost:8080/api/health` and returns `{"status":"UP"}`. The current JPA starter expects PostgreSQL to be running when the application starts.

## Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). Use **Create account** to register and sign in. The access token stays in browser memory, so refreshing or closing the page signs you out; this avoids persisting a bearer token in local storage. To use another API URL, set `VITE_API_BASE_URL` in `frontend/.env.local`.

Authentication endpoints are `POST /api/auth/register`, `POST /api/auth/login`, and protected `GET /api/users/me`. Protected application endpoints are `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/{id}`. Each application is scoped to the signed-in user; valid statuses are `APPLIED`, `INTERVIEW`, `OFFER`, and `REJECTED`. `/api/health` remains public. The API allows the configured `FRONTEND_ORIGIN` (default `http://localhost:5173`).

Run backend tests with `mvn clean test` from `backend/`, and build the frontend with `npm run build` from `frontend/`.

## Build

```powershell
mvn -f backend/pom.xml test
cd frontend
npm run build
```
