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

Authentication endpoints are `POST /api/auth/register`, `POST /api/auth/login`, and protected `GET /api/users/me`. Protected application endpoints are `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/{id}`. Each application is scoped to the signed-in user. The application workspace includes a detailed create form and a dedicated view/edit page at `/applications/:id`.

Applications require `companyName` and `jobTitle`; `status` defaults to `APPLIED`. Job URL, description, location, employment type, work arrangement, salary range, applied date, application deadline, and personal notes are optional. Valid statuses are `APPLIED`, `INTERVIEW`, `OFFER`, and `REJECTED`; employment types are `INTERNSHIP`, `FULL_TIME`, `PART_TIME`, `CONTRACT`, and `FREELANCE`; work arrangements are `REMOTE`, `HYBRID`, and `ON_SITE`. Dates use `YYYY-MM-DD`.

`GET /api/applications` supports server-side search, filtering, and sorting while always restricting results to the signed-in user. All parameters are optional and can be combined:

| Parameter | Accepted value |
|---|---|
| `search` | Case-insensitive company or job-title substring, up to 150 characters |
| `status` | One of the status values above |
| `employmentType` | One of the employment-type values above |
| `workArrangement` | One of the work-arrangement values above |
| `location` | Case-insensitive location substring, up to 150 characters |
| `appliedFrom` | Inclusive `YYYY-MM-DD` lower bound |
| `appliedTo` | Inclusive `YYYY-MM-DD` upper bound |
| `sort` | `newest` (default), `oldest`, or `company` |

For example: `GET /api/applications?search=engineer&status=INTERVIEW&workArrangement=REMOTE&sort=company`. The applications page keeps active filters in its URL, debounces search input, and provides distinct loading, error, no-data, and no-match states.

`/api/health` remains public. The API allows the configured `FRONTEND_ORIGIN` (default `http://localhost:5173`).

Run backend tests with `mvn clean test` from `backend/`. From `frontend/`, run component tests with `npm test` and create a production build with `npm run build`.

## Build

```powershell
mvn -f backend/pom.xml test
cd frontend
npm test
npm run build
```
